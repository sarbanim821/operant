'use client';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useDroppable } from '@dnd-kit/core';
import Icon from '../components/Icon';
import { broadcastTaskRefresh, useTaskSync } from '@/app/lib/taskSync';

import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const COLUMNS = [
  { id: 'todo',        label: 'To Do',       color: '#6366f1' },
  { id: 'in_progress', label: 'In Progress',  color: '#f59e0b' },
  { id: 'review',      label: 'In Review',    color: '#8b5cf6' },
  { id: 'done',        label: 'Done',         color: '#10b981' },
  { id: 'blocked',     label: 'Blocked',      color: '#ef4444' },
];

// Row 1: To Do | In Progress | In Review | Done
// Row 2: Blocked (spanning full width or just first slot)
const ROW1 = COLUMNS.slice(0, 4);
const ROW2 = COLUMNS.slice(4);   // just Blocked

const priorityColor = (p) => ({
  critical: '#ef4444',
  high:     '#f97316',
  medium:   '#3b82f6',
  low:      '#22c55e',
}[p] || '#ccc');

function TaskCard({ task, isDragging, onStatusChange, canEdit }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: task._id });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.4 : 1 }}
      {...attributes}
      {...listeners}
    >
      <div style={{
        backgroundColor: '#fff',
        borderRadius: '10px',
        padding: '14px',
        marginBottom: '10px',
        boxShadow: '0 2px 8px rgba(0,51,51,0.08)',
        cursor: 'grab',
        borderLeft: `4px solid ${priorityColor(task.priority)}`,
        fontFamily: 'Josefin Sans, sans-serif',
      }}>
        <p style={{ fontWeight: '700', marginBottom: '4px', fontSize: '0.93rem', color: '#003333' }}>
          {task.title}
        </p>
        {task.description && (
          <p style={{ color: '#007979', fontSize: '0.78rem', marginBottom: '8px' }}>{task.description}</p>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{
            fontSize: '0.72rem', padding: '2px 10px', borderRadius: '10px', fontWeight: '700',
            backgroundColor: priorityColor(task.priority) + '22',
            color: priorityColor(task.priority),
          }}>
            {task.priority}
          </span>
          {canEdit ? (
            <select
              value={task.status || 'todo'}
              onChange={(event) => onStatusChange(task._id, event.target.value)}
              onClick={(event) => event.stopPropagation()}
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: '8px',
                padding: '4px 8px',
                fontSize: '0.72rem',
                color: '#003333',
                backgroundColor: '#fff',
                cursor: 'pointer',
              }}
            >
              {COLUMNS.map((column) => (
                <option key={column.id} value={column.id}>
                  {column.label}
                </option>
              ))}
            </select>
          ) : (
            <span style={{ fontSize: '0.72rem', color: '#007979', fontWeight: '600' }}>
              {COLUMNS.find((column) => column.id === (task.status || 'todo'))?.label || 'To Do'}
            </span>
          )}
        </div>
        {task.dueDate && (
          <div style={{ marginTop: '8px', fontSize: '0.73rem', color: '#aaa', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <Icon name="calendar" size={14} color="#aaa" />
            {new Date(task.dueDate).toLocaleDateString()}
          </div>
        )}
      </div>
    </div>
  );
}

function Column({ column, tasks, wide = false, onStatusChange, canEdit }) {
  const { setNodeRef } = useDroppable({ id: column.id }); 
  return (
    <div 
    ref={setNodeRef}
    style={{
      backgroundColor: '#f1f5f9',
      borderRadius: '14px',
      padding: '16px',
      flex: wide ? '0 0 calc(25% - 12px)' : '1 1 0',   // wide cols share row naturally
      minWidth: 0,
      fontFamily: 'Josefin Sans, sans-serif',
    }}>
      {/* Column Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '14px' }}>
        <div style={{ width: '11px', height: '11px', borderRadius: '50%', backgroundColor: column.color }} />
        <h3 style={{ fontWeight: '700', fontSize: '0.9rem', color: '#003333', margin: 0 }}>{column.label}</h3>
        <span style={{
          marginLeft: 'auto', fontSize: '0.78rem', fontWeight: '700',
          padding: '2px 8px', borderRadius: '10px',
          backgroundColor: column.color + '22', color: column.color,
        }}>
          {tasks.length}
        </span>
      </div>

      <SortableContext items={tasks.map(t => t._id)} strategy={verticalListSortingStrategy}>
        {tasks.map(task => <TaskCard key={task._id} task={task} onStatusChange={onStatusChange} canEdit={canEdit} />)}
      </SortableContext>

      {tasks.length === 0 && (
        <p style={{ color: '#ccc', textAlign: 'center', fontSize: '0.82rem', padding: '24px 0', fontFamily: 'Josefin Sans, sans-serif' }}>
          No tasks
        </p>
      )}
    </div>
  );
}

export default function KanbanPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [tasks, setTasks] = useState([]);
  const [activeTask, setActiveTask] = useState(null);
  const [updatingTaskId, setUpdatingTaskId] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login');
    if (status === 'authenticated') fetchTasks();
  }, [status]);

  const fetchTasks = async () => {
    const res = await fetch('/api/tasks');
    const data = await res.json();
    if (data.tasks) setTasks(data.tasks);
  };

  useTaskSync(fetchTasks);

  const handleDragStart = (event) => {
    setActiveTask(tasks.find(t => t._id === event.active.id));
  };


  const updateTaskStatus = async (taskId, newStatus) => {
    const previousTask = tasks.find((task) => task._id === taskId);
    if (!previousTask || previousTask.status === newStatus) return;

    setUpdatingTaskId(taskId);
    setTasks((current) => current.map((task) => (task._id === taskId ? { ...task, status: newStatus } : task)));

    try {
      const res = await fetch('/api/tasks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ taskId, status: newStatus }),
      });

      if (!res.ok) {
        setTasks((current) => current.map((task) => (task._id === taskId ? { ...task, status: previousTask.status } : task)));
        return;
      }

      broadcastTaskRefresh();
    } catch (error) {
      console.error(error);
      setTasks((current) => current.map((task) => (task._id === taskId ? { ...task, status: previousTask.status } : task)));
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    setActiveTask(null);
    if (!over) return;

    const taskId = active.id;
    let newStatus = over.id;
    if (!COLUMNS.find(c => c.id === newStatus)) {
      const overTask = tasks.find(t => t._id === over.id);
      if (!overTask) return;
      newStatus = overTask.status;
    }

    await updateTaskStatus(taskId, newStatus);
  };

  const getColumnTasks = (colId) =>
    tasks.filter(t =>
      colId === 'todo'
        ? t.status === 'todo' || t.status === 'To Do'
        : t.status === colId
    );

  if (status === 'loading') return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', fontFamily: 'Josefin Sans, sans-serif', color: '#007979' }}>
      Loading...
    </div>
  );

  return (
    <div style={{ fontFamily: 'Josefin Sans, sans-serif', padding: '40px 48px', minHeight: '100vh' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <Link href="/dashboard" style={{ color: '#007979', textDecoration: 'none', fontWeight: '700', fontSize: '0.9rem' }}>
            ← Dashboard
          </Link>
          <h1 style={{ fontSize: '1.8rem', fontWeight: '700', color: '#003333', margin: 0, fontFamily: 'Josefin Sans, sans-serif' }}>
            Kanban Board
          </h1>
        </div>
        <span style={{ color: '#007979', fontSize: '0.85rem' }}>Drag tasks between columns or change progress manually from each card</span>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        {/* Row 1: To Do | In Progress | In Review | Done */}
        <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
          {ROW1.map(col => (
            <Column key={col.id} column={col} tasks={getColumnTasks(col.id)} onStatusChange={updateTaskStatus} canEdit={session?.user?.role !== 'Viewer'} />
          ))}
        </div>

        {/* Row 2: Blocked — same width as a single col in row 1 */}
        <div style={{ display: 'flex', gap: '16px' }}>
          {ROW2.map(col => (
            <div key={col.id} style={{ flex: '0 0 calc(25% - 12px)', minWidth: 0 }}>
              <Column column={col} tasks={getColumnTasks(col.id)} onStatusChange={updateTaskStatus} canEdit={session?.user?.role !== 'Viewer'} />
            </div>
          ))}
        </div>

        <DragOverlay>
          {activeTask && <TaskCard task={activeTask} isDragging onStatusChange={updateTaskStatus} canEdit={session?.user?.role !== 'Viewer'} />}
        </DragOverlay>
      </DndContext>
    </div>
  );
}