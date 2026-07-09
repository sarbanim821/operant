'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { broadcastTaskRefresh } from '@/app/lib/taskSync';

const PRIORITY_COLORS = {
  critical: '#ef4444',
  high: '#f59e0b',
  medium: '#10b981',
  low: '#3b82f6',
};

const TEAM_PALETTE = ['#ff7f50', '#8b5cf6', '#22c55e', '#0ea5e9', '#f97316', '#ec4899'];

function formatDateKey(date) {
  return new Date(date).toISOString().split('T')[0];
}

function getWeekStart(date) {
  const d = new Date(date);
  const day = d.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + offset);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getMonthGrid(date) {
  const year = date.getFullYear();
  const month = date.getMonth();
  const start = new Date(year, month, 1);
  const startDay = start.getDay();
  const first = new Date(start);
  first.setDate(first.getDate() - (startDay === 0 ? 6 : startDay - 1));

  return Array.from({ length: 42 }, (_, index) => {
    const day = new Date(first);
    day.setDate(first.getDate() + index);
    return day;
  });
}

function getWeekGrid(date) {
  const start = getWeekStart(date);
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });
}

function getTeamColor(teamId) {
  if (!teamId) return '#94a3b8';
  const hash = Array.from(String(teamId)).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return TEAM_PALETTE[hash % TEAM_PALETTE.length];
}

export default function CalendarPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [tasks, setTasks] = useState([]);
  const [viewMode, setViewMode] = useState('month');
  const [colorMode, setColorMode] = useState('priority');
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login');
  }, [status, router]);

  useEffect(() => {
    async function loadTasks() {
      setLoading(true);
      try {
        const res = await fetch('/api/tasks');
        const data = await res.json();
        if (data.tasks) setTasks(data.tasks);
      } catch (err) {
        console.error(err);
        setError('Unable to load tasks.');
      } finally {
        setLoading(false);
      }
    }
    if (status === 'authenticated') loadTasks();
  }, [status]);

  const viewDates = viewMode === 'week' ? getWeekGrid(calendarDate) : getMonthGrid(calendarDate);
  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const monthName = calendarDate.toLocaleString('default', { month: 'long' });
  const year = calendarDate.getFullYear();

  const tasksByDate = viewDates.reduce((map, date) => {
    map[formatDateKey(date)] = [];
    return map;
  }, {});

  tasks.forEach((task) => {
    if (!task.dueDate) return;
    const key = formatDateKey(task.dueDate);
    if (tasksByDate[key]) tasksByDate[key].push(task);
  });

  const handlePrev = () => {
    const next = new Date(calendarDate);
    if (viewMode === 'week') next.setDate(next.getDate() - 7);
    else next.setMonth(next.getMonth() - 1);
    setCalendarDate(next);
  };

  const handleNext = () => {
    const next = new Date(calendarDate);
    if (viewMode === 'week') next.setDate(next.getDate() + 7);
    else next.setMonth(next.getMonth() + 1);
    setCalendarDate(next);
  };

  const renderColor = (task) => colorMode === 'team' ? getTeamColor(task.teamId) : PRIORITY_COLORS[task.priority] || '#94a3b8';

  const handleDrop = async (e, dateKey) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain');
    if (!id) return;
    const task = tasks.find((item) => String(item._id) === String(id));
    if (!task) return;

    try {
      const res = await fetch('/api/tasks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId: task._id, dueDate: dateKey }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error || 'Unable to reschedule task');
        return;
      }
      setTasks((current) => current.map((item) => item._id === task._id ? { ...item, dueDate: dateKey } : item));
      broadcastTaskRefresh();
    } catch (err) {
      console.error(err);
      setError('Unable to reschedule task');
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div style={{ padding: '40px', fontFamily: 'Josefin Sans, sans-serif', color: '#007979' }}>
        Loading calendar...
      </div>
    );
  }

  return (
    <div style={{ padding: '40px', fontFamily: 'Josefin Sans, sans-serif', minHeight: '100vh', backgroundColor: '#eaded5' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '16px', marginBottom: '24px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '2rem', color: '#003333' }}>Calendar</h1>
          <p style={{ margin: '8px 0 0', color: '#007979' }}>View tasks by due date and drag to reschedule.</p>
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button onClick={handlePrev} style={{ padding: '10px 16px', backgroundColor: '#fff', border: '1px solid #C6F6D5', borderRadius: '12px', cursor: 'pointer', color: '#065f46', fontWeight: '700' }}>Previous</button>
          <button onClick={handleNext} style={{ padding: '10px 16px', backgroundColor: '#fff', border: '1px solid #C6F6D5', borderRadius: '12px', cursor: 'pointer', color: '#065f46', fontWeight: '700' }}>Next</button>
          <button onClick={() => setViewMode('month')} style={{ padding: '10px 16px', backgroundColor: viewMode === 'month' ? '#26BDBE' : '#fff', border: '1px solid #26BDBE', borderRadius: '12px', cursor: 'pointer', color: viewMode === 'month' ? '#003333' : '#007979', fontWeight: '700' }}>Month</button>
          <button onClick={() => setViewMode('week')} style={{ padding: '10px 16px', backgroundColor: viewMode === 'week' ? '#26BDBE' : '#fff', border: '1px solid #26BDBE', borderRadius: '12px', cursor: 'pointer', color: viewMode === 'week' ? '#003333' : '#007979', fontWeight: '700' }}>Week</button>
          <button onClick={() => setColorMode('priority')} style={{ padding: '10px 16px', backgroundColor: colorMode === 'priority' ? '#f8fafc' : '#fff', border: '1px solid #c6f6d5', borderRadius: '12px', cursor: 'pointer', color: '#065f46', fontWeight: '700' }}>Priority</button>
          <button onClick={() => setColorMode('team')} style={{ padding: '10px 16px', backgroundColor: colorMode === 'team' ? '#f8fafc' : '#fff', border: '1px solid #c6f6d5', borderRadius: '12px', cursor: 'pointer', color: '#065f46', fontWeight: '700' }}>Team</button>
        </div>
      </div>

      {error && <div style={{ marginBottom: '16px', padding: '12px 16px', backgroundColor: '#fee2e2', color: '#991b1b', borderRadius: '12px' }}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '10px', marginBottom: '10px' }}>
        {weekDays.map((day) => (
          <div key={day} style={{ color: '#475569', fontWeight: '700', textAlign: 'center' }}>{day}</div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '10px' }}>
        {viewDates.map((date) => {
          const key = formatDateKey(date);
          const dayTasks = tasksByDate[key] || [];
          const inMonth = date.getMonth() === calendarDate.getMonth();
          return (
            <div
              key={key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDrop(e, key)}
              style={{
                minHeight: '120px',
                borderRadius: '18px',
                backgroundColor: inMonth ? '#ffffff' : '#f1f5f9',
                border: '1px solid #e2e8f0',
                padding: '12px',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span style={{ fontWeight: '700', color: inMonth ? '#0f172a' : '#94a3b8' }}>{date.getDate()}</span>
                <span style={{ fontSize: '0.7rem', color: '#64748b' }}>{dayTasks.length}</span>
              </div>
              <div style={{ display: 'grid', gap: '6px', flex: 1 }}>
                {dayTasks.slice(0, 3).map((task) => (
                  <div
                    key={task._id}
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', String(task._id));
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '14px',
                      backgroundColor: renderColor(task),
                      color: '#0f172a',
                      fontSize: '0.75rem',
                      fontWeight: '700',
                      cursor: 'grab',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {task.title}
                  </div>
                ))}
                {dayTasks.length > 3 && (
                  <div style={{ fontSize: '0.72rem', color: '#475569' }}>+{dayTasks.length - 3} more</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop: '24px', display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#334155' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '999px', backgroundColor: PRIORITY_COLORS.critical }} />
          Critical
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#334155' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '999px', backgroundColor: PRIORITY_COLORS.high }} />
          High
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#334155' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '999px', backgroundColor: PRIORITY_COLORS.medium }} />
          Medium
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#334155' }}>
          <span style={{ width: '10px', height: '10px', borderRadius: '999px', backgroundColor: PRIORITY_COLORS.low }} />
          Low
        </div>
      </div>
    </div>
  );
}
