"use client";
import { useState, useEffect } from "react";
import Icon from '../components/Icon';

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all"); // all | unread | read

  useEffect(() => {
    fetchNotifications();
  }, []);

  async function fetchNotifications() {
    try {
      const res = await fetch("/api/notifications");
      if (!res.ok) throw new Error("Failed to load notifications");
      const data = await res.json();
      setNotifications(data.notifications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const markAllAsRead = async () => {
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAllAllAsRead: true }),
      });
      if (res.ok) {
        setNotifications(notifications.map(n => ({ ...n, isUnread: false })));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const markAsRead = async (id, isUnread) => {
    if (!isUnread) return;
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId: id }),
      });
      if (res.ok) {
        setNotifications(notifications.map(n => n._id === id ? { ...n, isUnread: false } : n));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const deleteNotification = async (e, id) => {
    e.stopPropagation();
    try {
      const res = await fetch("/api/notifications", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notificationId: id }),
      });
      if (res.ok) {
        setNotifications(notifications.filter(n => n._id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const unreadCount = notifications.filter(n => n.isUnread).length;

  const filtered = notifications.filter(n => {
    if (filter === "unread") return n.isUnread;
    if (filter === "read") return !n.isUnread;
    return true;
  });

  // Group by date
  const groupByDate = (notifs) => {
    const groups = {};
    notifs.forEach(n => {
      const date = new Date(n.createdAt);
      const today = new Date();
      const yesterday = new Date();
      yesterday.setDate(today.getDate() - 1);

      let label;
      if (date.toDateString() === today.toDateString()) label = "Today";
      else if (date.toDateString() === yesterday.toDateString()) label = "Yesterday";
      else label = date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

      if (!groups[label]) groups[label] = [];
      groups[label].push(n);
    });
    return groups;
  };

  const grouped = groupByDate(filtered);

  return (
    <div style={{ padding: '40px 48px', fontFamily: 'Josefin Sans, sans-serif', maxWidth: '860px' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: '700', color: '#003333' }}>
            Notifications
          </h1>
          <p style={{ margin: '6px 0 0', color: '#007979', fontSize: '1rem' }}>
            Stay updated with your team&apos;s activity
          </p>
        </div>

        {/* Unread badge + Mark all read */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          {unreadCount > 0 && (
            <>
              <span style={{
                backgroundColor: '#cc3300', color: '#fff', borderRadius: '20px',
                padding: '4px 12px', fontSize: '0.8rem', fontWeight: '700'
              }}>
                {unreadCount} unread
              </span>
              <button
                onClick={markAllAsRead}
                style={{
                  background: 'none', border: '1px solid #007979', color: '#007979',
                  borderRadius: '8px', padding: '8px 16px', fontWeight: '600',
                  cursor: 'pointer', fontSize: '0.85rem', fontFamily: 'Josefin Sans, sans-serif'
                }}
              >
                Mark all read
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div style={{
        display: 'flex', gap: '8px', marginBottom: '24px',
        borderBottom: '2px solid #FFE0C7', paddingBottom: '0'
      }}>
        {['all', 'unread', 'read'].map(tab => (
          <button
            key={tab}
            onClick={() => setFilter(tab)}
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              padding: '10px 20px', fontWeight: '600', fontSize: '0.9rem',
              fontFamily: 'Josefin Sans, sans-serif',
              color: filter === tab ? '#007979' : '#999',
              borderBottom: filter === tab ? '2px solid #007979' : '2px solid transparent',
              marginBottom: '-2px', textTransform: 'capitalize'
            }}
          >
            {tab === 'all' ? `All (${notifications.length})` :
             tab === 'unread' ? `Unread (${unreadCount})` :
             `Read (${notifications.length - unreadCount})`}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div style={{ textAlign: 'center', padding: '60px', color: '#007979', fontSize: '1rem' }}>
          Loading notifications...
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{
          backgroundColor: '#fff0ee', color: '#cc3300', padding: '16px',
          borderRadius: '12px', marginBottom: '16px', textAlign: 'center',
          border: '1px solid #FFE0C7', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
        }}>
          <Icon name="warning" size={18} color="#cc3300" />
          {error}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filtered.length === 0 && (
        <div style={{
          backgroundColor: '#fff', borderRadius: '16px', padding: '60px',
          textAlign: 'center', boxShadow: '0 2px 8px rgba(0,121,121,0.08)'
        }}>
          <div style={{ fontSize: '3rem', marginBottom: '12px' }}>
            <Icon name="notifications" size={42} color="#007979" />
          </div>
          <p style={{ color: '#003333', fontWeight: '600', fontSize: '1.1rem', margin: 0 }}>
            {filter === 'unread' ? 'No unread notifications!' : 'All caught up!'}
          </p>
          <p style={{ color: '#007979', fontSize: '0.85rem', marginTop: '6px' }}>
            {filter === 'unread' ? 'You have read all your notifications.' : 'No notifications at the moment.'}
          </p>
        </div>
      )}

      {/* Grouped Notifications */}
      {!loading && !error && Object.entries(grouped).map(([dateLabel, notifs]) => (
        <div key={dateLabel} style={{ marginBottom: '28px' }}>

          {/* Date Group Label */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
            <span style={{ fontSize: '0.78rem', fontWeight: '700', color: '#007979', letterSpacing: '0.06em' }}>
              {dateLabel.toUpperCase()}
            </span>
            <div style={{ flex: 1, height: '1px', backgroundColor: '#FFE0C7' }} />
          </div>

          {/* Notification Cards */}
          <div style={{
            backgroundColor: '#fff', borderRadius: '16px',
            boxShadow: '0 2px 8px rgba(0,121,121,0.08)', overflow: 'hidden'
          }}>
            {notifs.map((n, i) => (
              <div
                key={n._id}
                onClick={() => markAsRead(n._id, n.isUnread)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '16px',
                  padding: '16px 20px', cursor: n.isUnread ? 'pointer' : 'default',
                  backgroundColor: n.isUnread ? '#FFF9F2' : '#fff',
                  borderBottom: i < notifs.length - 1 ? '1px solid #FFF2E6' : 'none',
                  transition: 'background 0.15s'
                }}
              >
                {/* Unread dot */}
                <div style={{
                  width: '10px', height: '10px', borderRadius: '50%', flexShrink: 0,
                  backgroundColor: n.isUnread ? '#007979' : 'transparent',
                  border: n.isUnread ? 'none' : '2px solid #e2e8f0'
                }} />

                {/* Icon bubble */}
                <div style={{
                  width: '40px', height: '40px', borderRadius: '50%', flexShrink: 0,
                  backgroundColor: '#FFF2E6', display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  <Icon
                    name={
                      n.text?.toLowerCase().includes('assign') ? 'clipboard' :
                      n.text?.toLowerCase().includes('comment') ? 'chat' :
                      n.text?.toLowerCase().includes('complet') ? 'check' :
                      n.text?.toLowerCase().includes('due') ? 'clock' :
                      n.text?.toLowerCase().includes('team') ? 'team' : 'notifications'
                    }
                    size={20}
                    color="#007979"
                  />
                </div>

                {/* Text + time */}
                <div style={{ flex: 1 }}>
                  <p style={{
                    margin: 0, color: '#003333', fontSize: '0.9rem',
                    fontWeight: n.isUnread ? '600' : '400'
                  }}>
                    {n.text}
                  </p>
                  <span style={{ fontSize: '0.75rem', color: '#aaa', marginTop: '4px', display: 'block' }}>
                    {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                {/* Delete button */}
                <button
                  onClick={(e) => deleteNotification(e, n._id)}
                  title="Delete"
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    fontSize: '1rem', opacity: 0.4, flexShrink: 0,
                    padding: '4px 8px', borderRadius: '6px',
                    transition: 'opacity 0.15s'
                  }}
                  onMouseEnter={e => e.currentTarget.style.opacity = 1}
                  onMouseLeave={e => e.currentTarget.style.opacity = 0.4}
                >
                  🗑️
                </button>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}