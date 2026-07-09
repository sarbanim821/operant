// app/api/analytics/route.js
import { NextResponse } from "next/server";
import { dbConnect } from "@/app/lib/mongodb";
import Task from "@/app/models/task";
import User from "@/app/models/User";
import { getSessionUser, isGenSec, isHead } from "@/app/lib/permissions";

export async function GET(req) {
  await dbConnect();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!isGenSec(user) && !isHead(user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const genSecFilter = isHead(user)
    ? { createdBy: { $nin: (await User.find({ role: 'GenSec' }).select('_id')).map((u) => u._id) } }
    : {};

  // GenSec gets org-wide, Head gets team-scoped tasks excluding GenSec-created tasks
  const teamFilter = isGenSec(user)
    ? {}
    : { teamId: user.teamId, ...genSecFilter };

  const [totalTasks, completedTasks, pendingTasks, inProgressTasks, teamMembers] =
    await Promise.all([
      Task.countDocuments(teamFilter),
      Task.countDocuments({ ...teamFilter, status: "done" }),
      Task.countDocuments({ ...teamFilter, status: "todo" }),
      Task.countDocuments({ ...teamFilter, status: "in_progress" }),
      User.countDocuments(isGenSec(user) ? {} : { teamId: user.teamId }),
    ]);

  // Per-member task breakdown (own team only for Head)
  const memberStats = await Task.aggregate([
    { $match: { ...teamFilter, assignedTo: { $ne: null } } },
    {
      $group: {
        _id: "$assignedTo",
        total: { $sum: 1 },
        completed: { $sum: { $cond: [{ $eq: ["$status", "done"] }, 1, 0] } },
        pending: { $sum: { $cond: [{ $eq: ["$status", "todo"] }, 1, 0] } },
        inProgress: { $sum: { $cond: [{ $eq: ["$status", "in_progress"] }, 1, 0] } },
      },
    },
    {
      $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "_id",
        as: "user",
      },
    },
    { $unwind: "$user" },
    {
      $project: {
        name: "$user.name",
        email: "$user.email",
        total: 1,
        completed: 1,
        pending: 1,
        inProgress: 1,
      },
    },
  ]);

  return NextResponse.json({
    summary: {
      totalTasks,
      completedTasks,
      pendingTasks,
      inProgressTasks,
      teamMembers,
      completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
    },
    memberStats,
    // Head cannot see org-wide data — this field only populated for admin
    orgWide: isGenSec(user),
  });
}