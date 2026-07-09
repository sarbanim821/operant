import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { dbConnect } from '../../lib/mongodb';
import Announcement from '../../models/Announcement';
import Team from '../../models/Team';
import { authOptions } from '../auth/[...nextauth]/route';

export async function GET(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await dbConnect();

    const { searchParams } = new URL(req.url);
    const teamId = searchParams.get('teamId');

    const query = { isActive: true };
    if (teamId) query.team = teamId;

    const announcements = await Announcement.find(query)
      .populate('author', 'name email')
      .sort({ createdAt: -1 });

    return NextResponse.json({ announcements });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Only GenSec can post org-wide or to arbitrary teams
    if (session.user.role !== 'GenSec') {
      return NextResponse.json({ error: 'Only GenSec can create announcements' }, { status: 403 });
    }

    await dbConnect();

    const { title, body, team } = await req.json();
    if (!title) return NextResponse.json({ error: 'Title is required' }, { status: 400 });

    // Optional: verify team exists
    if (team) {
      const t = await Team.findById(team);
      if (!t) return NextResponse.json({ error: 'Team not found' }, { status: 404 });
    }

    const ann = await Announcement.create({ title, body, author: session.user.id, team: team || null });
    const populated = await Announcement.findById(ann._id).populate('author', 'name email');

    return NextResponse.json({ announcement: populated }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (session.user.role !== 'GenSec') {
      return NextResponse.json({ error: 'Only GenSec can edit announcements' }, { status: 403 });
    }

    await dbConnect();
    const { announcementId, title, body, pinned } = await req.json();
    if (!announcementId) return NextResponse.json({ error: 'announcementId required' }, { status: 400 });

    const ann = await Announcement.findById(announcementId);
    if (!ann) return NextResponse.json({ error: 'Announcement not found' }, { status: 404 });

    if (title !== undefined) ann.title = title;
    if (body !== undefined) ann.body = body;
    if (pinned !== undefined) ann.pinned = !!pinned;

    await ann.save();
    const populated = await Announcement.findById(ann._id).populate('author', 'name email');
    return NextResponse.json({ announcement: populated });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    if (session.user.role !== 'GenSec') {
      return NextResponse.json({ error: 'Only GenSec can delete announcements' }, { status: 403 });
    }

    await dbConnect();
    const { announcementId } = await req.json();
    if (!announcementId) return NextResponse.json({ error: 'announcementId required' }, { status: 400 });

    const ann = await Announcement.findByIdAndDelete(announcementId);
    if (!ann) return NextResponse.json({ error: 'Announcement not found' }, { status: 404 });

    return NextResponse.json({ message: 'Announcement deleted' });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
