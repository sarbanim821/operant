'use client';

import { useState, useEffect } from 'react';
import Icon from './Icon';

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  // ✅ FIX 1: Actually call fetchNotifications on mount
  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      const data = await res.json();
      if (data.notifications) setNotifications(data.notifications);
    } catch (err) {
      console.error("Failed fetching notifications:", err);
    }
  };

  const markAsRead = async (id) => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId: id })
      });
      if (res.ok) {
        setNotifications(notifications.map(n => n._id === id ? { ...n, isUnread: false } : n));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const markAllRead = async () => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllAllAsRead: true })
      });
      if (res.ok) {
        setNotifications(notifications.map(n => ({ ...n, isUnread: false })));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const deleteNotification = async (e, id) => {
    e.stopPropagation();
    try {
      const res = await fetch('/api/notifications', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationId: id })
      });
      if (res.ok) {
        setNotifications(notifications.filter(n => n._id !== id));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // ✅ FIX 2: Close dropdown when clicking outside
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e) => {
      if (!e.target.closest('#notification-bell-root')) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const unreadCount = notifications.filter(n => n.isUnread).length;

  return (
    // ✅ FIX 3: Added id so click-outside detection works
    <div id="notification-bell-root" style={{ position: 'relative', display: 'inline-block', fontFamily: 'Josefin Sans, sans-serif' }}>
      
      <button
        onClick={() => setIsOpen(!isOpen)}
        style={{ background: 'none', border: 'none', cursor: 'pointer', position: 'relative', padding: 0 }}
      >
        <Icon name="notifications" size={22} color="#003333" />
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute', top: '-2px', right: '-2px',
            backgroundColor: '#cc3300', color: '#fff', borderRadius: '50%',
            padding: '2px 6px', fontSize: '0.7rem', fontWeight: 'bold'
          }}>
            {unreadCount}
          </span>
        )}
      </button>

      {/* ✅ FIX 4: Dropdown uses fixed positioning so it escapes sidebar clipping */}
      {isOpen && (
        <div style={{
          position: 'fixed', top: '60px', left: '180px', width: '320px',
          backgroundColor: '#fff', border: '1px solid #FFE0C7', borderRadius: '12px',
          boxShadow: '0 4px 20px rgba(0,121,121,0.12)', zIndex: 9999, overflow: 'hidden'
        }}>
          
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', borderBottom: '1px solid #FFE0C7', backgroundColor: '#FFF2E6' }}>
            <span style={{ fontWeight: '700', color: '#007979', fontSize: '0.9rem' }}>Alerts Updates</span>
            {unreadCount > 0 && (
              <button onClick={markAllRead} style={{ background: 'none', border: 'none', color: '#26BDBE', fontSize: '0.75rem', fontWeight: '600', cursor: 'pointer' }}>
                Mark all read
              </button>
            )}
          </div>

          <div style={{ maxHeight: '260px', overflowY: 'auto' }}>
            {notifications.length === 0 ? (
              <p style={{ padding: '24px', color: '#26BDBE', fontSize: '0.85rem', textAlign: 'center', margin: 0 }}>All caught up! No alerts.</p>
            ) : (
              notifications.map(n => (
                <div
                  key={n._id}
                  onClick={() => n.isUnread && markAsRead(n._id)}
                  style={{
                    padding: '12px 16px', borderBottom: '1px solid #FFF2E6',
                    backgroundColor: n.isUnread ? '#FFF9F2' : '#fff',
                    cursor: n.isUnread ? 'pointer' : 'default',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px'
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <p style={{ margin: 0, color: '#003333', fontSize: '0.85rem', fontWeight: n.isUnread ? '600' : '400' }}>
                      {n.text}
                    </p>
                  </div>
                  <button
                    onClick={(e) => deleteNotification(e, n._id)}
                    style={{ background: 'none', border: 'none', color: '#cc3300', cursor: 'pointer', display: 'flex', alignItems: 'center', opacity: 0.8, padding: 0 }}
                    title="Remove alert"
                  >
                    <Icon name="trash" size={18} color="#cc3300" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}