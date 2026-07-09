'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

const ROLE_COLORS = {
  GenSec:  { bg: '#003333', color: '#fff' },
  Head:    { bg: '#007979', color: '#fff' },
  Member:  { bg: '#FFE0C7', color: '#cc3300' },
  Viewer:  { bg: '#f0f0f0', color: '#555' },
};

function Avatar({ name, avatar, size = 80 }) {
  const initials = name
    ? name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : '?';
  const colors = ['#007979', '#003333', '#cc3300', '#5c7a5c', '#7a5c3c'];
  const colorIndex = name ? name.charCodeAt(0) % colors.length : 0;

  if (avatar) {
    return (
      <img
        src={avatar}
        alt={name || 'Profile'}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          objectFit: 'cover',
          flexShrink: 0,
          boxShadow: '0 4px 20px rgba(0,51,51,0.2)',
        }}
      />
    );
  }

  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      backgroundColor: colors[colorIndex],
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#fff', fontSize: size * 0.35, fontWeight: '700',
      fontFamily: 'Josefin Sans, sans-serif', flexShrink: 0,
      boxShadow: '0 4px 20px rgba(0,51,51,0.2)',
    }}>
      {initials}
    </div>
  );
}

export default function ProfilePage() {
  const { data: session, status, update } = useSession();
  const router = useRouter();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('info'); // 'info' | 'password'
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // Edit form state
  const [form, setForm] = useState({ name: '', email: '', department: '', bio: '' });
  const [avatarPreview, setAvatarPreview] = useState('');

  // Password form state
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' });
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login');
  }, [status]);

  useEffect(() => {
    if (status !== 'authenticated') return;
    const fetchProfile = async () => {
      try {
        const res = await fetch('/api/profile');
        const data = await res.json();
        if (res.ok) {
          setProfile(data.user);
          setForm({
            name: data.user.name || '',
            email: data.user.email || '',
            department: data.user.department || '',
            bio: data.user.bio || '',
          });
          setAvatarPreview(data.user.avatar || '');
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [status]);

  const handleAvatarChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setAvatarPreview(result);
    };
    reader.readAsDataURL(file);
  };

  const saveProfile = async () => {
    if (!form.name.trim()) { setError('Name is required'); return; }
    setSaving(true);
    setError(''); setSuccess('');
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: form.name, department: form.department, bio: form.bio, avatar: avatarPreview || profile?.avatar || '' }),
      });
      const data = await res.json();
      if (res.ok) {
        setProfile(data.user);
        setSuccess('Profile updated successfully!');
        await update({ name: data.user.name, avatar: data.user.avatar || '' }); // refresh session
        setTimeout(() => setSuccess(''), 3000);
      } else {
        setError(data.error || 'Failed to update profile');
      }
    } catch { setError('Something went wrong'); }
    finally { setSaving(false); }
  };

  const changePassword = async () => {
    setPwError(''); setPwSuccess('');
    if (!pwForm.current || !pwForm.next || !pwForm.confirm) { setPwError('All fields are required'); return; }
    if (pwForm.next.length < 6) { setPwError('New password must be at least 6 characters'); return; }
    if (pwForm.next !== pwForm.confirm) { setPwError('Passwords do not match'); return; }
    setPwSaving(true);
    try {
      const res = await fetch('/api/profile/password', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: pwForm.current, newPassword: pwForm.next }),
      });
      const data = await res.json();
      if (res.ok) {
        setPwSuccess('Password changed successfully!');
        setPwForm({ current: '', next: '', confirm: '' });
        setTimeout(() => setPwSuccess(''), 3000);
      } else {
        setPwError(data.error || 'Failed to change password');
      }
    } catch { setPwError('Something went wrong'); }
    finally { setPwSaving(false); }
  };

  const inputStyle = {
    width: '100%', padding: '10px 14px', borderRadius: '10px',
    border: '1px solid #FFE0C7', fontSize: '0.9rem',
    fontFamily: 'Josefin Sans, sans-serif', boxSizing: 'border-box',
    backgroundColor: '#fff', color: '#003333', outline: 'none',
  };
  const labelStyle = {
    fontSize: '0.75rem', fontWeight: '700', color: '#007979',
    letterSpacing: '0.06em', display: 'block', marginBottom: '6px',
  };

  if (loading || status === 'loading') {
    return (
      <div style={{ padding: '80px', textAlign: 'center', fontFamily: 'Josefin Sans, sans-serif', color: '#007979' }}>
        Loading profile...
      </div>
    );
  }

  const roleStyle = ROLE_COLORS[profile?.role] || ROLE_COLORS.Member;
  const teams = profile?.teams || [];

  return (
    <div style={{ padding: '40px 48px', fontFamily: 'Josefin Sans, sans-serif', maxWidth: '860px' }}>

      {/* Page Header */}
      <h1 style={{ fontSize: '2rem', fontWeight: '700', color: '#003333', margin: '0 0 6px' }}>My Profile</h1>
      <p style={{ color: '#007979', margin: '0 0 36px', fontSize: '1rem' }}>Manage your account details and security.</p>

      {/* Profile Card */}
      <div style={{
        backgroundColor: '#fff', borderRadius: '20px',
        boxShadow: '0 2px 16px rgba(0,121,121,0.10)', overflow: 'hidden', marginBottom: '28px'
      }}>
        {/* Banner */}
        <div style={{
          height: '90px',
          background: 'linear-gradient(135deg, #003333 0%, #007979 60%, #FFE0C7 100%)',
        }} />

        {/* Avatar + Name row */}
        <div style={{ padding: '0 32px 28px', marginTop: '-44px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '20px', flexWrap: 'wrap' }}>
            <div style={{ border: '4px solid #fff', borderRadius: '50%', boxShadow: '0 4px 16px rgba(0,51,51,0.15)' }}>
              <Avatar name={profile?.name} avatar={avatarPreview || profile?.avatar} size={88} />
            </div>
            <div style={{ paddingBottom: '6px', flex: 1 }}>
              <h2 style={{ margin: '0 0 4px', fontSize: '1.4rem', fontWeight: '700', color: '#003333' }}>
                {profile?.name}
              </h2>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{
                  fontSize: '0.72rem', fontWeight: '700', padding: '3px 12px',
                  borderRadius: '20px', backgroundColor: roleStyle.bg, color: roleStyle.color,
                  letterSpacing: '0.05em'
                }}>
                  {profile?.role}
                </span>
                {profile?.department && (
                  <span style={{ fontSize: '0.8rem', color: '#007979' }}>· {profile.department}</span>
                )}
                <span style={{ fontSize: '0.78rem', color: '#aaa' }}>
                  {profile?.email}
                </span>
              </div>
            </div>
          </div>

          {/* Bio */}
          {profile?.bio && (
            <p style={{ marginTop: '16px', fontSize: '0.9rem', color: '#555', lineHeight: '1.6', maxWidth: '600px' }}>
              {profile.bio}
            </p>
          )}

          {/* Teams */}
          {teams.length > 0 && (
            <div style={{ marginTop: '16px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {teams.map(team => (
                <span key={team._id || team} style={{
                  fontSize: '0.75rem', padding: '4px 12px', borderRadius: '20px',
                  backgroundColor: '#e0f7f7', color: '#007979', fontWeight: '600'
                }}>
                  {team.name || team}
                </span>
              ))}
            </div>
          )}

          {/* Member since */}
          <p style={{ marginTop: '14px', fontSize: '0.75rem', color: '#bbb' }}>
            Member since {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0', marginBottom: '24px', borderBottom: '2px solid #FFE0C7' }}>
        {[{ key: 'info', label: 'Edit Profile' }, { key: 'password', label: 'Change Password' }].map(tab => (
          <button key={tab.key} onClick={() => { setActiveTab(tab.key); setError(''); setSuccess(''); }}
            style={{
              padding: '10px 24px', border: 'none', cursor: 'pointer', fontWeight: '700',
              fontSize: '0.85rem', fontFamily: 'Josefin Sans, sans-serif', letterSpacing: '0.04em',
              backgroundColor: 'transparent',
              color: activeTab === tab.key ? '#003333' : '#aaa',
              borderBottom: activeTab === tab.key ? '2px solid #003333' : '2px solid transparent',
              marginBottom: '-2px', transition: 'all 0.2s',
            }}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Tab: Edit Profile ── */}
      {activeTab === 'info' && (
        <div style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '28px 32px', boxShadow: '0 2px 8px rgba(0,121,121,0.08)' }}>
          {success && (
            <div style={{ backgroundColor: '#e0f7f7', color: '#007979', padding: '10px 16px', borderRadius: '10px', fontSize: '0.85rem', fontWeight: '600', marginBottom: '20px' }}>
              ✅ {success}
            </div>
          )}
          {error && (
            <div style={{ backgroundColor: '#fff0ee', color: '#cc3300', padding: '10px 16px', borderRadius: '10px', fontSize: '0.85rem', fontWeight: '600', marginBottom: '20px' }}>
              ⚠️ {error}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '14px 16px', borderRadius: '12px', backgroundColor: '#F8FAFC', border: '1px solid #FFE0C7' }}>
                <Avatar name={profile?.name} avatar={avatarPreview || profile?.avatar} size={64} />
                <div style={{ flex: 1 }}>
                  <label style={labelStyle}>PROFILE PICTURE</label>
                  <input type="file" accept="image/*" onChange={handleAvatarChange} style={{ fontSize: '0.85rem', color: '#007979', width: '100%' }} />
                  <div style={{ fontSize: '0.76rem', color: '#888', marginTop: '4px' }}>PNG, JPG, or WEBP up to a few MB.</div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div>
                  <label style={labelStyle}>FULL NAME *</label>
                  <input style={inputStyle} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="Your name" />
                </div>
                <div>
                  <label style={labelStyle}>EMAIL (READ-ONLY)</label>
                  <input style={{ ...inputStyle, backgroundColor: '#f9f9f9', color: '#aaa', cursor: 'not-allowed' }}
                    value={form.email} readOnly />
                </div>
              </div>

              <div>
                <label style={labelStyle}>DEPARTMENT</label>
                <input style={inputStyle} value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} placeholder="e.g. Engineering, Design, Marketing" />
              </div>

              <div>
                <label style={labelStyle}>BIO</label>
                <textarea style={{ ...inputStyle, height: '90px', resize: 'vertical' }}
                  value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })}
                  placeholder="A short bio about yourself..." />
              </div>

              <div>
                <label style={labelStyle}>ROLE (READ-ONLY)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{
                    fontSize: '0.8rem', fontWeight: '700', padding: '5px 14px', borderRadius: '20px',
                    backgroundColor: roleStyle.bg, color: roleStyle.color,
                  }}>
                    {profile?.role}
                  </span>
                  <span style={{ fontSize: '0.78rem', color: '#aaa' }}>Role is assigned by your GenSec</span>
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '28px' }}>
            <button onClick={saveProfile} disabled={saving} style={{
              padding: '11px 28px', borderRadius: '10px', border: 'none',
              backgroundColor: '#003333', color: '#fff', cursor: saving ? 'not-allowed' : 'pointer',
              fontWeight: '700', fontSize: '0.9rem', fontFamily: 'Josefin Sans, sans-serif',
              opacity: saving ? 0.7 : 1, letterSpacing: '0.03em',
            }}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      )}

      {/* ── Tab: Change Password ── */}
      {activeTab === 'password' && (
        <div style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '28px 32px', boxShadow: '0 2px 8px rgba(0,121,121,0.08)' }}>
          {pwSuccess && (
            <div style={{ backgroundColor: '#e0f7f7', color: '#007979', padding: '10px 16px', borderRadius: '10px', fontSize: '0.85rem', fontWeight: '600', marginBottom: '20px' }}>
              ✅ {pwSuccess}
            </div>
          )}
          {pwError && (
            <div style={{ backgroundColor: '#fff0ee', color: '#cc3300', padding: '10px 16px', borderRadius: '10px', fontSize: '0.85rem', fontWeight: '600', marginBottom: '20px' }}>
              ⚠️ {pwError}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '420px' }}>
            <div>
              <label style={labelStyle}>CURRENT PASSWORD</label>
              <input type="password" style={inputStyle} value={pwForm.current}
                onChange={e => setPwForm({ ...pwForm, current: e.target.value })} placeholder="Enter current password" />
            </div>
            <div>
              <label style={labelStyle}>NEW PASSWORD</label>
              <input type="password" style={inputStyle} value={pwForm.next}
                onChange={e => setPwForm({ ...pwForm, next: e.target.value })} placeholder="At least 6 characters" />
            </div>
            <div>
              <label style={labelStyle}>CONFIRM NEW PASSWORD</label>
              <input type="password" style={inputStyle} value={pwForm.confirm}
                onChange={e => setPwForm({ ...pwForm, confirm: e.target.value })}
                placeholder="Repeat new password"
                onKeyDown={e => e.key === 'Enter' && changePassword()}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '28px' }}>
            <button onClick={changePassword} disabled={pwSaving} style={{
              padding: '11px 28px', borderRadius: '10px', border: 'none',
              backgroundColor: '#003333', color: '#fff', cursor: pwSaving ? 'not-allowed' : 'pointer',
              fontWeight: '700', fontSize: '0.9rem', fontFamily: 'Josefin Sans, sans-serif',
              opacity: pwSaving ? 0.7 : 1, letterSpacing: '0.03em',
            }}>
              {pwSaving ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}