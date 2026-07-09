import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '../auth/[...nextauth]/route';
import { dbConnect } from '@/app/lib/mongodb';
import Notification from '../../models/Notification';

// 1. GET: Fetch all notifications for the logged-in user
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    await dbConnect();
    const notifications = await Notification.find({ recipient: session.user.id })
      .sort({ createdAt: -1 }) // Newest first
      .lean();

    return NextResponse.json({ notifications }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// 2. PATCH: Mark notifications as read
export async function PATCH(request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    await dbConnect();
    const { notificationId, markAllAllAsRead } = await request.json();

    if (markAllAllAsRead) {
      // Mark EVERY unread notification for this user as read
      await Notification.updateMany(
        { recipient: session.user.id, isUnread: true },
        { $set: { isUnread: false } }
      );
      return NextResponse.json({ message: 'All notifications marked as read' }, { status: 200 });
    } else if (notificationId) {
      // Mark a single specific notification as read
      const updated = await Notification.findOneAndUpdate(
        { _id: notificationId, recipient: session.user.id },
        { $set: { isUnread: false } },
        { new: true }
      );
      return NextResponse.json({ notification: updated }, { status: 200 });
    }

    return NextResponse.json({ error: 'Missing parameters' }, { status: 400 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
// 3. DELETE: Remove a notification completely
export async function DELETE(request) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    await dbConnect();
    const { notificationId } = await request.json();

    if (!notificationId) {
      return NextResponse.json({ error: 'Notification ID required' }, { status: 400 });
    }

    await Notification.deleteOne({ _id: notificationId, recipient: session.user.id });
    return NextResponse.json({ message: 'Notification removed successfully' }, { status: 200 });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}