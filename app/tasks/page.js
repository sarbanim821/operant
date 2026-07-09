'use client';
import { useSession } from 'next-auth/react';
import { useRouter, useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Icon from '../components/Icon';

export default function TaskDetailPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const params = useParams();
  const taskId = params?.id;

  const [task, setTask] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login');
    if (status === 'authenticated' && taskId) {
      fetchTask();
      fetchComments();
    }
  }, [status, taskId]);

  const fetchTask = async () => {
    const res = await fetch('/api/tasks');
    const data = await res.json();
    if (data.tasks) {
      const found = data.tasks.find(t => t._id === taskId);
      setTask(found);
    }
  };

  const fetchComments = async () => {
    const res = await fetch(`/api/tasks/${taskId}/comments`);
    const data = await res.json();
    if (data.comments) setComments(data.comments);
  };

  const handleComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setLoading(true);

    const res = await fetch(`/api/tasks/${taskId}/comments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ body: newComment }),
    });

    const data = await res.json();
    setLoading(false);

    if (data.comment) {
      setComments([...comments, data.comment]);
      setNewComment('');
    }
  };

  const deleteComment = async (commentId) => {
    if (!confirm('Delete this comment?')) return;

    const res = await fetch(`/api/tasks/${taskId}/comments`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ commentId }),
    });

    const data = await res.json();
    if (data.message) {
      setComments(comments.filter(c => c._id !== commentId));
    }
  };

  const priorityColor = (p) => ({
    critical: '#cc3300',
    high: '#cc6600',
    medium: '#007979',
    low: '#26BDBE',
  }[p] || '#999');

  const statusLabel = (s) => ({
    todo: 'To Do',
    in_progress: 'In Progress',
    review: 'In Review',
    done: 'Done',
    blocked: 'Blocked',
  }[s] || s);

  if (status === 'loading' || !task) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#FFF2E6', color: '#007979', fontFamily: 'Josefin Sans, sans-serif' }}>
      Loading...
    </div>
  );

  return (
    <div style={{ padding: '36px', backgroundColor: '#FFF2E6', minHeight: '100vh', fontFamily: 'Josefin Sans, sans-serif' }}>

      {/* Back button */}
      <Link href="/dashboard" style={{ color: '#26BDBE', textDecoration: 'none', fontSize: '0.9rem', fontWeight: '600', letterSpacing: '0.03em', display: 'inline-block', marginBottom: '24px' }}>
        ← Back to Dashboard
      </Link>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '24px' }}>

        {/* Left — Task Details */}
        <div>
          <div style={{ backgroundColor: '#fff', borderRadius: '14px', border: '1px solid #FFE0C7', padding: '28px', marginBottom: '24px', boxShadow: '0 2px 8px rgba(0,121,121,0.07)' }}>

            {/* Title */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', marginBottom: '20px' }}>
              <div style={{ width: '4px', minHeight: '40px', backgroundColor: priorityColor(task.priority), borderRadius: '2px', marginTop: '4px' }} />
              <div style={{ flex: 1 }}>
                <h1 style={{ fontFamily: 'Gravitas One, serif', fontSize: '1.6rem', color: '#007979', marginBottom: '8px' }}>
                  {task.title}
                </h1>
                <p style={{ color: '#26BDBE', fontSize: '0.9rem', lineHeight: '1.6' }}>
                  {task.description || 'No description provided.'}
                </p>
              </div>
            </div>

            {/* Meta */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', padding: '20px', backgroundColor: '#FFF2E6', borderRadius: '10px' }}>
              <div>
                <p style={{ fontSize: '0.72rem', color: '#26BDBE', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '600', marginBottom: '6px' }}>Priority</p>
                <span style={{ fontSize: '0.85rem', fontWeight: '700', color: priorityColor(task.priority), textTransform: 'capitalize' }}>
                  {task.priority}
                </span>
              </div>
              <div>
                <p style={{ fontSize: '0.72rem', color: '#26BDBE', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '600', marginBottom: '6px' }}>Status</p>
                <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#007979' }}>
                  {statusLabel(task.status)}
                </span>
              </div>
              <div>
                <p style={{ fontSize: '0.72rem', color: '#26BDBE', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '600', marginBottom: '6px' }}>Due Date</p>
                <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#007979' }}>
                  {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'No due date'}
                </span>
              </div>
            </div>
          </div>

          {/* Comments Section */}
          <div style={{ backgroundColor: '#fff', borderRadius: '14px', border: '1px solid #FFE0C7', overflow: 'hidden', boxShadow: '0 2px 8px rgba(0,121,121,0.07)' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #FFE0C7' }}>
              <h3 style={{ fontFamily: 'Gravitas One, serif', fontSize: '1.1rem', color: '#007979' }}>
                Comments ({comments.length})
              </h3>
            </div>

            {/* Comment List */}
            <div style={{ padding: '16px 24px' }}>
              {comments.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '32px', color: '#26BDBE' }}>
                  <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#E0F7F7', margin: '0 auto 8px' }}>
                    <Icon name="chat" size={26} color="#007979" />
                  </div>
                  <p style={{ fontSize: '0.9rem', letterSpacing: '0.02em' }}>No comments yet. Be the first!</p>
                </div>
              ) : (
                comments.map((comment) => (
                  <div key={comment._id} style={{
                    display: 'flex',
                    gap: '12px',
                    marginBottom: '16px',
                    padding: '14px',
                    backgroundColor: '#FFF2E6',
                    borderRadius: '10px',
                  }}>
                    <div style={{
                      width: '34px', height: '34px', borderRadius: '50%',
                      backgroundColor: '#007979', display: 'flex',
                      alignItems: 'center', justifyContent: 'center',
                      color: '#FFF2E6', fontSize: '0.85rem', fontWeight: '700',
                      flexShrink: 0,
                      fontFamily: 'Gravitas One, serif',
                    }}>
                      {comment.author?.name?.[0]?.toUpperCase()}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <span style={{ fontWeight: '700', fontSize: '0.88rem', color: '#007979', letterSpacing: '0.02em' }}>
                          {comment.author?.name}
                        </span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ fontSize: '0.75rem', color: '#26BDBE' }}>
                            {new Date(comment.createdAt).toLocaleDateString()} {new Date(comment.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          {(comment.author?._id === session?.user?.id || session?.user?.role === 'GenSec') && (
                            <button
                              onClick={() => deleteComment(comment._id)}
                              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0', color: '#cc3300', display: 'flex', alignItems: 'center' }}
                            >
                              <Icon name="trash" size={16} color="#cc3300" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p style={{ fontSize: '0.9rem', color: '#003333', lineHeight: '1.5', letterSpacing: '0.01em' }}>
                        {comment.body}
                      </p>
                    </div>
                  </div>
                ))
              )}

              {/* Add Comment Form */}
              <form onSubmit={handleComment} style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #FFE0C7' }}>
                <textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Write a comment..."
                  rows={3}
                  style={{
                    width: '100%', padding: '12px 14px', borderRadius: '8px',
                    border: '1px solid #FFE0C7', backgroundColor: '#fff',
                    color: '#003333', fontSize: '0.9rem', resize: 'vertical',
                    boxSizing: 'border-box', outline: 'none',
                    fontFamily: 'Josefin Sans, sans-serif', lineHeight: '1.5',
                    marginBottom: '12px',
                  }}
                />
                <button
                  type="submit"
                  disabled={loading || !newComment.trim()}
                  style={{
                    padding: '10px 24px', backgroundColor: '#007979',
                    color: '#FFF2E6', border: 'none', borderRadius: '8px',
                    cursor: 'pointer', fontWeight: '700', fontSize: '0.85rem',
                    fontFamily: 'Josefin Sans, sans-serif', letterSpacing: '0.05em',
                    textTransform: 'uppercase', opacity: loading || !newComment.trim() ? 0.6 : 1,
                  }}
                >
                  {loading ? 'Posting...' : 'Post Comment'}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Right Panel — Task Info */}
        <div>
          <div style={{ backgroundColor: '#fff', borderRadius: '14px', border: '1px solid #FFE0C7', padding: '24px', boxShadow: '0 2px 8px rgba(0,121,121,0.07)' }}>
            <h3 style={{ fontFamily: 'Gravitas One, serif', fontSize: '1rem', color: '#007979', marginBottom: '20px' }}>
              Task Info
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div>
                <p style={{ fontSize: '0.72rem', color: '#26BDBE', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '600', marginBottom: '4px' }}>Created by</p>
                <p style={{ fontSize: '0.9rem', color: '#003333', fontWeight: '500' }}>{task.createdBy?.name || 'Unknown'}</p>
              </div>
              <div>
                <p style={{ fontSize: '0.72rem', color: '#26BDBE', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '600', marginBottom: '4px' }}>Assigned to</p>
                <p style={{ fontSize: '0.9rem', color: '#003333', fontWeight: '500' }}>{Array.isArray(task.assignedTo) && task.assignedTo.length > 0 ? task.assignedTo.map(a => a.name || a.email || a).join(', ') : 'Unassigned'}</p>
              </div>
              <div>
                <p style={{ fontSize: '0.72rem', color: '#26BDBE', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '600', marginBottom: '4px' }}>Created at</p>
                <p style={{ fontSize: '0.9rem', color: '#003333', fontWeight: '500' }}>
                  {task.createdAt ? new Date(task.createdAt).toLocaleDateString() : 'N/A'}
                </p>
              </div>
              <div>
                <p style={{ fontSize: '0.72rem', color: '#26BDBE', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '600', marginBottom: '4px' }}>Comments</p>
                <p style={{ fontSize: '0.9rem', color: '#003333', fontWeight: '500' }}>{comments.length}</p>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}