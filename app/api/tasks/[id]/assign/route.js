// app/api/tasks/[id]/assign/route.js
import { NextResponse } from "next/server";
import { dbConnect } from "@/app/lib/mongodb";
import Task from "@/app/models/task";
import User from "@/app/models/User";
import Notification from "@/app/models/Notification";
import { sendEmail } from "@/app/lib/mailer";
import { getSessionUser, isGenSec, isHead } from "@/app/lib/permissions";

// PATCH /api/tasks/:id/assign
export async function PATCH(req, { params }) {
  await dbConnect();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!isGenSec(user) && !isHead(user)) {
    return NextResponse.json({ error: "Forbidden — only Head or GenSec can assign tasks" }, { status: 403 });
  }

  const task = await Task.findById(params.id);
  if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

  // Head can only assign tasks within their own team
  if (isHead(user) && String(task.teamId) !== String(user.teamId)) {
    return NextResponse.json({ error: "Forbidden — task belongs to a different team" }, { status: 403 });
  }

  const { assignedTo } = await req.json();

  // Validate that the target user is in the same team
  const targetUser = await User.findById(assignedTo);
  if (!targetUser) return NextResponse.json({ error: "User not found" }, { status: 404 });

  if (isHead(user) && String(targetUser.teamId) !== String(user.teamId)) {
    return NextResponse.json({ error: "Forbidden — cannot assign to a user outside your team" }, { status: 403 });
  }

  task.assignedTo = assignedTo;
  await task.save();

  // --- Notify the assignee: in-app notification + email ---
  await Notification.create({
    recipient: targetUser._id,
    message: `You were assigned a task: "${task.title}"`,
    isUnread: true,
  });

  if (targetUser.email) {
    await sendEmail({
      to: targetUser.email,
      subject: "New task assigned to you",
      text: `You were assigned a task: "${task.title}"`,
      html: `<p>You were assigned a task: <strong>${task.title}</strong></p>`,
    });
  }
  // --------------------------------------------------------

  return NextResponse.json({ message: "Task assigned", task });
}