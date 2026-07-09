import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { dbConnect } from '../../lib/mongodb';
import User from '../../models/User';
import bcrypt from 'bcryptjs';
import Notification from '../../models/Notification';
import { authOptions } from '../auth/[...nextauth]/route';

// GET — fetch all active users with full fields for directory
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    await dbConnect();

    const users = await User.find({ isActive: true })
      .select('name email role department teams lastSeen createdAt')
      .populate('teams', 'name')
      .sort({ name: 1 })
      .lean();

    const updatedUsers = users.map((user) => {
      if (String(user._id) === session.user.id && session.user.role) {
        return { ...user, role: session.user.role };
      }
      return user;
    });

    return NextResponse.json({ users: updatedUsers });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH — role change or deactivate (GenSec only)
export async function PATCH(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Only GenSec can do this
    if (session.user.role !== 'GenSec') {
      return NextResponse.json({ error: 'Only GenSec can perform this action' }, { status: 403 });
    }

    await dbConnect();

    const { userId, action, newRole } = await req.json();

    if (!userId || !action) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const targetUser = await User.findById(userId);
    if (!targetUser) return NextResponse.json({ error: 'User not found' }, { status: 404 });

    // Prevent GenSec from changing their own role
    if (userId === session.user.id) {
      return NextResponse.json({ error: 'You cannot modify your own role or account' }, { status: 400 });
    }

    if (action === 'role') {
      const VALID_ROLES = ['Viewer', 'Member', 'Head', 'GenSec'];
      if (!newRole || !VALID_ROLES.includes(newRole)) {
        return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
      }

      const oldRole = targetUser.role;
      targetUser.role = newRole;
      await targetUser.save();

      // Create in-app notification for the affected user
      await Notification.create({
        recipient: userId,
        text: `Your role has been changed from ${oldRole} to ${newRole} by ${session.user.name}.`,
        type: 'general',
        isUnread: true,
        link: '/profile',
      });

      return NextResponse.json({
        message: `Role updated to ${newRole}`,
        user: { _id: targetUser._id, name: targetUser.name, role: targetUser.role },
      });
    }

    if (action === 'deactivate') {
      targetUser.isActive = false;
      await targetUser.save();

      return NextResponse.json({
        message: `${targetUser.name}'s account has been deactivated`,
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (session.user.role !== 'GenSec') {
      return NextResponse.json({ error: 'Only GenSec can create members' }, { status: 403 });
    }

    const { name, email, password, role } = await req.json();
    if (!name || !email || !password) {
      return NextResponse.json({ error: 'Name, email and password are required' }, { status: 400 });
    }

    await dbConnect();

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return NextResponse.json({ error: 'User already exists' }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: role || 'Member',
      isActive: true,
    });

    return NextResponse.json({
      message: 'Member created successfully',
      user: { _id: user._id, name: user.name, email: user.email, role: user.role }
    }, { status: 201 });

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}