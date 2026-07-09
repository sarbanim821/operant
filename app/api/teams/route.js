import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { dbConnect } from '../../lib/mongodb';
import Team from '../../models/Team';
import User from '../../models/User';
import ChatGroup from '../../models/ChatGroup';
import { authOptions } from '../auth/[...nextauth]/route';

export async function GET(req) {
  try {
    const session = await getServerSession(authOptions);
    const currentRole = session?.user?.role;
    const currentUserId = session?.user?.id || session?.user?._id;

    if (!session || !currentRole || !currentUserId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    let teams;

    if (currentRole === 'GenSec') {
      teams = await Team.find({ isArchived: false })
        .populate('head', 'name email')
        .populate('members', 'name email role')
        .sort({ createdAt: -1 });
    } else if (currentRole === 'Viewer') {
      teams = await Team.find({ isArchived: false })
        .populate('createdBy', 'role')
        .populate('head', 'name email')
        .populate('members', 'name email role')
        .sort({ createdAt: -1 });
      teams = teams.filter((team) => team.createdBy?.role === 'GenSec');
    } else {
      teams = await Team.find({
        isArchived: false,
        $or: [
          { members: currentUserId },
          { head: currentUserId },
        ],
      })
        .populate('head', 'name email')
        .populate('members', 'name email role')
        .sort({ createdAt: -1 });
    }

    return NextResponse.json({ teams });

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    const currentRole = session?.user?.role;
    const currentUserId = session?.user?.id || session?.user?._id;

    if (!session || !currentRole || !currentUserId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (currentRole !== 'GenSec') {
      return NextResponse.json({ error: 'Only GenSec can create teams' }, { status: 403 });
    }

    await dbConnect();

    const { name, description, color, icon, emoji } = await req.json();

    if (!name) {
      return NextResponse.json({ error: 'Team name is required' }, { status: 400 });
    }

    const team = await Team.create({
      name,
      description,
      color: color || '#0a6e68',
      icon: icon || 'team',
      emoji: emoji || '👥',
      createdBy: currentUserId,
      members: [currentUserId],
      head: currentUserId,
    });

    const populatedTeam = await Team.findById(team._id)
      .populate('members', 'name email role')
      .populate('head', 'name email');

    await ChatGroup.create({
      name: `${populatedTeam.name} Team Chat`,
      description: `Group chat for ${populatedTeam.name}`,
      type: 'team',
      teamId: populatedTeam._id,
      members: [currentUserId, ...(populatedTeam.members || []).map((member) => String(member._id || member)), populatedTeam.head ? String(populatedTeam.head._id || populatedTeam.head) : null].filter(Boolean),
      createdBy: currentUserId,
    });

    return NextResponse.json({ message: 'Team created!', team: populatedTeam }, { status: 201 });

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const session = await getServerSession(authOptions);
    const currentRole = session?.user?.role;
    const currentUserId = session?.user?.id || session?.user?._id;

    if (!session || !currentRole || !currentUserId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (currentRole !== 'GenSec') {
      return NextResponse.json({ error: 'Only GenSec can manage teams' }, { status: 403 });
    }

    await dbConnect();

    const { teamId, userId, action } = await req.json();

    if (!teamId || !userId) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const team = await Team.findById(teamId);
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    if (!Array.isArray(team.members)) {
      team.members = [];
    }

    if (action === 'remove') {
      team.members = team.members.filter((member) => String(member) !== String(userId));
      if (String(team.head) === String(userId)) {
        team.head = team.members.length ? team.members[0] : null;
      }
    } else {
      const alreadyMember = team.members.some((member) => String(member) === String(userId));
      if (!alreadyMember) {
        team.members.push(userId);
      }
    }

    await team.save();

    const teamGroup = await ChatGroup.findOne({ teamId, type: 'team' });
    if (teamGroup) {
      const nextMembers = new Set((team.members || []).map((member) => String(member)));
      if (team.head) nextMembers.add(String(team.head));
      teamGroup.members = Array.from(nextMembers);
      await teamGroup.save();
    }

    const updatedTeam = await Team.findById(teamId)
      .populate('members', 'name email role')
      .populate('head', 'name email');

    return NextResponse.json({
      message: action === 'remove' ? 'Member removed!' : 'Member added!',
      team: updatedTeam,
    });

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const session = await getServerSession(authOptions);
    const currentRole = session?.user?.role;
    const currentUserId = session?.user?.id || session?.user?._id;

    if (!session || !currentRole || !currentUserId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (currentRole !== 'GenSec') {
      return NextResponse.json({ error: 'Only GenSec can delete teams' }, { status: 403 });
    }

    await dbConnect();

    const { teamId } = await req.json();
    if (!teamId) {
      return NextResponse.json({ error: 'Team ID is required' }, { status: 400 });
    }

    const team = await Team.findByIdAndDelete(teamId);
    if (!team) {
      return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    return NextResponse.json({ message: 'Team deleted!' });

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}