
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useTaskSync } from '@/app/lib/taskSync';
import Icon from '../components/Icon';

// ── New Task Modal ─────────────────────────────────────────────
function NewTaskModal({ onClose, onCreated }) {
  const { data: session } = useSession();
  const [form, setForm] = useState({
    title: '', description: '', priority: 'medium', status: 'todo', dueDate: ''
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [assignMode, setAssignMode] = useState('me');
  const [selectedUser, setSelectedUser] = useState('');
  const [teamMembers, setTeamMembers] = useState([]);
  const [selectedTeam, setSelectedTeam] = useState('');
  const [selectedMember, setSelectedMember] = useState('');

  useEffect(() => {
    if (session?.user?.role === 'GenSec') {
      Promise.all([
        fetch('/api/users').then(res => res.json()),
        fetch('/api/teams').then(res => res.json()),
      ]).then(([userData, teamData]) => {
        if (userData.users) setUsers(userData.users);
        if (teamData.teams) setTeams(teamData.teams);
      }).catch(err => console.error(err));
    } else if (session?.user?.role === 'Head') {
      fetch('/api/teams').then(res => res.json()).then(data => {
        const team = data.teams?.[0];
        if (team) {
          setTeamMembers(team.members || []);
        }
      }).catch(err => console.error(err));
    }
  }, [session]);

  const handleSubmit = async () => {
    if (!form.title.trim()) { setError('Title is required'); return; }

    const payload = { ...form };

    if (session?.user?.role === 'GenSec') {
      if (assignMode === 'member') {
        if (!selectedUser) { setError('Please choose a member to assign'); return; }
        payload.assignedTo = [selectedUser];
      }
      if (assignMode === 'team') {
        if (!selectedTeam) { setError('Please choose a team to assign'); return; }
        const team = teams.find(t => t._id === selectedTeam);
        payload.assignedTo = team?.members?.map(m => m._id || m).filter(Boolean) || [];
      }
      if (assignMode === 'head') {
        if (!selectedTeam) { setError('Please choose a team head to assign'); return; }
        const team = teams.find(t => t._id === selectedTeam);
        if (!team?.head) { setError('Selected team has no head assigned'); return; }
        payload.assignedTo = [team.head._id || team.head];
      }
    }

    if (session?.user?.role === 'Head' && selectedMember) {
      payload.assignedTo = [selectedMember];
    }

    setSaving(true);
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) { onCreated(data.task); onClose(); }
      else {
        console.error('Task create failed', data);
        setError(data.error || data.message || 'Failed to create task');
      }
    } catch (err) {
      console.error('Task create exception', err);
      setError('Something went wrong');
    }
    finally { setSaving(false); }
  };

  const inputStyle = {
    width: '100%', padding: '10px 12px', borderRadius: '8px',
    border: '1px solid #e2e8f0', fontSize: '0.9rem',
    fontFamily: 'Josefin Sans, sans-serif', boxSizing: 'border-box', marginTop: '6px'
  };
  const labelStyle = { fontSize: '0.8rem', fontWeight: '600', color: '#555', display: 'block' };

  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)',
      zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        backgroundColor: '#fff', borderRadius: '16px', padding: '32px',
        width: '460px', maxWidth: '90vw', boxShadow: '0 20px 60px rgba(0,0,0,0.2)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: '700', color: '#003333' }}>Create New Task</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.4rem', cursor: 'pointer', color: '#999' }}>×</button>
        </div>
        {error && <p style={{ color: '#cc3300', fontSize: '0.85rem', marginBottom: '12px', backgroundColor: '#fff0ee', padding: '8px 12px', borderRadius: '8px' }}>{error}</p>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={labelStyle}>Title *</label>
            <input style={inputStyle} placeholder="Task title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label style={labelStyle}>Description</label>
            <textarea style={{ ...inputStyle, height: '80px', resize: 'vertical' }} placeholder="Optional description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <label style={labelStyle}>Priority</label>
              <select style={inputStyle} value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Status</label>
              <select style={inputStyle} value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="review">In Review</option>
                <option value="done">Done</option>
                <option value="blocked">Blocked</option>
              </select>
            </div>
          </div>
          <div>
            <label style={labelStyle}>Due Date</label>
            <input type="date" style={inputStyle} value={form.dueDate} onChange={e => setForm({ ...form, dueDate: e.target.value })} />
          </div>
          {session?.user?.role === 'GenSec' && (
            <div>
              <label style={labelStyle}>Assign Task</label>
              <div style={{ display: 'grid', gap: '12px' }}>
                <select style={inputStyle} value={assignMode} onChange={e => {
                  setAssignMode(e.target.value);
                  setSelectedUser('');
                  setSelectedTeam('');
                  setError('');
                }}>
                  <option value="me">Assign to me</option>
                  <option value="member">Assign to member</option>
                  <option value="team">Assign to team</option>
                  <option value="head">Assign to team head</option>
                </select>

                {assignMode === 'member' && (
                  <select style={inputStyle} value={selectedUser} onChange={e => setSelectedUser(e.target.value)}>
                    <option value="">Select a member</option>
                    {users.map(user => (
                      <option key={user._id} value={user._id}>
                        {user.name || user.email} {user.role ? `(${user.role})` : ''}
                      </option>
                    ))}
                  </select>
                )}

                {(assignMode === 'team' || assignMode === 'head') && (
                  <select style={inputStyle} value={selectedTeam} onChange={e => setSelectedTeam(e.target.value)}>
                    <option value="">Select a team</option>
                    {teams.map(team => (
                      <option key={team._id} value={team._id}>
                        {team.name} {team.members ? `(${team.members.length} members)` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          )}

          {session?.user?.role === 'Head' && (
            <div>
              <label style={labelStyle}>Assign to Team Member</label>
              <select style={inputStyle} value={selectedMember} onChange={e => setSelectedMember(e.target.value)}>
                <option value="">Select a member of your team</option>
                {teamMembers.map(member => (
                  <option key={member._id} value={member._id}>
                    {member.name || member.email} {member._id === session.user.id ? '(Me)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: '12px', marginTop: '28px', justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '10px 20px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', cursor: 'pointer', fontWeight: '600', color: '#555', fontFamily: 'Josefin Sans, sans-serif' }}>Cancel</button>
          <button onClick={handleSubmit} disabled={saving} style={{ padding: '10px 24px', borderRadius: '8px', border: 'none', backgroundColor: '#003333', color: '#fff', cursor: 'pointer', fontWeight: '600', fontSize: '0.9rem', opacity: saving ? 0.7 : 1, fontFamily: 'Josefin Sans, sans-serif' }}>
            {saving ? 'Creating...' : 'Create Task'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Task Detail Modal (no comments) ───────────────────────────
function TaskDetailModal({ task, onClose, onStatusChange, onDelete, canUpdate, canDelete }) {
  const priorityColors = {
    high:     { bg: '#FFE0C7', color: '#cc3300' },
    critical: { bg: '#ffe0e0', color: '#cc0000' },
    medium:   { bg: '#e0f7f7', color: '#007979' },
    low:      { bg: '#f0f0f0', color: '#555' },
  };
  const pc = priorityColors[task.priority] || priorityColors.medium;

  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)',
      zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        backgroundColor: '#fff', borderRadius: '16px', width: '480px',
        maxWidth: '95vw', boxShadow: '0 20px 60px rgba(0,0,0,0.2)', overflow: 'hidden'
      }}>
        <div style={{ padding: '24px 28px', backgroundColor: '#FFF9F2' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ flex: 1 }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: '700', color: '#003333', fontFamily: 'Josefin Sans, sans-serif' }}>
                {task.title}
              </h2>
              {task.description && (
                <p style={{ margin: '6px 0 0', fontSize: '0.85rem', color: '#007979', fontFamily: 'Josefin Sans, sans-serif' }}>
                  {task.description}
                </p>
              )}
            </div>
            <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.4rem', cursor: 'pointer', color: '#999', marginLeft: '12px' }}>×</button>
          </div>

          <div style={{ display: 'flex', gap: '10px', marginTop: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', backgroundColor: pc.bg, color: pc.color, fontFamily: 'Josefin Sans, sans-serif' }}>
              {task.priority}
            </span>
            {task.dueDate && (
              <span style={{ fontSize: '0.78rem', color: '#007979', fontFamily: 'Josefin Sans, sans-serif', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <Icon name="calendar" size={14} color="#007979" />
                Due: {new Date(task.dueDate).toLocaleDateString()}
              </span>
            )}
            {canUpdate ? (
              <select
                value={task.status}
                onChange={e => onStatusChange(task._id, e.target.value)}
                style={{
                  fontSize: '0.8rem', padding: '4px 8px', borderRadius: '8px',
                  border: '1px solid #FFE0C7', backgroundColor: '#fff',
                  color: '#003333', cursor: 'pointer', fontFamily: 'Josefin Sans, sans-serif'
                }}
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="review">In Review</option>
                <option value="done">Done</option>
                <option value="blocked">Blocked</option>
              </select>
            ) : (
              <span style={{ fontSize: '0.8rem', padding: '6px 10px', borderRadius: '8px', border: '1px solid #FFE0C7', backgroundColor: '#f4f4f4', color: '#555', fontFamily: 'Josefin Sans, sans-serif' }}>
                {task.status}
              </span>
            )}
            {canDelete && (
              <button
                onClick={() => { onDelete(task._id); onClose(); }}
                style={{ marginLeft: 'auto', background: 'none', border: '1px solid #FFE0C7', borderRadius: '8px', padding: '4px 10px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: '#cc3300', fontFamily: 'Josefin Sans, sans-serif' }}
              >
                <Icon name="trash" size={16} color="#cc3300" />
                Delete Task
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Dashboard Page ─────────────────────────────────────────────
export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const isGenSec = session?.user?.role === 'GenSec';
  const isHead = session?.user?.role === 'Head';
  const isMember = session?.user?.role === 'Member';
  const isViewer = session?.user?.role === 'Viewer';
  const canCreateTask = !isViewer;

  const canUpdateTask = (task) => {
    if (!session?.user) return false;
    if (isGenSec) return true;
    if (isHead) {
      if (String(task.teamId) !== String(session.user.teamId)) return false;
      const assigned = (task.assignedTo || []).map((a) => String(a._id || a));
      return String(task.createdBy) === String(session.user.id) || assigned.includes(session.user.id);
    }
    if (isMember) {
      const assigned = (task.assignedTo || []).map((a) => String(a._id || a));
      return String(task.createdBy) === String(session.user.id) || assigned.includes(session.user.id);
    }
    return false;
  };

  const canDeleteTask = (task) => {
    if (!session?.user) return false;
    if (isGenSec) return true;
    if (isHead) {
      if (String(task.teamId) !== String(session.user.teamId)) return false;
      const assigned = (task.assignedTo || []).map((a) => String(a._id || a));
      return String(task.createdBy) === String(session.user.id) || assigned.includes(session.user.id);
    }
    return false;
  };

  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showNewTask, setShowNewTask] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);

  const fetchTasks = useCallback(async () => {
    try {
      const res = await fetch('/api/tasks');
      const data = await res.json();
      if (data.tasks) setTasks(data.tasks);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useTaskSync(fetchTasks);
  useEffect(() => {
  if (status === 'unauthenticated') router.push('/login');
  if (status === 'authenticated') fetchTasks();
}, [status]);

useEffect(() => {
  const handleFocus = () => {
    if (status === 'authenticated') fetchTasks(); // ✅ now in scope
  };
  window.addEventListener('focus', handleFocus);
  return () => window.removeEventListener('focus', handleFocus);
}, [status]);


  const updateStatus = async (id, newStatus) => {
  try {
    const res = await fetch('/api/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ taskId: id, status: newStatus }),
    });
    if (res.ok) {
      setTasks(tasks.map(t => t._id === id ? { ...t, status: newStatus } : t));
      if (selectedTask?._id === id) setSelectedTask(prev => ({ ...prev, status: newStatus }));
    }
  } catch (err) { console.error(err); }
};

  const deleteTask = async (id) => {
  try {
    const res = await fetch('/api/tasks', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ taskId: id }),
    });
    if (res.ok) setTasks(tasks.filter(t => t._id !== id));
  } catch (err) { console.error(err); }
};

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dueToday   = tasks.filter(t => t.dueDate && new Date(t.dueDate).toDateString() === today.toDateString() && t.status !== 'done').length;
  const inProgress = tasks.filter(t => t.status === 'in_progress').length;
  const completed  = tasks.filter(t => t.status === 'done').length;
  const overdue    = tasks.filter(t => t.dueDate && new Date(t.dueDate) < today && t.status !== 'done').length;

  const userName = session?.user?.name || 'there';

  const statCards = [
    { label: 'DUE TODAY',   value: dueToday,   icon: 'calendar', color: '#cc3300' },
    { label: 'IN PROGRESS', value: inProgress,  icon: 'bolt', color: '#cc3300' },
    { label: 'COMPLETED',   value: completed,   icon: 'check', color: '#007979' },
    { label: 'OVERDUE',     value: overdue,     icon: 'alert', color: '#cc3300' },
  ];

  const priorityColors = {
    high:     { bg: '#FFE0C7', color: '#cc3300' },
    critical: { bg: '#ffe0e0', color: '#cc0000' },
    medium:   { bg: '#e0f7f7', color: '#007979' },
    low:      { bg: '#f0f0f0', color: '#555' },
  };

  return (
    <div style={{ padding: '40px 48px', fontFamily: 'Josefin Sans, sans-serif' }}>

      {/* Modals */}
      {showNewTask && (
        <NewTaskModal
          onClose={() => setShowNewTask(false)}
          onCreated={(newTask) => setTasks(prev => [newTask, ...prev])}
        />
      )}
      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onStatusChange={updateStatus}
          onDelete={deleteTask}
          canUpdate={canUpdateTask(selectedTask)}
          canDelete={canDeleteTask(selectedTask)}
        />
      )}

      {/* Greeting */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '0' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: '700', color: '#003333', margin: 0 }}>
          Good day, {userName}
        </h1>
        <Icon name="checkCircle" size={24} color="#007979" />
      </div>
      <p style={{ color: '#007979', marginTop: '6px', marginBottom: '36px', fontSize: '1rem' }}>
        Here&apos;s what&apos;s happening with your tasks today.
      </p>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px', marginBottom: '36px' }}>
        {statCards.map(card => (
          <div key={card.label} style={{
            backgroundColor: '#fff', borderRadius: '16px',
            padding: '24px 20px', boxShadow: '0 2px 8px rgba(0,121,121,0.08)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}>
            <div>
              <p style={{ margin: 0, fontSize: '0.7rem', fontWeight: '700', color: '#007979', letterSpacing: '0.08em' }}>{card.label}</p>
              <p style={{ margin: '8px 0 0', fontSize: '2rem', fontWeight: '700', color: card.color }}>
                {loading ? '...' : card.value}
              </p>
            </div>
            <Icon name={card.icon} size={28} color={card.color} />
          </div>
        ))}
      </div>

      {/* My Tasks */}
      <div style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '28px', boxShadow: '0 2px 8px rgba(0,121,121,0.08)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: '700', color: '#003333' }}>My Tasks</h2>
          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
            <button onClick={() => router.push('/kanban')} style={{ background: 'none', border: 'none', color: '#007979', fontWeight: '600', cursor: 'pointer', fontSize: '0.9rem' }}>
              View Kanban →
            </button>
            {canCreateTask && (
              <button onClick={() => setShowNewTask(true)} style={{ backgroundColor: '#003333', color: '#fff', border: 'none', borderRadius: '8px', padding: '10px 18px', fontWeight: '600', cursor: 'pointer', fontSize: '0.9rem', fontFamily: 'Josefin Sans, sans-serif' }}>
                + New Task
              </button>
            )}
          </div>
        </div>

        <hr style={{ border: 'none', borderTop: '1px solid #FFE0C7', marginBottom: '20px' }} />

        {loading ? (
          <p style={{ textAlign: 'center', color: '#007979' }}>Loading tasks...</p>
        ) : tasks.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 0' }}>
            <div style={{ fontSize: '3rem', marginBottom: '12px' }}>
              <Icon name="clipboard" size={36} color="#007979" />
            </div>
            <p style={{ color: '#003333', fontWeight: '600', margin: 0 }}>No tasks yet</p>
            <p style={{ color: '#007979', fontSize: '0.85rem', marginTop: '6px' }}>Click &quot;+ New Task&quot; to get started</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {tasks.map(task => {
              const pc = priorityColors[task.priority] || priorityColors.low;
              return (
                <div key={task._id} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '14px 18px', borderRadius: '10px', backgroundColor: '#FFF9F2',
                  border: '1px solid #FFE0C7', gap: '16px'
                }}>
                  <div
                    onClick={() => setSelectedTask(task)}
                    style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, cursor: 'pointer' }}
                  >
                    <div style={{ width: '4px', height: '40px', borderRadius: '4px', backgroundColor: pc.color }} />
                    <div>
                      <p style={{ margin: 0, fontWeight: '600', color: '#003333', fontSize: '0.95rem', textDecoration: 'underline dotted' }}>
                        {task.title}
                      </p>
                      {task.description && (
                        <p style={{ margin: '2px 0 6px', fontSize: '0.78rem', color: '#007979' }}>{task.description}</p>
                      )}
                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginTop: task.description ? '6px' : '0' }}>
                        <span style={{ fontSize: '0.72rem', color: '#555' }}><strong>Created by:</strong> {task.createdBy?.name || 'Unknown'}</span>
                        <span style={{ fontSize: '0.72rem', color: '#555' }}><strong>Assigned to:</strong> {Array.isArray(task.assignedTo) && task.assignedTo.length > 0 ? task.assignedTo.map(a => a.name || a.email || a).join(', ') : 'Unassigned'}</span>
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                    {task.dueDate && (
                      <span style={{ fontSize: '0.78rem', color: '#007979', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Icon name="calendar" size={14} color="#007979" />
                        {new Date(task.dueDate).toLocaleDateString()}
                      </span>
                    )}
                    {task.priority && (
                      <span style={{ fontSize: '0.72rem', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', backgroundColor: pc.bg, color: pc.color }}>
                        {task.priority}
                      </span>
                    )}
                    <select
                      value={task.status}
                      onChange={e => updateStatus(task._id, e.target.value)}
                      onClick={e => e.stopPropagation()}
                      disabled={!canUpdateTask(task)}
                      style={{ fontSize: '0.8rem', padding: '4px 8px', borderRadius: '8px', border: '1px solid #FFE0C7', backgroundColor: canUpdateTask(task) ? '#fff' : '#f4f4f4', color: '#003333', cursor: canUpdateTask(task) ? 'pointer' : 'not-allowed', fontFamily: 'Josefin Sans, sans-serif' }}
                    >
                      <option value="todo">To Do</option>
                      <option value="in_progress">In Progress</option>
                      <option value="review">In Review</option>
                      <option value="done">Done</option>
                      <option value="blocked">Blocked</option>
                    </select>
                    {canDeleteTask(task) && (
                      <button
                        onClick={e => { e.stopPropagation(); deleteTask(task._id); }}
                        style={{ background: 'none', border: '1px solid #FFE0C7', borderRadius: '8px', padding: '4px 8px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: '#cc3300' }}
                      >
                        <Icon name="trash" size={16} color="#cc3300" />
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
