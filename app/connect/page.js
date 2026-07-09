'use client';
import { useEffect, useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Icon from '../components/Icon';

export default function ConnectPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [groups, setGroups] = useState([]);
  const [messages, setMessages] = useState([]);
  const [activeGroupId, setActiveGroupId] = useState('');
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState([]);
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [memberToAdd, setMemberToAdd] = useState('');
  const [addingMember, setAddingMember] = useState(false);
  const [memberError, setMemberError] = useState('');
  const [deletingGroup, setDeletingGroup] = useState(false);
  const [newGroup, setNewGroup] = useState({ name: '', description: '', type: 'team', teamId: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login');
  }, [status, router]);

  useEffect(() => {
    if (status === 'authenticated') {
      fetchGroups();
      fetchUsers();
    }
  }, [status]);

  const activeGroup = useMemo(() => groups.find((group) => group._id === activeGroupId) || null, [groups, activeGroupId]);
  const canCreateOrDeleteGroups = session?.user?.role === 'GenSec' || session?.user?.role === 'Head';
  const canManageCurrentGroup = Boolean(
    activeGroup && (session?.user?.role === 'GenSec' || session?.user?.role === 'Head')
  );
  const availableMembers = users.filter((userItem) => !activeGroup?.members?.some((member) => String(member._id || member) === String(userItem._id)));

  const fetchGroups = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/chat');
      const data = await res.json();
      if (res.ok) {
        setGroups(data.groups || []);
        if (data.groups?.[0]?._id) setActiveGroupId(data.groups[0]._id);
        setMessages(data.messages || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/users');
      const data = await res.json();
      if (res.ok) setUsers(data.users || []);
    } catch (err) {
      console.error(err);
    }
  };

  const selectGroup = async (groupId) => {
    setActiveGroupId(groupId);
    try {
      const res = await fetch(`/api/chat?groupId=${groupId}`);
      const data = await res.json();
      if (res.ok) setMessages(data.messages || []);
    } catch (error) {
      console.error(error);
    }
  };

  const sendMessage = async (event) => {
    event.preventDefault();
    if (!activeGroupId || !draft.trim()) return;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ groupId: activeGroupId, body: draft }),
      });
      const data = await res.json();
      if (res.ok && data.message) {
        setMessages((current) => [...current, data.message]);
        setDraft('');
      }
    } catch (error) {
      console.error(error);
    }
  };

  const addMemberToGroup = async (event) => {
    event.preventDefault();
    if (!activeGroupId || !memberToAdd) return;

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add-member', groupId: activeGroupId, memberId: memberToAdd }),
      });
      const data = await res.json();
      if (res.ok && data.group) {
        setGroups((current) => current.map((group) => (group._id === data.group._id ? data.group : group)));
        setMemberToAdd('');
        setAddingMember(false);
        setMemberError('');
      } else {
        setMemberError(data.error || 'Unable to add member');
      }
    } catch (error) {
      console.error(error);
      setMemberError('Unable to add member');
    }
  };

  const deleteGroup = async () => {
    if (!activeGroupId || !window.confirm('Delete this group?')) return;
    setDeletingGroup(true);
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete-group', groupId: activeGroupId }),
      });
      const data = await res.json();
      if (res.ok) {
        const nextGroups = groups.filter((group) => group._id !== data.groupId);
        setGroups(nextGroups);
        setMessages([]);
        setActiveGroupId(nextGroups[0]?._id || '');
      } else {
        setError(data.error || 'Unable to delete group');
      }
    } catch (error) {
      console.error(error);
      setError('Unable to delete group');
    } finally {
      setDeletingGroup(false);
    }
  };

  const createGroup = async () => {
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create-group',
          ...newGroup,
          memberIds: []
        }),
      });
      const data = await res.json();
      if (res.ok && data.group) {
        setGroups((current) => [data.group, ...current]);
        setActiveGroupId(data.group._id);
        setCreatingGroup(false);
        setNewGroup({ name: '', description: '', type: 'team', teamId: '' });
      } else {
        setError(data.error || 'Unable to create group');
      }
    } catch (error) {
      console.error(error);
      setError('Unable to create group');
    }
  };

  if (status === 'loading' || loading) {
    return <div style={{ padding: '40px', color: '#007979', fontFamily: 'Josefin Sans, sans-serif' }}>Loading connect...</div>;
  }

  return (
    <div style={{ padding: '32px 36px', minHeight: '100vh', backgroundColor: '#FFF2E6', fontFamily: 'Josefin Sans, sans-serif' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '2rem', color: '#003333' }}>Connect</h1>
          <p style={{ margin: '6px 0 0', color: '#007979' }}>Team chat rooms and direct conversations.</p>
        </div>
        {canCreateOrDeleteGroups && (
          <button onClick={() => setCreatingGroup((current) => !current)} style={{ padding: '10px 16px', borderRadius: '10px', border: '1px solid #007979', background: '#fff', color: '#007979', fontWeight: 700, cursor: 'pointer' }}>
            {creatingGroup ? 'Cancel' : '+ New group'}
          </button>
        )}
      </div>

      {error && <div style={{ marginBottom: '16px', padding: '12px 14px', borderRadius: '10px', backgroundColor: '#ffe8e0', color: '#cc3300' }}>{error}</div>}

      {creatingGroup && canCreateOrDeleteGroups && (
        <div style={{ backgroundColor: '#fff', borderRadius: '14px', padding: '16px 18px', marginBottom: '16px', border: '1px solid #FFE0C7' }}>
          <div style={{ display: 'grid', gap: '12px' }}>
            <input value={newGroup.name} onChange={(event) => setNewGroup({ ...newGroup, name: event.target.value })} placeholder="Group name" style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
            <input value={newGroup.description} onChange={(event) => setNewGroup({ ...newGroup, description: event.target.value })} placeholder="Description" style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #e2e8f0' }} />
            <select value={newGroup.type} onChange={(event) => setNewGroup({ ...newGroup, type: event.target.value })} style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
              <option value="team">Team group</option>
              <option value="org">Org group</option>
              <option value="dm">Direct conversation</option>
            </select>
            <button onClick={createGroup} style={{ padding: '10px 14px', borderRadius: '10px', backgroundColor: '#007979', color: '#fff', border: 'none', fontWeight: 700, cursor: 'pointer' }}>Create group</button>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: '16px' }}>
        <div style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '16px', border: '1px solid #FFE0C7' }}>
          <h3 style={{ marginTop: 0, color: '#003333' }}>Channels</h3>
          <div style={{ display: 'grid', gap: '8px' }}>
            {groups.length === 0 && <p style={{ color: '#64748b', fontSize: '0.92rem' }}>No groups available yet.</p>}
            {groups.map((group) => (
              <button key={group._id} onClick={() => selectGroup(group._id)} style={{ textAlign: 'left', padding: '10px 12px', borderRadius: '10px', border: activeGroupId === group._id ? '1px solid #007979' : '1px solid #e2e8f0', background: activeGroupId === group._id ? '#F0F9F9' : '#fff', cursor: 'pointer' }}>
                <div style={{ fontWeight: 700, color: '#003333' }}>{group.name}</div>
                <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '4px' }}>{group.description || 'No description'}</div>
              </button>
            ))}
          </div>
        </div>

        <div style={{ backgroundColor: '#fff', borderRadius: '16px', padding: '16px', border: '1px solid #FFE0C7', display: 'flex', flexDirection: 'column', minHeight: '560px' }}>
          {activeGroup ? (
            <>
              <div style={{ borderBottom: '1px solid #FFE0C7', paddingBottom: '12px', marginBottom: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
                  <div>
                    <h3 style={{ margin: '0 0 4px', color: '#003333' }}>{activeGroup.name}</h3>
                    <p style={{ margin: 0, color: '#64748b', fontSize: '0.92rem' }}>{activeGroup.description || 'Conversation space'}</p>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#007979', backgroundColor: '#F0F9F9', padding: '4px 10px', borderRadius: '999px' }}>
                    {activeGroup.members?.length || 0} members
                  </div>
                </div>
                {canManageCurrentGroup && (
                  <form onSubmit={addMemberToGroup} style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <select value={memberToAdd} onChange={(event) => setMemberToAdd(event.target.value)} style={{ flex: '1 1 220px', padding: '10px 12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <option value="">Add a member</option>
                      {availableMembers.map((userItem) => (
                        <option key={userItem._id} value={userItem._id}>{userItem.name} ({userItem.role})</option>
                      ))}
                    </select>
                    <button type="submit" style={{ padding: '10px 14px', borderRadius: '8px', border: 'none', backgroundColor: '#007979', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Add</button>
                  </form>
                )}
                {canManageCurrentGroup && (
                  <button onClick={deleteGroup} disabled={deletingGroup} style={{ marginTop: '10px', padding: '8px 12px', borderRadius: '8px', border: '1px solid #fda4af', backgroundColor: '#fff1f2', color: '#be123c', fontWeight: 700, cursor: 'pointer' }}>
                    {deletingGroup ? 'Deleting...' : 'Delete group'}
                  </button>
                )}
                {memberError && <div style={{ marginTop: '8px', color: '#cc3300', fontSize: '0.82rem' }}>{memberError}</div>}
              </div>

              <div style={{ marginBottom: '12px', padding: '12px 14px', borderRadius: '12px', backgroundColor: '#F8FAFC', border: '1px solid #FFE0C7' }}>
                <div style={{ fontWeight: 700, color: '#003333', marginBottom: '8px' }}>Members in this group</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {(activeGroup.members || []).map((member) => {
                    const memberId = String(member._id || member);
                    const memberLabel = typeof member === 'object' ? member.name : memberId;
                    const memberRole = typeof member === 'object' ? member.role : 'Member';
                    return (
                      <span key={memberId} style={{ padding: '6px 10px', borderRadius: '999px', backgroundColor: '#fff', border: '1px solid #e2e8f0', color: '#334155', fontSize: '0.8rem' }}>
                        {memberLabel} {memberRole ? `· ${memberRole}` : ''}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto', paddingRight: '4px' }}>
                {messages.map((message) => (
                  <div key={message._id} style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '10px 12px', backgroundColor: '#F8FAFC', borderRadius: '10px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
                      <strong style={{ color: '#003333' }}>{message.sender?.name || 'System'}</strong>
                      <span style={{ color: '#64748b', fontSize: '0.75rem' }}>{new Date(message.createdAt).toLocaleString()}</span>
                    </div>
                    <div style={{ color: '#334155', whiteSpace: 'pre-wrap' }}>{message.body}</div>
                  </div>
                ))}
              </div>
              <form onSubmit={sendMessage} style={{ marginTop: '12px', display: 'flex', gap: '8px' }}>
                <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Type a message..." style={{ flex: 1, padding: '12px 14px', borderRadius: '10px', border: '1px solid #e2e8f0' }} />
                <button type="submit" style={{ padding: '10px 16px', borderRadius: '10px', border: 'none', backgroundColor: '#007979', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>Send</button>
              </form>
            </>
          ) : (
            <div style={{ display: 'grid', placeItems: 'center', color: '#64748b', height: '100%' }}>Select a group to start chatting.</div>
          )}
        </div>
      </div>
    </div>
  );
}
