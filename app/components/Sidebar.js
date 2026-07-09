'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import Icon from './Icon';

const navItems = [
  { href: '/dashboard', icon: 'home', label: 'Dashboard' },
  { href: '/connect', icon: 'chat', label: 'Connect' },
  { href: '/kanban', icon: 'board', label: 'Kanban Board' },
  { href: '/calendar', icon: 'calendar', label: 'Calendar' },
  { href: '/teams', icon: 'users', label: 'Teams' },
  { href: '/users', icon: 'user', label: 'User Directory' },
  { href: '/analytics', icon: 'analytics', label: 'Analytics' },
  { href: '/notifications', icon: 'notifications', label: 'Notifications' },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const avatarSrc = session?.user?.avatar || session?.user?.image || '';

  return (
    <div style={{
      width: '240px',
      minHeight: '100vh',
      backgroundColor: '#007979',
      display: 'flex',
      flexDirection: 'column',
      position: 'fixed',
      left: 0,
      top: 0,
      zIndex: 100,
    }}>
      {/* Logo */}
      <div style={{ padding: '24px 20px', borderBottom: '1px solid #26BDBE' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '44px', height: '44px', borderRadius: '14px', background: 'linear-gradient(135deg, #26BDBE 0%, #007979 100%)', display: 'grid', placeItems: 'center', boxShadow: '0 8px 22px rgba(0,121,121,0.2)' }}>
            <img src="/operant%20logo.png" alt="Operant logo" style={{ width: '28px', height: '28px', borderRadius: '8px' }} />
          </div>
          <div>
            <h1 style={{
              fontSize: '1.2rem',
              fontFamily: 'Gravitas One, serif',
              color: '#FFF2E6',
              letterSpacing: '0.02em',
              margin: 0,
            }}>
              Operant
            </h1>
            <p style={{ fontSize: '0.72rem', color: '#26BDBE', marginTop: '4px', fontFamily: 'Josefin Sans, sans-serif', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Team Task Management
            </p>
          </div>
        </div>
      </div>

      {/* User Info — clicking navigates to /profile */}
      <Link href="/profile" style={{ textDecoration: 'none' }}>
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid #26BDBE',
          cursor: 'pointer',
          transition: 'background 0.15s',
          backgroundColor: pathname === '/profile' ? 'rgba(255,255,255,0.1)' : 'transparent',
        }}
          onMouseEnter={e => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.08)'}
          onMouseLeave={e => e.currentTarget.style.backgroundColor = pathname === '/profile' ? 'rgba(255,255,255,0.1)' : 'transparent'}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={session?.user?.name || 'Profile'}
                style={{ width: '38px', height: '38px', borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(255,255,255,0.3)' }}
              />
            ) : (
              <div style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                backgroundColor: '#26BDBE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: '700',
                fontSize: '1rem',
                color: '#fff',
                fontFamily: 'Gravitas One, serif',
              }}>
                {session?.user?.name?.[0]?.toUpperCase()}
              </div>
            )}
            <div>
              <p style={{ fontSize: '0.88rem', fontWeight: '600', color: '#FFF2E6', fontFamily: 'Josefin Sans, sans-serif', margin: 0 }}>
                {session?.user?.name}
              </p>
              <span style={{
                fontSize: '0.68rem',
                backgroundColor: '#26BDBE',
                color: '#fff',
                padding: '2px 8px',
                borderRadius: '10px',
                fontWeight: '600',
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
              }}>
                {session?.user?.role}
              </span>
            </div>
          </div>
        </div>
      </Link>

      {/* Nav Items */}
      <nav style={{ padding: '12px' }}>
        {navItems
          .filter(item => item.href !== '/analytics' || session?.user?.role === 'GenSec' || session?.user?.role === 'Head')
          .map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 14px',
                borderRadius: '10px',
                marginBottom: '4px',
                textDecoration: 'none',
                backgroundColor: isActive ? '#FFF2E6' : 'transparent',
                color: isActive ? '#007979' : '#FFE0C7',
                fontWeight: isActive ? '700' : '400',
                fontSize: '0.92rem',
                fontFamily: 'Josefin Sans, sans-serif',
                letterSpacing: '0.03em',
                transition: 'all 0.15s',
              }}
            >
              <Icon name={item.icon} size={18} color={isActive ? '#007979' : '#FFE0C7'} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>


      {/* Logout */}
      <div style={{ padding: '16px 12px', borderTop: '1px solid #26BDBE' }}>
        <button
          onClick={() => signOut({ callbackUrl: '/' })}
          style={{
            width: '100%',
            padding: '10px 14px',
            backgroundColor: 'transparent',
            border: '1px solid #FFE0C7',
            borderRadius: '10px',
            color: '#FFE0C7',
            cursor: 'pointer',
            fontWeight: '600',
            fontSize: '0.88rem',
            fontFamily: 'Josefin Sans, sans-serif',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            letterSpacing: '0.03em',
          }}
        >
          <Icon name="logout" size={18} color="#FFE0C7" />
          Logout
        </button>
      </div>
    </div>
  );
}