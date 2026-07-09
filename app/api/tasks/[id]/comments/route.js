import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { dbConnect } from '../../../../lib/mongodb';
import Comment from '../../../../models/Comment';
import { authOptions } from '../../../auth/[...nextauth]/route';

export async function GET(req, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    const comments = await Comment.find({ task: params.id })
      .populate('author', 'name email')
      .sort({ createdAt: 1 });

    return NextResponse.json({ comments });

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    const { body } = await req.json();

    if (!body || body.trim() === '') {
      return NextResponse.json({ error: 'Comment cannot be empty' }, { status: 400 });
    }

    const comment = await Comment.create({
      task: params.id,
      author: session.user.id,
      body,
    });

    const populated = await Comment.findById(comment._id)
      .populate('author', 'name email');

    return NextResponse.json({ message: 'Comment added!', comment: populated }, { status: 201 });

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req, { params }) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await dbConnect();

    const { commentId } = await req.json();

    const comment = await Comment.findById(commentId);

    if (!comment) {
      return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
    }

    if (comment.author.toString() !== session.user.id && session.user.role !== 'GenSec') {
      return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
    }

    await Comment.findByIdAndDelete(commentId);

    return NextResponse.json({ message: 'Comment deleted!' });

  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}