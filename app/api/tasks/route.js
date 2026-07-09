import { NextResponse } from "next/server";
import { dbConnect } from "@/app/lib/mongodb";
import Task from "@/app/models/task";
import Team from "@/app/models/Team";
import User from "@/app/models/User";
import Notification from "@/app/models/Notification";
import nodemailer from 'nodemailer';
import {
  getSessionUser,
  isGenSec,
  isHead,
  isViewer,
} from "@/app/lib/permissions";

async function sendEmailNotification(userEmail, subject, text) {
  if (!userEmail || !process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) return;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: userEmail,
    subject,
    text,
  });
}

async function createNotificationOnce(recipientId, text, link, email) {
  if (!recipientId) return null;
  const existing = await Notification.findOne({ recipient: recipientId, link, type: 'deadline' });
  if (existing) return existing;

  const notification = await Notification.create({ recipient: recipientId, text, link, type: 'deadline', isUnread: true });
  if (email) {
    await sendEmailNotification(email, 'Operant task update', text);
  }
  return notification;
}

async function runOverdueEscalation() {
  const now = new Date();
  const overdue48 = new Date(now.getTime() - 48 * 60 * 60 * 1000);
  const overdue120 = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);

  const overdueTasks = await Task.find({
    dueDate: { $lt: overdue48 },
    status: { $ne: 'done' },
    assignedTo: { $exists: true, $ne: [] },
  })
    .populate('assignedTo', 'name role')
    .populate('teamId', 'head name')
    .populate('createdBy', 'name role');

  const genSecUsers = await User.find({ role: 'GenSec' }).select('_id name');

  for (const task of overdueTasks) {
    const memberAssignee = task.assignedTo.find(a => a.role === 'Member') || task.assignedTo[0];
    if (!memberAssignee) continue;
    const memberName = memberAssignee.name || 'a team member';
    const taskLink = `/tasks/${task._id}`;
    const overdueAge = now.getTime() - new Date(task.dueDate).getTime();

    if (overdueAge >= 5 * 24 * 60 * 60 * 1000) {
      const message = `Escalation: Task '${task.title}' is heavily overdue by ${memberName}.`;
      for (const genSec of genSecUsers) {
        await createNotificationOnce(genSec._id, message, taskLink, genSec.email);
      }
    } else {
      const headId = task.teamId?.head;
      if (!headId) continue;
      const message = `Attention: Task '${task.title}' is heavily overdue by ${memberName}.`;
      await createNotificationOnce(headId, message, taskLink, task.teamId?.head?.email || null);
    }
  }
}

export async function GET(req) {
  try {
    await dbConnect();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    await runOverdueEscalation();

    let effectiveTeamId = user.teamId;
    if (isHead(user) && !effectiveTeamId) {
      const team = await Team.findOne({ $or: [{ head: user.id }, { members: user.id }] }).select('_id');
      if (team) effectiveTeamId = team._id.toString();
    }

    let query = {};
    if (isGenSec(user)) {
      query = {};
    } else if (isHead(user)) {
      query = {
        teamId: effectiveTeamId,
        $or: [
          { assignedTo: user.id },
          { createdBy: user.id },
        ],
      };
    } else {
      query = {
        $or: [
          { assignedTo: user.id },
          { createdBy: user.id },
        ],
      };
    }

    const tasks = await Task.find(query)
      .populate("assignedTo", "name email")
      .populate("createdBy", "name role")
      .sort({ createdAt: -1 });

    const filteredTasks = tasks.filter((task) => {
      if (isHead(user) && task.createdBy?.role === 'GenSec') {
        return false;
      }
      return true;
    });

    return NextResponse.json({ tasks: filteredTasks });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    await dbConnect();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (isViewer(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { title, description, priority, dueDate, status, assignedTo } = await req.json();
    if (!title) return NextResponse.json({ error: "Title is required" }, { status: 400 });

    let assignees = [user.id];
    let taskTeamId = user.teamId || null;
    let headTeam = null;

    if (isHead(user)) {
      const assigneeCandidate = Array.isArray(assignedTo) && assignedTo.length > 0 ? assignedTo[0] : null;
      if (assigneeCandidate) {
        headTeam = await Team.findOne({
          $and: [
            { $or: [{ head: user.id }, { members: user.id }] },
            { $or: [{ members: assigneeCandidate }, { head: assigneeCandidate }] },
          ],
        })
          .select('members head')
          .populate('members', 'name email role')
          .populate('head', 'name email role');
      }

      if (!headTeam) {
        headTeam = await Team.findOne({ $or: [{ head: user.id }, { members: user.id }] })
          .select('members head')
          .populate('members', 'name email role')
          .populate('head', 'name email role')
          .sort({ createdAt: -1 });
      }

      if (headTeam) {
        taskTeamId = headTeam._id.toString();
      }
    }

    if ((isGenSec(user) || isHead(user)) && Array.isArray(assignedTo) && assignedTo.length > 0) {
      if (isHead(user)) {
        if (!headTeam) {
          return NextResponse.json({ error: "Forbidden" }, { status: 403 });
        }

        const allowedMemberIds = new Set([
          ...(headTeam.members || []).map((member) => String(member._id || member)),
          String((headTeam.head?._id || headTeam.head) || ''),
        ]);

        const resolvedAssignees = assignedTo.map((entry) => {
          const normalizedEntry = String(entry);
          if (allowedMemberIds.has(normalizedEntry)) return normalizedEntry;

          const matchedMember = (headTeam.members || []).find((member) =>
            String(member._id || member) === normalizedEntry ||
            String(member.name) === normalizedEntry ||
            String(member.email) === normalizedEntry
          );
          if (matchedMember) return String(matchedMember._id || matchedMember);

          if (headTeam.head) {
            const headId = String(headTeam.head._id || headTeam.head);
            if (headId === normalizedEntry || String(headTeam.head.name) === normalizedEntry || String(headTeam.head.email) === normalizedEntry) {
              return headId;
            }
          }
          return null;
        });

        if (resolvedAssignees.some((assignee) => !assignee)) {
          return NextResponse.json({ error: "Invalid assignee" }, { status: 403 });
        }

        assignees = resolvedAssignees;
      }
    }

    const task = await Task.create({
      title,
      description,
      priority: priority || "medium",
      status: status || "todo",
      dueDate: dueDate || null,
      createdBy: user.id,
      assignedTo: assignees,
      teamId: taskTeamId,
    });

    return NextResponse.json({ message: "Task created!", task }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    await dbConnect();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (isViewer(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { taskId, title, description, priority, dueDate, status, assignedTo } = await req.json();
    if (!taskId) return NextResponse.json({ error: "taskId is required" }, { status: 400 });

    const task = await Task.findById(taskId);
    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

    if (isHead(user) && String(task.teamId) !== String(user.teamId)) {
      return NextResponse.json({ error: "Forbidden — not your team's task" }, { status: 403 });
    }

    if (!isGenSec(user) && !isHead(user)) {
      const assigned = (task.assignedTo || []).map((a) => a.toString());
      const isOwner = task.createdBy.toString() === user.id || assigned.includes(user.id);
      if (!isOwner) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (priority !== undefined) task.priority = priority;
    if (dueDate !== undefined) task.dueDate = dueDate || null;
    if (status !== undefined) task.status = status;
    if (assignedTo !== undefined && (isGenSec(user) || isHead(user))) {
      task.assignedTo = assignedTo;
    }

    await task.save();
    return NextResponse.json({ message: "Task updated!", task });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    await dbConnect();
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { taskId } = await req.json();
    if (!taskId) return NextResponse.json({ error: "taskId is required" }, { status: 400 });

    const task = await Task.findById(taskId);
    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

    if (isHead(user) && String(task.teamId) !== String(user.teamId)) {
      return NextResponse.json({ error: "Forbidden — not your team's task" }, { status: 403 });
    }
    if (!isGenSec(user) && !isHead(user)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await Task.findByIdAndDelete(taskId);
    return NextResponse.json({ message: "Task deleted!" });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}