'use client';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Icon from '../components/Icon';

const ROLE_STYLE = {
  GenSec: { bg: '#003333', color: '#fff' },
  Head:   { bg: '#007979', color: '#fff' },
  Member: { bg: '#FFE0C7', color: '#cc3300' },
  Viewer: { bg: '#f0f0f0', color: '#555' },
};

function Avatar({ name, size = 36 }) {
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

// ── Create Team Modal ──────────────────────────────────────────
function CreateTeamModal({ onClose, onCreate }) {
  const [form, setForm] = useState({ name: '', description: '', color: '#007979', icon: 'team' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const ICON_OPTIONS = ['team', 'rocket', 'lightbulb', 'target', 'wrench', 'chart', 'palette', 'bolt', 'star', 'fire'];

  const handleSubmit = async () => {
    if (!form.name.trim()) { setError('Team name is required'); return; }
    setSaving(true);
    try {
      const res = await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (res.ok) { onCreate(data.team); onClose(); }
      else setError(data.error || 'Failed to create team');
    } catch { setError('Something went wrong'); }
    finally { setSaving(false); }
  };

  const inputStyle = {
    width: '100%', padding: '10px 12px', borderRadius: '8px',
    border: '1px solid #e2e8f0', fontSize: '0.9rem',
    fontFamily: 'Josefin Sans, sans-serif', boxSizing: 'border-box', marginTop: '6px',
    color: '#003333', outline: 'none',
  };
  const labelStyle = { fontSize: '0.8rem', fontWeight: '600', color: '#555', display: 'block' };

  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)',
      zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        backgroundColor: '#fff', borderRadius: '16px', padding: '32px',
        width: '480px', maxWidth: '95vw', boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
        fontFamily: 'Josefin Sans, sans-serif',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2 style={{ margin: 0, fontSize: '1.3rem', fontWeight: '700', color: '#003333' }}>Create New Team</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.4rem', cursor: 'pointer', color: '#999' }}>×</button>
        </div>

        {error && <p style={{ color: '#cc3300', fontSize: '0.85rem', marginBottom: '12px', backgroundColor: '#fff0ee', padding: '8px 12px', borderRadius: '8px' }}>{error}</p>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Emoji Picker */}
          <div>
            <label style={labelStyle}>Team Icon</label>
            <div style={{ display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap' }}>
            {ICON_OPTIONS.map(iconName => (
              <button key={iconName} onClick={() => setForm({ ...form, icon: iconName })} style={{
                width: '44px', height: '44px', borderRadius: '12px', border: form.icon === iconName ? '2px solid #007979' : '1px solid #e2e8f0',
                background: form.icon === iconName ? '#e0f7f7' : '#fff', cursor: 'pointer', display: 'grid', placeItems: 'center',
              }}>
                <Icon name={iconName} size={22} color={form.icon === iconName ? '#007979' : '#666'} />
              </button>
            ))}
            </div>
          </div>

          {/* Name */}
          <div>
            <label style={labelStyle}>Team Name *</label>
            <input style={inputStyle} placeholder="e.g. Design Team" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>

          {/* Description */}
          <div>
            <label style={labelStyle}>Description</label>
            <textarea style={{ ...inputStyle, height: '72px', resize: 'vertical' }} placeholder="What does this team do?" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>

          {/* Color */}
          <div>
            <label style={labelStyle}>Team Color</label>
            <div style={{ display: 'flex', gap: '10px', marginTop: '8px', alignItems: 'center' }}>
              {['#007979', '#003333', '#6366f1', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6', '#f97316'].map(c => (
                <button key={c} onClick={() => setForm({ ...form, color: c })} style={{
                  width: '28px', height: '28px', borderRadius: '50%', backgroundColor: c,
                  border: form.color === c ? '3px solid #003333' : '2px solid transparent',
                  cursor: 'pointer', outline: 'none',
                }} />
              ))}
              <input type="color" value={form.color} onChange={e => setForm({ ...form, color: e.target.value })}
                style={{ width: '32px', height: '32px', borderRadius: '50%', border: '1px solid #e2e8f0', cursor: 'pointer', padding: 0 }} />
            </div>
          </div>
        </div>

        {/* Preview */}
        <div style={{ marginTop: '20px', padding: '14px 18px', borderRadius: '12px', backgroundColor: form.color + '15', border: `1px solid ${form.color}40`, display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '12px', backgroundColor: form.color, display: 'grid', placeItems: 'center' }}>
            <Icon name={form.icon} size={22} color="#fff" />
          </div>
          <div>
            <p style={{ margin: 0, fontWeight: '700', color: '#003333', fontSize: '0.95rem' }}>{form.name || 'Team Name'}</p>
            <p style={{ margin: 0, fontSize: '0.78rem', color: '#777' }}>{form.description || 'No description'}</p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', marginTop: '24px', justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '10px 20px', borderRadius: '8px', border: '1px solid #e2e8f0', background: '#fff', cursor: 'pointer', fontWeight: '600', color: '#555', fontFamily: 'Josefin Sans, sans-serif' }}>Cancel</button>
          <button onClick={handleSubmit} disabled={saving} style={{ padding: '10px 24px', borderRadius: '8px', border: 'none', backgroundColor: '#003333', color: '#fff', cursor: 'pointer', fontWeight: '600', opacity: saving ? 0.7 : 1, fontFamily: 'Josefin Sans, sans-serif' }}>
            {saving ? 'Creating...' : 'Create Team'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Team Detail Modal ──────────────────────────────────────────
function TeamDetailModal({ team, users, session, onClose, onUpdate, onDelete }) {
  const [addingMember, setAddingMember] = useState(false);
  const [creatingMember, setCreatingMember] = useState(false);
  const [selectedUser, setSelectedUser] = useState('');
  const [newMember, setNewMember] = useState({ name: '', email: '', password: '', role: 'Member' });
  const [saving, setSaving] = useState(false);
  const [showAnnouncements, setShowAnnouncements] = useState(false);
  const canManageTeam = session?.user?.role === 'GenSec';

  const addMember = async () => {
    if (!selectedUser) return;
    setSaving(true);
    try {
      const res = await fetch('/api/teams', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamId: team._id, userId: selectedUser }),
      });
      const data = await res.json();
      if (data.team) { onUpdate(data.team); setSelectedUser(''); setAddingMember(false); }
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  const createMember = async () => {
    if (!newMember.name.trim() || !newMember.email.trim() || !newMember.password) return;
    setSaving(true);
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMember),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        const teamRes = await fetch('/api/teams', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ teamId: team._id, userId: data.user._id }),
        });
        const teamData = await teamRes.json();
        if (teamData.team) {
          onUpdate(teamData.team);
          setNewMember({ name: '', email: '', password: '', role: 'Member' });
          setCreatingMember(false);
        }
      }
    } catch (err) { console.error(err); }
    finally { setSaving(false); }
  };

  const removeMember = async (userId) => {
    try {
      const res = await fetch('/api/teams', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamId: team._id, userId, action: 'remove' }),
      });
      const data = await res.json();
      if (data.team) onUpdate(data.team);
    } catch (err) { console.error(err); }
  };

  const nonMembers = users.filter(u => !team.members?.find(m => m._id === u._id));
  const [announcements, setAnnouncements] = useState([]);
  const [loadingAnnouncements, setLoadingAnnouncements] = useState(false);
  const [newAnnouncement, setNewAnnouncement] = useState({ title: '', body: '' });

  const fetchAnnouncements = async () => {
    setLoadingAnnouncements(true);
    try {
      const res = await fetch(`/api/announcements?teamId=${team._id}`);
      const data = await res.json();
      if (data.announcements) setAnnouncements(data.announcements);
    } catch (err) { console.error(err); }
    finally { setLoadingAnnouncements(false); }
  };

  const createAnnouncement = async () => {
    if (!newAnnouncement.title.trim()) return;
    try {
      const res = await fetch('/api/announcements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newAnnouncement.title, body: newAnnouncement.body, team: team._id }),
      });
      const data = await res.json();
      if (res.ok && data.announcement) {
        setAnnouncements(prev => [data.announcement, ...prev]);
        setNewAnnouncement({ title: '', body: '' });
      }
    } catch (err) { console.error(err); }
  };

  const deleteAnnouncement = async (announcementId) => {
    if (!confirm('Delete this announcement?')) return;
    try {
      const res = await fetch('/api/announcements', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ announcementId }),
      });
      const data = await res.json();
      if (res.ok) setAnnouncements(a => a.filter(x => x._id !== announcementId));
    } catch (err) { console.error(err); }
  };

  // load announcements when modal mounts
  useEffect(() => { fetchAnnouncements(); }, []);

  return (
    <div onClick={onClose} style={{
      position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)',
      zIndex: 3000, display: 'flex', alignItems: 'center', justifyContent: 'center'
    }}>
      <div onClick={e => e.stopPropagation()} style={{
        backgroundColor: '#fff', borderRadius: '16px', width: '540px',
        maxWidth: '95vw', maxHeight: '85vh', display: 'flex', flexDirection: 'column',
        boxShadow: '0 20px 60px rgba(0,0,0,0.2)', overflow: 'hidden',
        fontFamily: 'Josefin Sans, sans-serif',
      }}>
        {/* Header with team color */}
        <div style={{ backgroundColor: team.color || '#007979', padding: '24px 28px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div style={{ width: '52px', height: '52px', borderRadius: '16px', backgroundColor: 'rgba(255,255,255,0.2)', display: 'grid', placeItems: 'center' }}>
                <Icon name={team.icon || 'team'} size={26} color="#fff" />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.4rem', fontWeight: '700', color: '#fff' }}>{team.name}</h2>
                <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: 'rgba(255,255,255,0.8)' }}>
                  {team.description || 'No description'} · {team.members?.length || 0} members
                </p>
              </div>
            </div>
            <button onClick={onClose} style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer', color: '#fff', fontSize: '1.2rem' }}>×</button>
          </div>
        </div>

        {/* Members List */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px', backgroundColor: '#f8fafc' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', gap: '12px', flexWrap: 'wrap' }}>
            <h3 style={{ margin: 0, fontSize: '0.9rem', fontWeight: '700', color: '#003333', letterSpacing: '0.04em' }}>
              <Icon name="users" size={18} color="#003333" /> MEMBERS ({team.members?.length || 0})
            </h3>
            {canManageTeam && (
              <div style={{ display: 'flex', gap: '10px' }}>
                <button onClick={() => { setAddingMember(!addingMember); setCreatingMember(false); }} style={{
                  background: 'none', border: '1px solid #FFE0C7', borderRadius: '8px',
                  padding: '6px 14px', cursor: 'pointer', fontSize: '0.82rem',
                  color: '#007979', fontWeight: '600', fontFamily: 'Josefin Sans, sans-serif',
                }}>
                  {addingMember ? 'Cancel' : '+ Add Member'}
                </button>
                <button onClick={() => { setCreatingMember(!creatingMember); setAddingMember(false); }} style={{
                  background: 'none', border: '1px solid #007979', borderRadius: '8px',
                  padding: '6px 14px', cursor: 'pointer', fontSize: '0.82rem',
                  color: '#007979', fontWeight: '600', fontFamily: 'Josefin Sans, sans-serif',
                }}>
                  {creatingMember ? 'Cancel' : '+ Create Member'}
                </button>
              </div>
            )}
          </div>

          {/* Add Member UI */}
          {addingMember && (
            <div style={{ backgroundColor: '#FFF9F2', borderRadius: '12px', padding: '14px', marginBottom: '14px', border: '1px solid #FFE0C7', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <select value={selectedUser} onChange={e => setSelectedUser(e.target.value)} style={{
                flex: 1, padding: '8px 12px', borderRadius: '8px', border: '1px solid #FFE0C7',
                fontSize: '0.88rem', fontFamily: 'Josefin Sans, sans-serif', color: '#003333',
              }}>
                <option value="">Select a member to add...</option>
                {nonMembers.map(u => <option key={u._id} value={u._id}>{u.name} ({u.role})</option>)}
              </select>
              <button onClick={addMember} disabled={!selectedUser || saving} style={{
                padding: '8px 16px', borderRadius: '8px', border: 'none',
                backgroundColor: '#003333', color: '#fff', cursor: 'pointer',
                fontWeight: '600', fontFamily: 'Josefin Sans, sans-serif',
                opacity: !selectedUser || saving ? 0.5 : 1,
              }}>
                {saving ? '...' : 'Add'}
              </button>
            </div>
          )}

          {creatingMember && (
            <div style={{ backgroundColor: '#EFFCF6', borderRadius: '12px', padding: '16px', marginBottom: '14px', border: '1px solid #10B981' }}>
              <div style={{ display: 'grid', gap: '10px', marginBottom: '12px' }}>
                <input
                  value={newMember.name}
                  onChange={e => setNewMember({ ...newMember, name: e.target.value })}
                  placeholder="Full name"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #D1FAE5', backgroundColor: '#fff', fontFamily: 'Josefin Sans, sans-serif' }}
                />
                <input
                  value={newMember.email}
                  onChange={e => setNewMember({ ...newMember, email: e.target.value })}
                  placeholder="Email address"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #D1FAE5', backgroundColor: '#fff', fontFamily: 'Josefin Sans, sans-serif' }}
                />
                <input
                  type="password"
                  value={newMember.password}
                  onChange={e => setNewMember({ ...newMember, password: e.target.value })}
                  placeholder="Temporary password"
                  style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #D1FAE5', backgroundColor: '#fff', fontFamily: 'Josefin Sans, sans-serif' }}
                />
              </div>
              <button onClick={createMember} disabled={!newMember.name || !newMember.email || !newMember.password || saving} style={{
                width: '100%', padding: '10px 14px', borderRadius: '10px', border: 'none',
                backgroundColor: '#007979', color: '#fff', fontWeight: '700', cursor: 'pointer',
                fontFamily: 'Josefin Sans, sans-serif', opacity: saving ? 0.65 : 1,
              }}>
                {saving ? 'Creating...' : 'Create and Add Member'}
              </button>
            </div>
          )}

          {/* Members */}
          {team.members?.length === 0 ? (
            <p style={{ textAlign: 'center', color: '#aaa', padding: '32px 0', fontSize: '0.88rem' }}>No members yet</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {team.members?.map(member => {
                const rs = ROLE_STYLE[member.role] || ROLE_STYLE.Member;
                const isTeamHead = team.head?._id === member._id || team.head === member._id;
                return (
                  <div key={member._id} style={{
                    display: 'flex', alignItems: 'center', gap: '12px',
                    padding: '10px 14px', borderRadius: '10px',
                    backgroundColor: '#FFF9F2', border: '1px solid #FFE0C7',
                  }}>
                    <Avatar name={member.name} size={36} />
                    <div style={{ flex: 1 }}>
                      <p style={{ margin: 0, fontWeight: '600', color: '#003333', fontSize: '0.9rem' }}>
                        {member.name}
                        {isTeamHead && <span style={{ marginLeft: '6px', fontSize: '0.7rem', backgroundColor: '#007979', color: '#fff', padding: '1px 7px', borderRadius: '10px' }}>Head</span>}
                        {member._id === session?.user?.id && <span style={{ marginLeft: '6px', fontSize: '0.7rem', color: '#007979' }}>(you)</span>}
                      </p>
                      <p style={{ margin: 0, fontSize: '0.75rem', color: '#aaa' }}>{member.email}</p>
                    </div>
                    <span style={{ fontSize: '0.72rem', fontWeight: '700', padding: '3px 10px', borderRadius: '20px', backgroundColor: rs.bg, color: rs.color }}>
                      {member.role}
                    </span>
                    {canManageTeam && member._id !== session?.user?.id && (
                      <button onClick={() => removeMember(member._id)} style={{
                        background: 'none', border: 'none', cursor: 'pointer',
                        color: '#cc3300', fontSize: '0.8rem', opacity: 0.6,
                        fontFamily: 'Josefin Sans, sans-serif',
                      }} title="Remove from team">
                        <Icon name="close" size={14} color="#003333" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Announcements */}
        <div style={{ padding: '18px 28px', borderTop: '1px solid #FFF6F0', backgroundColor: '#FFFDF9' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <h4 style={{ margin: 0, fontSize: '0.95rem', color: '#003333' }}>Announcements</h4>
            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              {canManageTeam && (
                <button onClick={() => { fetchAnnouncements(); }} style={{ background: 'none', border: 'none', color: '#007979', cursor: 'pointer', fontWeight: '600' }}>Refresh</button>
              )}
              <button onClick={() => setShowAnnouncements((current) => !current)} style={{ background: 'none', border: 'none', color: '#007979', cursor: 'pointer', fontWeight: '700' }}>
                {showAnnouncements ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          {showAnnouncements && (
            <>
              {loadingAnnouncements ? (
                <p style={{ color: '#aaa' }}>Loading announcements...</p>
              ) : announcements.length === 0 ? (
                <p style={{ color: '#777', margin: 0 }}>No announcements yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '12px' }}>
                  {announcements.map(a => (
                    <div key={a._id} style={{ backgroundColor: '#fff', borderRadius: '8px', padding: '10px', border: '1px solid #F0FDF4' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <strong style={{ color: '#003333' }}>{a.title}</strong>
                        <span style={{ fontSize: '0.78rem', color: '#999' }}>{new Date(a.createdAt).toLocaleDateString()}</span>
                      </div>
                      <p style={{ margin: '6px 0 0', color: '#555' }}>{a.body}</p>
                      {canManageTeam && (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
                          <button onClick={() => deleteAnnouncement(a._id)} style={{ background: 'none', border: 'none', color: '#cc3300', cursor: 'pointer' }}>Delete</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {canManageTeam && (
                <div style={{ marginTop: '8px' }}>
                  <input value={newAnnouncement.title} onChange={e => setNewAnnouncement({ ...newAnnouncement, title: e.target.value })} placeholder="Announcement title" style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #E6FFFA', marginBottom: '8px' }} />
                  <textarea value={newAnnouncement.body} onChange={e => setNewAnnouncement({ ...newAnnouncement, body: e.target.value })} placeholder="Message" rows={3} style={{ width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #E6FFFA' }} />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '8px' }}>
                    <button onClick={createAnnouncement} disabled={!newAnnouncement.title.trim()} style={{ padding: '8px 14px', borderRadius: '8px', backgroundColor: '#007979', color: '#fff', border: 'none' }}>Post Announcement</button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer — Delete team (GenSec only) */}
        {canManageTeam && (
          <div style={{ padding: '16px 28px', borderTop: '1px solid #FFE0C7', display: 'flex', justifyContent: 'flex-end' }}>
            <button onClick={() => { onDelete(team._id); onClose(); }} style={{
              background: 'none', border: '1px solid #FFE0C7', borderRadius: '8px',
              padding: '8px 16px', cursor: 'pointer', color: '#cc3300',
              fontSize: '0.85rem', fontWeight: '600', fontFamily: 'Josefin Sans, sans-serif',
            }}>
              <Icon name="trash" size={18} color="#cc3300" /> Delete Team
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Teams Page ────────────────────────────────────────────
export default function TeamsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [teams, setTeams] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const isGenSec = session?.user?.role === 'GenSec';

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login');
  }, [status]);

  useEffect(() => {
    if (status === 'authenticated') {
      fetchTeams();
      if (isGenSec) fetchUsers();
    }
  }, [status, isGenSec]);

  const fetchTeams = async () => {
    try {
      const res = await fetch('/api/teams');
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Unable to load teams');
        return;
      }
      if (data.teams) setTeams(data.teams);
    } catch (err) {
      console.error(err);
      setError('Unable to load teams');
    } finally { setLoading(false); }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      const data = await res.json();
      if (data.users) setUsers(data.users);
    } catch (err) { console.error(err); }
  };

  const deleteTeam = async (teamId) => {
    try {
      const res = await fetch('/api/teams', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamId }),
      });
      const data = await res.json();
      if (res.ok) {
        setTeams(prev => prev.filter(t => t._id !== teamId));
        showToast('✅ Team deleted');
      } else {
        setError(data.error || 'Unable to delete team');
      }
    } catch (err) {
      console.error(err);
      setError('Unable to delete team');
    }
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh', fontFamily: 'Josefin Sans, sans-serif', color: '#007979' }}>
      Loading teams...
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
        }}>{toast}</div>
      )}

      {/* Modals */}
      {showCreateModal && (
        <CreateTeamModal
          onClose={() => setShowCreateModal(false)}
          onCreate={(team) => { setTeams(prev => [team, ...prev]); showToast('✅ Team created!'); }}
        />
      )}
      {selectedTeam && (
        <TeamDetailModal
          team={selectedTeam}
          users={users}
          session={session}
          onClose={() => setSelectedTeam(null)}
          onUpdate={(updated) => {
            setTeams(prev => prev.map(t => t._id === updated._id ? updated : t));
            setSelectedTeam(updated);
          }}
          onDelete={deleteTeam}
        />
      )}

      {error && (
        <div style={{ marginBottom: '16px', padding: '12px 16px', backgroundColor: '#ffe8e0', color: '#cc3300', borderRadius: '12px' }}>{error}</div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: '700', color: '#003333' }}>Teams</h1>
          <p style={{ margin: '6px 0 0', color: '#007979', fontSize: '1rem' }}>
            {teams.length} team{teams.length !== 1 ? 's' : ''} in your organisation
          </p>
        </div>
        {isGenSec && (
          <button onClick={() => setShowCreateModal(true)} style={{
            backgroundColor: '#003333', color: '#fff', border: 'none',
            borderRadius: '8px', padding: '10px 20px', fontWeight: '600',
            cursor: 'pointer', fontSize: '0.9rem', fontFamily: 'Josefin Sans, sans-serif',
          }}>
            + New Team
          </button>
        )}
      </div>

      {/* Stats Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '32px' }}>
        {[
          { label: 'Total Teams',   value: teams.length,                                      icon: 'team' },
          { label: 'Total Members', value: new Set(teams.flatMap(t => t.members?.map(m => m._id || m))).size, icon: 'users' },
          { label: 'Your Teams',    value: teams.filter(t => t.members?.find(m => (m._id || m) === session?.user?.id)).length, icon: 'star' },
        ].map(s => (
          <div key={s.label} style={{
            backgroundColor: '#fff', borderRadius: '16px', padding: '20px 24px',
            boxShadow: '0 2px 8px rgba(0,121,121,0.08)', display: 'flex', alignItems: 'center', gap: '16px',
          }}>
            <div style={{ width: '42px', height: '42px', borderRadius: '14px', backgroundColor: '#F0F9F9', display: 'grid', placeItems: 'center' }}>
              <Icon name={s.icon} size={22} color="#007979" />
            </div>
            <div>
              <p style={{ margin: 0, fontSize: '0.7rem', fontWeight: '700', color: '#007979', letterSpacing: '0.08em', textTransform: 'uppercase' }}>{s.label}</p>
              <p style={{ margin: '4px 0 0', fontSize: '1.8rem', fontWeight: '700', color: '#003333' }}>{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Teams Grid */}
      {teams.length === 0 ? (
        <div style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '60px', textAlign: 'center', boxShadow: '0 2px 8px rgba(0,121,121,0.08)' }}>
          <div style={{ fontSize: '3rem', marginBottom: '12px' }}>
            <Icon name="team" size={42} color="#007979" />
          </div>
          <p style={{ color: '#003333', fontWeight: '600', fontSize: '1.1rem', margin: 0 }}>No teams yet</p>
          <p style={{ color: '#007979', fontSize: '0.85rem', marginTop: '6px' }}>
            {isGenSec ? 'Create your first team to get started!' : 'You are not part of any team yet.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px' }}>
          {teams.map(team => {
            const isMember = team.members?.find(m => (m._id || m) === session?.user?.id);
            return (
              <div
                key={team._id}
                onClick={() => setSelectedTeam(team)}
                style={{
                  backgroundColor: '#fff', borderRadius: '16px', overflow: 'hidden',
                  boxShadow: '0 2px 8px rgba(0,121,121,0.08)', cursor: 'pointer',
                  border: isMember ? `2px solid ${team.color || '#007979'}` : '2px solid transparent',
                  transition: 'transform 0.15s, box-shadow 0.15s',
                }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 24px rgba(0,121,121,0.14)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,121,121,0.08)'; }}
              >
                {/* Color Banner */}
                <div style={{ backgroundColor: team.color || '#007979', padding: '20px 22px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '44px', height: '44px', borderRadius: '12px', backgroundColor: 'rgba(255,255,255,0.2)', display: 'grid', placeItems: 'center' }}>
                      <Icon name={team.icon || 'team'} size={24} color="#fff" />
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontWeight: '700', fontSize: '1.05rem', color: '#fff' }}>{team.name}</h3>
                      <p style={{ margin: '3px 0 0', fontSize: '0.78rem', color: 'rgba(255,255,255,0.75)' }}>
                        {team.description || 'No description'}
                      </p>
                    </div>
                  </div>
                  {isMember && (
                    <span style={{ fontSize: '0.68rem', backgroundColor: 'rgba(255,255,255,0.25)', color: '#fff', padding: '2px 8px', borderRadius: '10px', fontWeight: '600' }}>
                      YOU'RE IN
                    </span>
                  )}
                </div>

                {/* Card Body */}
                <div style={{ padding: '16px 22px' }}>
                  {/* Member Avatars */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '12px' }}>
                    <div style={{ display: 'flex' }}>
                      {team.members?.slice(0, 5).map((m, i) => (
                        <div key={m._id || i} style={{ marginLeft: i === 0 ? 0 : '-8px', zIndex: 5 - i }}>
                          <Avatar name={m.name} size={30} />
                        </div>
                      ))}
                    </div>
                    {team.members?.length > 5 && (
                      <span style={{ fontSize: '0.78rem', color: '#007979', fontWeight: '600', marginLeft: '4px' }}>
                        +{team.members.length - 5} more
                      </span>
                    )}
                    <span style={{ marginLeft: 'auto', fontSize: '0.78rem', color: '#aaa' }}>
                      {team.members?.length || 0} member{team.members?.length !== 1 ? 's' : ''}
                    </span>
                  </div>

                  {/* Footer */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid #FFE0C7' }}>
                    <span style={{ fontSize: '0.75rem', color: '#aaa' }}>
                      Created {new Date(team.createdAt).toLocaleDateString()}
                    </span>
                    <span style={{ fontSize: '0.78rem', color: '#007979', fontWeight: '600' }}>
                      View details →
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}