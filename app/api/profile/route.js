import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { dbConnect } from '../../lib/mongodb';
import User from '../../models/User';
import { authOptions } from '../auth/[...nextauth]/route';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await dbConnect();

    const user = await User.findById(session.user.id)
      .select('-passwordHash')
      .populate('teams', 'name')
      .lean();

    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    if (session.user.role && String(user._id) === session.user.id) {
      user.role = session.user.role;
    }

    return NextResponse.json({ user });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await dbConnect();

    const { name, department, bio, avatar } = await req.json();

    if (!name || !name.trim()) {
      return NextResponse.json({ error: 'Name is required' }, { status: 400 });
    }

    const user = await User.findByIdAndUpdate(
      session.user.id,
      { name: name.trim(), department, bio, avatar: avatar || '' },
      { new: true }
    ).select('-passwordHash').populate('teams', 'name');

    if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    return NextResponse.json({ user });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}