'use client';
import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

const ROLES = ['Viewer', 'Member', 'Head', 'GenSec'];

const ROLE_STYLE = {
  GenSec:  { bg: '#003333', color: '#fff' },
  Head:    { bg: '#007979', color: '#fff' },
  Member:  { bg: '#FFE0C7', color: '#cc3300' },
  Viewer:  { bg: '#f0f0f0', color: '#555' },
};

function Avatar({ name, size = 42 }) {
  const initials = name ? name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) : '?';
  const palette = ['#007979', '#003333', '#cc3300', '#5c7a5c', '#7a5c3c'];
  const color = palette[(name?.charCodeAt(0) || 0) % palette.length];
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', backgroundColor: color,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#fff', fontSize: size * 0.36, fontWeight: '700',
      fontFamily: 'Josefin Sans, sans-serif', flexShrink: 0,
    }}>
      {initials}
    </div>
  );
}

export default function UsersPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [confirmModal, setConfirmModal] = useState(null); // { type: 'role'|'deactivate', user, newRole? }
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  const isGenSec = session?.user?.role === 'GenSec';

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login');
  }, [status]);

  useEffect(() => {
    if (status === 'authenticated') fetchUsers();
  }, [status]);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      const data = await res.json();
      if (data.users) setUsers(data.users);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleRoleChange = async () => {
    if (!confirmModal) return;
    setSaving(true);
    try {
      const res = await fetch('/api/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: confirmModal.user._id, action: 'role', newRole: confirmModal.newRole }),
      });
      const data = await res.json();
      if (res.ok) {
        setUsers(users.map(u => u._id === confirmModal.user._id ? { ...u, role: confirmModal.newRole } : u));
        showToast(`✅ ${confirmModal.user.name}'s role updated to ${confirmModal.newRole}`);
      } else {
        showToast(`⚠️ ${data.error}`);
      }
    } catch { showToast('⚠️ Something went wrong'); }
    finally { setSaving(false); setConfirmModal(null); }
  };

  const handleDeactivate = async () => {
    if (!confirmModal) return;
    setSaving(true);
    try {
      const res = await fetch('/api/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: confirmModal.user._id, action: 'deactivate' }),
      });
      const data = await res.json();
      if (res.ok) {
        setUsers(users.filter(u => u._id !== confirmModal.user._id));
        showToast(`✅ ${confirmModal.user.name}'s account deactivated`);
      } else {
        showToast(`⚠️ ${data.error}`);
      }
    } catch { showToast('⚠️ Something went wrong'); }
    finally { setSaving(false); setConfirmModal(null); }
  };

  const filtered = users.filter(u => {
    const matchSearch = u.name.toLowerCase().includes(search.toLowerCase()) ||
                        u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole = roleFilter === 'all' || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  if (loading) return (
    <div style={{ padding: '80px', textAlign: 'center', fontFamily: 'Josefin Sans, sans-serif', color: '#007979' }}>
      Loading directory...
    </div>
  );

  return (
    <div style={{ padding: '40px 48px', fontFamily: 'Josefin Sans, sans-serif' }}>

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', bottom: '28px', left: '50%', transform: 'translateX(-50%)',
          backgroundColor: '#003333', color: '#fff', padding: '12px 28px',
          borderRadius: '12px', fontWeight: '600', fontSize: '0.9rem',
          zIndex: 9999, boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
          fontFamily: 'Josefin Sans, sans-serif',
        }}>
          {toast}
        </div>
      )}

      {/* Confirm Modal */}
      {confirmModal && (
        <div onClick={() => setConfirmModal(null)} style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)',
          zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <div onClick={e => e.stopPropagation()} style={{
            backgroundColor: '#fff', borderRadius: '16px', padding: '32px',
            width: '420px', maxWidth: '90vw', boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
            fontFamily: 'Josefin Sans, sans-serif',
          }}>
            {confirmModal.type === 'role' ? (
              <>
                <h2 style={{ margin: '0 0 12px', color: '#003333', fontSize: '1.1rem', fontWeight: '700' }}>
                  Change Role
                </h2>
                <p style={{ color: '#555', fontSize: '0.9rem', marginBottom: '24px' }}>
                  Change <strong>{confirmModal.user.name}</strong>'s role from{' '}
                  <strong>{confirmModal.user.role}</strong> to{' '}
                  <strong>{confirmModal.newRole}</strong>?
                  <br /><br />
                  They will receive an in-app notification about this change.
                </p>
              </>
            ) : (
              <>
                <h2 style={{ margin: '0 0 12px', color: '#cc3300', fontSize: '1.1rem', fontWeight: '700' }}>
                  Deactivate Account
                </h2>
                <p style={{ color: '#555', fontSize: '0.9rem', marginBottom: '24px' }}>
                  Are you sure you want to deactivate <strong>{confirmModal.user.name}</strong>'s account?
                  <br /><br />
                  Their history will be preserved but they won't be able to log in.
                </p>
              </>
            )}
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button onClick={() => setConfirmModal(null)} style={{
                padding: '9px 20px', borderRadius: '8px', border: '1px solid #e2e8f0',
                background: '#fff', cursor: 'pointer', fontWeight: '600', color: '#555',
                fontFamily: 'Josefin Sans, sans-serif',
              }}>
                Cancel
              </button>
              <button
                onClick={confirmModal.type === 'role' ? handleRoleChange : handleDeactivate}
                disabled={saving}
                style={{
                  padding: '9px 22px', borderRadius: '8px', border: 'none',
                  backgroundColor: confirmModal.type === 'deactivate' ? '#cc3300' : '#003333',
                  color: '#fff', cursor: 'pointer', fontWeight: '700',
                  fontFamily: 'Josefin Sans, sans-serif', opacity: saving ? 0.7 : 1,
                }}>
                {saving ? 'Saving...' : confirmModal.type === 'role' ? 'Confirm Change' : 'Deactivate'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <h1 style={{ fontSize: '2rem', fontWeight: '700', color: '#003333', margin: '0 0 6px' }}>
        User Directory
      </h1>
      <p style={{ color: '#007979', margin: '0 0 32px', fontSize: '1rem' }}>
        {users.length} members in your organisation
        {isGenSec && <span style={{ marginLeft: '8px', fontSize: '0.8rem', backgroundColor: '#003333', color: '#fff', padding: '2px 10px', borderRadius: '20px' }}>GenSec</span>}
      </p>

      {/* Search + Filter */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '28px', flexWrap: 'wrap' }}>
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="🔍  Search by name or email..."
          style={{
            flex: 1, minWidth: '220px', padding: '10px 16px', borderRadius: '10px',
            border: '1px solid #FFE0C7', fontSize: '0.9rem',
            fontFamily: 'Josefin Sans, sans-serif', outline: 'none', color: '#003333',
          }}
        />
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {['all', ...ROLES].map(r => (
            <button key={r} onClick={() => setRoleFilter(r)} style={{
              padding: '9px 16px', borderRadius: '10px', border: 'none', cursor: 'pointer',
              fontWeight: '600', fontSize: '0.8rem', fontFamily: 'Josefin Sans, sans-serif',
              backgroundColor: roleFilter === r ? '#003333' : '#f1f5f9',
              color: roleFilter === r ? '#fff' : '#555',
              transition: 'all 0.15s',
            }}>
              {r === 'all' ? 'All Roles' : r}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Row */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '28px', flexWrap: 'wrap' }}>
        {ROLES.map(role => {
          const count = users.filter(u => u.role === role).length;
          const rs = ROLE_STYLE[role];
          return (
            <div key={role} style={{
              backgroundColor: '#fff', borderRadius: '12px', padding: '14px 20px',
              boxShadow: '0 2px 8px rgba(0,121,121,0.08)', display: 'flex',
              alignItems: 'center', gap: '10px', flex: '1', minWidth: '120px',
            }}>
              <span style={{
                width: '10px', height: '10px', borderRadius: '50%',
                backgroundColor: rs.bg === '#f0f0f0' ? '#aaa' : rs.bg, flexShrink: 0,
              }} />
              <div>
                <p style={{ margin: 0, fontSize: '0.7rem', fontWeight: '700', color: '#007979', letterSpacing: '0.05em' }}>{role.toUpperCase()}</p>
                <p style={{ margin: 0, fontSize: '1.4rem', fontWeight: '700', color: '#003333' }}>{count}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* User Table */}
      <div style={{ backgroundColor: '#fff', borderRadius: '16px', boxShadow: '0 2px 8px rgba(0,121,121,0.08)', overflow: 'hidden' }}>
        {/* Table Header */}
        <div style={{
          display: 'grid', gridTemplateColumns: isGenSec ? '2fr 2fr 1fr 1fr' : '2fr 2fr 1fr 1fr',
          padding: '14px 24px', borderBottom: '2px solid #FFE0C7',
          backgroundColor: '#FFF9F2',
        }}>
          {['Member', 'Email', 'Role', isGenSec ? 'Actions' : ''].map((h, i) => (
            <span key={i} style={{ fontSize: '0.72rem', fontWeight: '700', color: '#007979', letterSpacing: '0.06em' }}>
              {h.toUpperCase()}
            </span>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div style={{ padding: '48px', textAlign: 'center', color: '#aaa', fontFamily: 'Josefin Sans, sans-serif' }}>
            No users found
          </div>
        ) : (
          filtered.map((user, i) => {
            const rs = ROLE_STYLE[user.role] || ROLE_STYLE.Viewer;
            const isSelf = user._id === session?.user?.id;

            return (
              <div key={user._id} style={{
                display: 'grid', gridTemplateColumns: isGenSec ? '2fr 2fr 1fr 1fr' : '2fr 2fr 1fr 1fr',
                padding: '16px 24px', alignItems: 'center',
                borderBottom: i < filtered.length - 1 ? '1px solid #FFF2E6' : 'none',
                backgroundColor: isSelf ? '#f0fafa' : '#fff',
                transition: 'background 0.1s',
              }}
                onMouseEnter={e => !isSelf && (e.currentTarget.style.backgroundColor = '#FFF9F2')}
                onMouseLeave={e => !isSelf && (e.currentTarget.style.backgroundColor = '#fff')}
              >
                {/* Name + Avatar */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div>
                    <Avatar name={user.name} size={40} />
                  </div>
                  <div>
                    <p style={{ margin: 0, fontWeight: '700', color: '#003333', fontSize: '0.9rem' }}>
                      {user.name} {isSelf && <span style={{ fontSize: '0.7rem', color: '#007979' }}>(you)</span>}
                    </p>
                    {user.department && (
                      <p style={{ margin: 0, fontSize: '0.75rem', color: '#aaa' }}>{user.department}</p>
                    )}
                  </div>
                </div>

                {/* Email */}
                <span style={{ fontSize: '0.83rem', color: '#555' }}>{user.email}</span>

                {/* Role */}
                {isGenSec && !isSelf ? (
                  <select
                    value={user.role}
                    onChange={e => setConfirmModal({ type: 'role', user, newRole: e.target.value })}
                    style={{
                      fontSize: '0.78rem', fontWeight: '700', padding: '4px 8px',
                      borderRadius: '20px', border: 'none', cursor: 'pointer',
                      backgroundColor: rs.bg, color: rs.color,
                      fontFamily: 'Josefin Sans, sans-serif', outline: 'none',
                    }}
                  >
                    {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                ) : (
                  <span style={{
                    display: 'inline-block', fontSize: '0.75rem', fontWeight: '700',
                    padding: '3px 12px', borderRadius: '20px',
                    backgroundColor: rs.bg, color: rs.color,
                  }}>
                    {user.role}
                  </span>
                )}

                {/* Actions (GenSec only) */}
                {isGenSec ? (
                  <div>
                    {!isSelf && (
                      <button
                        onClick={() => setConfirmModal({ type: 'deactivate', user })}
                        title="Deactivate account"
                        style={{
                          background: 'none', border: '1px solid #FFE0C7', borderRadius: '8px',
                          padding: '5px 10px', cursor: 'pointer', fontSize: '0.78rem',
                          color: '#cc3300', fontFamily: 'Josefin Sans, sans-serif', fontWeight: '600',
                        }}
                      >
                        Deactivate
                      </button>
                    )}
                  </div>
                ) : <div />}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}