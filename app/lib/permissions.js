// app/lib/permissions.js
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function getSessionUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user) return null;
  return session.user; // { id, role, teamId, name, email }
}

// Role checks — match your exact enum values
export const isGenSec = (user) => user?.role === "GenSec";
export const isHead   = (user) => user?.role === "Head";
export const isMember = (user) => user?.role === "Member";
export const isViewer = (user) => user?.role === "Viewer";

// Can act on admin-level things (GenSec = your "admin")
export const isAdminLevel = (user) => isGenSec(user);

// Head can only act on tasks that belong to their own team
export const canHeadActOnTeam = (user, teamId) =>
  isHead(user) && String(user.teamId) === String(teamId);