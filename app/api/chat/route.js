import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../auth/[...nextauth]/route';
import { dbConnect } from '@/app/lib/mongodb';
import ChatGroup from '@/app/models/ChatGroup';
import ChatMessage from '@/app/models/ChatMessage';
import User from '@/app/models/User';
import Team from '@/app/models/Team';

function serializeUser(user) {
  if (!user) return null;
  return {
    _id: user._id?.toString?.() || user.toString?.(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function canAccessGroup(user, group) {
  if (!user || !group) return false;
  const userId = String(user.id || user._id);
  const memberIds = (group.members || []).map((member) => String(member._id || member));
  const isMember = memberIds.includes(userId);
  const isCreator = String(group.createdBy?._id || group.createdBy) === userId;
  if (user.role === 'GenSec') return true;
  if (user.role === 'Viewer') {
    return isMember || isCreator || group.type === 'dm';
  }
  return isMember || isCreator;
}

function canManageGroup(user, group) {
  if (!user || !group) return false;
  if (user.role === 'GenSec' || user.role === 'Head') return true;
  return false;
}

function canCreateOrDeleteGroup(user) {
  if (!user) return false;
  return user.role === 'GenSec' || user.role === 'Head';
}

export async function GET(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await dbConnect();
    const user = await User.findById(session.user.id).lean();
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    const { searchParams } = new URL(req.url);
    const groupId = searchParams.get('groupId');

    let groups = [];
    if (groupId) {
      const group = await ChatGroup.findById(groupId)
        .populate('members', 'name email role')
        .populate('createdBy', 'name email role')
        .lean();
      if (!group || !canAccessGroup(user, group)) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      groups = [group];
    } else {
      const qs = await ChatGroup.find({ isArchived: false })
        .populate('members', 'name email role')
        .populate('createdBy', 'name email role')
        .sort({ updatedAt: -1 })
        .lean();

      groups = qs.filter((group) => canAccessGroup(user, group));
    }

    const messages = groupId
      ? await ChatMessage.find({ groupId })
          .populate('sender', 'name email role')
          .sort({ createdAt: 1 })
          .lean()
      : [];

    return NextResponse.json({ groups, messages });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await dbConnect();
    const body = await req.json();
    const user = await User.findById(session.user.id);
    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    if (body.action === 'create-group') {
      const { name, description, type, teamId, memberIds = [] } = body;
      if (!canCreateOrDeleteGroup(user)) {
        return NextResponse.json({ error: 'Only GenSec and Heads can create groups' }, { status: 403 });
      }
      if (!name?.trim()) return NextResponse.json({ error: 'Group name is required' }, { status: 400 });

      const resolvedMembers = new Set([String(user._id)]);
      const genSecUsers = await User.find({ role: 'GenSec' }).lean();
      genSecUsers.forEach((member) => resolvedMembers.add(String(member._id)));

      if (type === 'team' && teamId) {
        const team = await Team.findById(teamId).lean();
        if (team) {
          for (const member of team.members || []) {
            resolvedMembers.add(String(member));
          }
          if (team.head) resolvedMembers.add(String(team.head));
        }
      }

      if (type === 'org') {
        const heads = await User.find({ role: 'Head' }).lean();
        heads.forEach((member) => resolvedMembers.add(String(member._id)));
      }

      for (const memberId of memberIds) {
        resolvedMembers.add(String(memberId));
      }

      const group = await ChatGroup.create({
        name: name.trim(),
        description: description?.trim() || '',
        type: type || 'team',
        teamId: teamId || null,
        members: Array.from(resolvedMembers),
        createdBy: user._id,
      });

      return NextResponse.json({ group }, { status: 201 });
    }

    if (body.action === 'add-member') {
      const { groupId, memberId } = body;
      const group = await ChatGroup.findById(groupId);
      if (!group) return NextResponse.json({ error: 'Group not found' }, { status: 404 });
      if (!canManageGroup(user, group)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

      const memberIds = new Set((group.members || []).map((member) => String(member)));
      memberIds.add(String(memberId));
      group.members = Array.from(memberIds);
      await group.save();
      return NextResponse.json({ group });
    }

    if (body.action === 'delete-group') {
      const { groupId } = body;
      if (!canCreateOrDeleteGroup(user)) {
        return NextResponse.json({ error: 'Only GenSec and Heads can delete groups' }, { status: 403 });
      }
      const group = await ChatGroup.findById(groupId);
      if (!group) return NextResponse.json({ error: 'Group not found' }, { status: 404 });

      await ChatMessage.deleteMany({ groupId });
      await ChatGroup.findByIdAndDelete(groupId);
      return NextResponse.json({ success: true, groupId });
    }

    if (body.action === 'remove-member') {
      const { groupId, memberId } = body;
      const group = await ChatGroup.findById(groupId);
      if (!group) return NextResponse.json({ error: 'Group not found' }, { status: 404 });
      if (!canManageGroup(user, group)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

      group.members = (group.members || []).filter((member) => String(member) !== String(memberId));
      await group.save();
      return NextResponse.json({ group });
    }

    const { groupId, body: messageBody } = body;
    if (!groupId || !messageBody?.trim()) return NextResponse.json({ error: 'Missing fields' }, { status: 400 });

    const group = await ChatGroup.findById(groupId);
    if (!group) return NextResponse.json({ error: 'Group not found' }, { status: 404 });
    if (!canAccessGroup(user, group)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const message = await ChatMessage.create({
      groupId,
      sender: user._id,
      body: messageBody.trim(),
    });

    const populated = await ChatMessage.findById(message._id).populate('sender', 'name email role').lean();
    return NextResponse.json({ message: populated });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
