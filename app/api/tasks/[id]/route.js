
// app/api/tasks/[id]/route.js
import { NextResponse } from "next/server";
import { dbConnect} from "@/app/lib/mongodb";
import Task from "@/app/models/task";
import { getSessionUser, isMember, isGenSec, isHead, isViewer } from "@/app/lib/permissions";

// GET /api/tasks/:id
export async function GET(req, { params }) {
  await dbConnect();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const task = await Task.findById(params.id)
    .populate("assignedTo", "name email")
    .populate("createdBy", "role");
  if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

  const assignedIds = (task.assignedTo || []).map((a) => String(a._id || a));
  const createdById = String(task.createdBy?._id || task.createdBy);
  const isAssigned = assignedIds.includes(user.id);
  const isCreator = createdById === String(user.id);

  if (isGenSec(user)) {
    return NextResponse.json(task);
  }

  if (isHead(user)) {
    if (String(task.teamId) !== String(user.teamId)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (task.createdBy?.role === 'GenSec') {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (!isAssigned && !isCreator) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json(task);
  }

  if (isMember(user) || isViewer(user)) {
    if (!isAssigned && !isCreator) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.json(task);
  }

  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

// PATCH /api/tasks/:id — Edit title, description, due date, status
export async function PATCH(req, { params }) {
  await dbConnect();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const task = await Task.findById(params.id);
  if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

  if (isHead(user)) {
    const assigned = (task.assignedTo || []).map((a) => String(a._id || a));
    const isOwner = String(task.createdBy) === String(user.id) || assigned.includes(user.id);
    if (String(task.teamId) !== String(user.teamId) || !isOwner) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  } else if (!isGenSec(user)) {
    const assigned = (task.assignedTo || []).map((a) => String(a._id || a));
    const isOwner = String(task.createdBy) === String(user.id) || assigned.includes(user.id);
    if (!isOwner) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { title, description, dueDate, status } = body;

  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (dueDate !== undefined) task.dueDate = dueDate;
  if (status !== undefined) task.status = status;

  await task.save();
  return NextResponse.json(task);
}

// DELETE /api/tasks/:id — Head can delete own team's tasks
export async function DELETE(req, { params }) {
  await dbConnect();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const task = await Task.findById(params.id);
  if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });

  if (isHead(user)) {
    const assigned = (task.assignedTo || []).map((a) => String(a._id || a));
    const isOwner = String(task.createdBy) === String(user.id) || assigned.includes(user.id);
    if (String(task.teamId) !== String(user.teamId) || !isOwner) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  } else if (!isGenSec(user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await task.deleteOne();
  return NextResponse.json({ message: "Task deleted" });
}