'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useTaskSync } from '@/app/lib/taskSync';
import Icon from '../components/Icon';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend
} from 'recharts';

export default function AnalyticsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [tasks, setTasks] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const isGenSec = session?.user?.role === 'GenSec';
  const isHead = session?.user?.role === 'Head';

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
  }, [isGenSec]);

  const fetchAnalytics = useCallback(async () => {
    try {
      const res = await fetch('/api/analytics');
      const data = await res.json();
      if (res.ok) setAnalytics(data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useTaskSync(fetchTasks);

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login');
  }, [status]);

  useEffect(() => {
    if (status === 'authenticated') {
      if (isGenSec || isHead) {
        fetchTasks();
        fetchAnalytics();
      } else {
        setLoading(false);
      }
    }
  }, [status, isGenSec, isHead, fetchTasks, fetchAnalytics]);

  // ── Derived stats ──────────────────────────────────────────────

  const total      = analytics?.summary?.totalTasks ?? tasks.length;
  const completed  = analytics?.summary?.completedTasks ?? tasks.filter(t => t.status === 'done').length;
  const inProgress = analytics?.summary?.inProgressTasks ?? tasks.filter(t => t.status === 'in_progress').length;
  const overdue    = tasks.filter(t => {
    if (!t.dueDate) return false;
    return new Date(t.dueDate) < new Date() && t.status !== 'done';
  }).length;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  // Tasks completed over time (last 7 days)
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d;
  });

  const completedOverTime = last7Days.map(day => {
    const label = day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const count = tasks.filter(t => {
      if (t.status !== 'done') return false;
      const updated = new Date(t.updatedAt);
      return updated.toDateString() === day.toDateString();
    }).length;
    return { day: day.toLocaleDateString('en-US', { weekday: 'short' }), fullLabel: label, completed: count };
  });

  // Tasks by status
  const statusData = [
    { name: 'To Do',       value: tasks.filter(t => t.status === 'todo').length,        color: '#6366f1' },
    { name: 'In Progress', value: tasks.filter(t => t.status === 'in_progress').length, color: '#f59e0b' },
    { name: 'In Review',   value: tasks.filter(t => t.status === 'review').length,      color: '#8b5cf6' },
    { name: 'Done',        value: tasks.filter(t => t.status === 'done').length,        color: '#10b981' },
    { name: 'Blocked',     value: tasks.filter(t => t.status === 'blocked').length,     color: '#ef4444' },
  ].filter(d => d.value > 0);

  // Tasks by priority
  const priorityData = [
    { name: 'Critical', value: tasks.filter(t => t.priority === 'critical').length, color: '#ef4444' },
    { name: 'High',     value: tasks.filter(t => t.priority === 'high').length,     color: '#f97316' },
    { name: 'Medium',   value: tasks.filter(t => t.priority === 'medium').length,   color: '#3b82f6' },
    { name: 'Low',      value: tasks.filter(t => t.priority === 'low').length,      color: '#22c55e' },
  ].filter(d => d.value > 0);

  // Tasks created over last 7 days
  const createdOverTime = last7Days.map(day => {
    const count = tasks.filter(t => {
      const created = new Date(t.createdAt);
      return created.toDateString() === day.toDateString();
    }).length;
    return { day: day.toLocaleDateString('en-US', { weekday: 'short' }), created: count };
  });

  // ── Styles ─────────────────────────────────────────────────────

  const cardStyle = {
    backgroundColor: '#fff', borderRadius: '16px',
    padding: '24px', boxShadow: '0 2px 8px rgba(0,121,121,0.08)',
  };

  const statCards = [
    { label: 'Total Tasks',      value: total,           icon: 'clipboard', color: '#007979' },
    { label: 'Completed',        value: completed,       icon: 'check', color: '#10b981' },
    { label: 'In Progress',      value: inProgress,      icon: 'bolt', color: '#f59e0b' },
    { label: 'Overdue',          value: overdue,         icon: 'alert', color: '#cc3300' },
    { label: 'Completion Rate',  value: `${completionRate}%`, icon: 'chart', color: '#6366f1' },
  ];

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          backgroundColor: '#fff', border: '1px solid #FFE0C7',
          borderRadius: '10px', padding: '10px 14px',
          fontSize: '0.85rem', color: '#003333', fontFamily: 'Josefin Sans, sans-serif'
        }}>
          <p style={{ margin: 0, fontWeight: '700' }}>{label}</p>
          {payload.map((p, i) => (
            <p key={i} style={{ margin: '4px 0 0', color: p.color }}>
              {p.name}: {p.value}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (status === 'authenticated' && !isGenSec && !isHead) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', backgroundColor: '#FFF2E6', color: '#003333', fontFamily: 'Josefin Sans, sans-serif', padding: '24px' }}>
      <div style={{ maxWidth: '520px', textAlign: 'center', backgroundColor: '#fff', padding: '32px', borderRadius: '18px', boxShadow: '0 16px 40px rgba(0,0,0,0.08)' }}>
        <h1 style={{ margin: 0, fontSize: '2rem', color: '#003333' }}>Access Denied</h1>
        <p style={{ margin: '18px 0 0', color: '#555', fontSize: '1rem', lineHeight: '1.7' }}>
          Team analytics are only available for GenSec and Head users. Please contact your administrator if you need access.
        </p>
      </div>
    </div>
  );

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', fontFamily: 'Josefin Sans, sans-serif', color: '#007979' }}>
      Loading analytics...
    </div>
  );

  return (
    <div style={{ padding: '40px 48px', fontFamily: 'Josefin Sans, sans-serif' }}>

      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Icon name="analytics" size={28} color="#003333" />
          <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: '700', color: '#003333' }}>
            Analytics
          </h1>
        </div>
        <p style={{ margin: '6px 0 0', color: '#007979', fontSize: '1rem' }}>
          Overview of your task performance
        </p>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '16px', marginBottom: '32px' }}>
        {statCards.map(card => (
          <div key={card.label} style={{ ...cardStyle, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <Icon name={card.icon} size={26} color={card.color} />
            <p style={{ margin: 0, fontSize: '0.7rem', fontWeight: '700', color: '#aaa', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              {card.label}
            </p>
            <p style={{ margin: 0, fontSize: '1.8rem', fontWeight: '700', color: card.color }}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Row 1: Completed Over Time + Created Over Time */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>

        {/* Tasks Completed Over Time */}
        <div style={cardStyle}>
          <h2 style={{ margin: '0 0 20px', fontSize: '1rem', fontWeight: '700', color: '#003333', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Icon name="check" size={18} color="#10b981" />
            Tasks Completed — Last 7 Days
          </h2>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={completedOverTime}>
              <CartesianGrid strokeDasharray="3 3" stroke="#FFF2E6" />
              <XAxis dataKey="day" tick={{ fontSize: 12, fontFamily: 'Josefin Sans', fill: '#999' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fontFamily: 'Josefin Sans', fill: '#999' }} />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone" dataKey="completed" name="Completed"
                stroke="#10b981" strokeWidth={2.5}
                dot={{ fill: '#10b981', r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Tasks Created Over Time */}
        <div style={cardStyle}>
          <h2 style={{ margin: '0 0 20px', fontSize: '1rem', fontWeight: '700', color: '#003333', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Icon name="clipboard" size={18} color="#007979" />
            Tasks Created — Last 7 Days
          </h2>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={createdOverTime}>
              <CartesianGrid strokeDasharray="3 3" stroke="#FFF2E6" />
              <XAxis dataKey="day" tick={{ fontSize: 12, fontFamily: 'Josefin Sans', fill: '#999' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fontFamily: 'Josefin Sans', fill: '#999' }} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="created" name="Created" fill="#007979" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 2: Status Pie + Priority Pie */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>

        {/* Tasks by Status */}
        <div style={cardStyle}>
          <h2 style={{ margin: '0 0 20px', fontSize: '1rem', fontWeight: '700', color: '#003333', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Icon name="analytics" size={18} color="#6366f1" />
            Tasks by Status
          </h2>
          {statusData.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#aaa', padding: '40px 0' }}>No data yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={statusData} cx="50%" cy="50%"
                  innerRadius={55} outerRadius={85}
                  paddingAngle={3} dataKey="value"
                >
                  {statusData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  iconType="circle" iconSize={10}
                  formatter={(value) => <span style={{ fontSize: '0.8rem', fontFamily: 'Josefin Sans', color: '#555' }}>{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Tasks by Priority */}
        <div style={cardStyle}>
          <h2 style={{ margin: '0 0 20px', fontSize: '1rem', fontWeight: '700', color: '#003333', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Icon name="chart" size={18} color="#ef4444" />
            Tasks by Priority
          </h2>
          {priorityData.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#aaa', padding: '40px 0' }}>No data yet</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={priorityData} cx="50%" cy="50%"
                  innerRadius={55} outerRadius={85}
                  paddingAngle={3} dataKey="value"
                >
                  {priorityData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend
                  iconType="circle" iconSize={10}
                  formatter={(value) => <span style={{ fontSize: '0.8rem', fontFamily: 'Josefin Sans', color: '#555' }}>{value}</span>}
                />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Row 3: Task Summary Table */}
      <div style={cardStyle}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '0 0 20px', color: '#003333', fontWeight: '700' }}>
          <Icon name="clipboard" size={20} color="#007979" />
          <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: '700' }}>Recent Tasks Summary</h2>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem', fontFamily: 'Josefin Sans, sans-serif' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #FFE0C7' }}>
                {['Task', 'Priority', 'Status', 'Due Date', 'Created'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '10px 12px', color: '#007979', fontWeight: '700', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tasks.slice(0, 8).map((task, i) => {
                const priorityColors = {
                  critical: { bg: '#ffe0e0', color: '#cc0000' },
                  high:     { bg: '#FFE0C7', color: '#cc3300' },
                  medium:   { bg: '#e0f7f7', color: '#007979' },
                  low:      { bg: '#f0f0f0', color: '#555' },
                };
                const statusColors = {
                  todo:        { bg: '#f0f0f0',  color: '#555' },
                  in_progress: { bg: '#FFF2E6',  color: '#f59e0b' },
                  review:      { bg: '#ede9fe',  color: '#8b5cf6' },
                  done:        { bg: '#d1fae5',  color: '#10b981' },
                  blocked:     { bg: '#fee2e2',  color: '#ef4444' },
                };
                const pc = priorityColors[task.priority] || priorityColors.medium;
                const sc = statusColors[task.status]     || statusColors.todo;
                return (
                  <tr key={task._id} style={{ borderBottom: '1px solid #FFF2E6', backgroundColor: i % 2 === 0 ? '#fff' : '#FFFAF5' }}>
                    <td style={{ padding: '12px', color: '#003333', fontWeight: '600', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {task.title}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ backgroundColor: pc.bg, color: pc.color, padding: '3px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: '700' }}>
                        {task.priority}
                      </span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span style={{ backgroundColor: sc.bg, color: sc.color, padding: '3px 10px', borderRadius: '20px', fontSize: '0.75rem', fontWeight: '700' }}>
                        {task.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td style={{ padding: '12px', color: task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'done' ? '#cc3300' : '#007979', fontSize: '0.82rem' }}>
                      {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
                    </td>
                    <td style={{ padding: '12px', color: '#aaa', fontSize: '0.82rem' }}>
                      {new Date(task.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {tasks.length === 0 && (
            <p style={{ textAlign: 'center', color: '#aaa', padding: '32px' }}>No tasks yet</p>
          )}
        </div>
      </div>
    </div>
  );
}
  