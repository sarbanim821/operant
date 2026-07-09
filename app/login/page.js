'use client';
import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Icon from '../components/Icon';

export default function LoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
  const [requestedRole, setRequestedRole] = useState('Member');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const result = await signIn('credentials', {
      email: form.email.trim().toLowerCase(),
      password: form.password,
      requestedRole,
      otp,
      redirect: false,
      callbackUrl: '/dashboard',
    });

    setLoading(false);

    if (result?.error) {
      const message = result.error === 'CredentialsSignin'
        ? 'Invalid email or password'
        : result.error;
      setError(message);
    } else {
      window.location.href = '/dashboard';
    }
  };

  const requestOtp = async () => {
    if (!form.email || !form.password) {
      setError('Enter your email and password first');
      return;
    }

    if (requestedRole === 'Member') {
      setError('Choose GenSec or Head to request an OTP');
      return;
    }

    setOtpLoading(true);
    setError('');

    const res = await fetch('/api/auth/request-role-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: form.email.trim().toLowerCase(),
        password: form.password,
        role: requestedRole,
      }),
    });

    const data = await res.json();
    setOtpLoading(false);

    if (!res.ok) {
      setError(data.error || 'Unable to send verification code');
      return;
    }

    setOtpSent(true);
    setError('');
  };

  return (
    <div style={{
      display: 'flex',
      minHeight: '100vh',
      fontFamily: 'Josefin Sans, sans-serif',
    }}>
      {/* Left Panel */}
      <div style={{
        flex: 1,
        backgroundColor: '#007979',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '60px',
        color: '#FFF2E6',
      }}>
        <img src="/operant%20logo.png" alt="Operant logo" style={{ width: '72px', height: '72px', borderRadius: '20px', marginBottom: '16px' }} />
        <h1 style={{
          fontFamily: 'Gravitas One, serif',
          fontSize: '3rem',
          color: '#FFF2E6',
          marginBottom: '16px',
          letterSpacing: '0.02em',
        }}>
          Operant
        </h1>
        <p style={{
          fontSize: '1rem',
          color: '#FFE0C7',
          textAlign: 'center',
          maxWidth: '340px',
          lineHeight: '1.7',
          letterSpacing: '0.03em',
        }}>
          Role-based team and task management built for organizations that mean business.
        </p>
        <div style={{ marginTop: '48px', display: 'flex', flexDirection: 'column', gap: '16px', width: '100%', maxWidth: '320px' }}>
          {[
            { icon: 'check', text: 'Create and manage tasks' },
            { icon: 'users', text: 'Collaborate with your team' },
            { icon: 'clipboard', text: 'Kanban board view' },
            { icon: 'analytics', text: 'Track your progress' },
          ].map((item) => (
            <div key={item.text} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Icon name={item.icon} size={18} color="#FFE0C7" />
              <span style={{ color: '#FFE0C7', fontSize: '0.9rem', letterSpacing: '0.03em' }}>{item.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right Panel */}
      <div style={{
        flex: 1,
        backgroundColor: '#FFF2E6',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '60px',
      }}>
        <div style={{ width: '100%', maxWidth: '400px' }}>
          <h2 style={{
            fontFamily: 'Gravitas One, serif',
            fontSize: '2rem',
            color: '#007979',
            marginBottom: '8px',
            letterSpacing: '0.02em',
          }}>
            Welcome back
          </h2>
          <p style={{ color: '#26BDBE', marginBottom: '32px', fontSize: '0.95rem', letterSpacing: '0.02em' }}>
            Sign in to your Operant account
          </p>

          {error && (
            <div style={{
              backgroundColor: '#ffe8e0',
              border: '1px solid #FFE0C7',
              borderRadius: '8px',
              padding: '12px 16px',
              marginBottom: '20px',
              color: '#cc3300',
              fontSize: '0.9rem',
              letterSpacing: '0.02em',
            }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{
                display: 'block',
                marginBottom: '6px',
                fontWeight: '600',
                color: '#007979',
                fontSize: '0.85rem',
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
              }}>
                Email address
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  border: '1px solid #FFE0C7',
                  backgroundColor: '#fff',
                  color: '#003333',
                  fontSize: '0.95rem',
                  boxSizing: 'border-box',
                  outline: 'none',
                  fontFamily: 'Josefin Sans, sans-serif',
                }}
                required
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{
                display: 'block',
                marginBottom: '6px',
                fontWeight: '600',
                color: '#007979',
                fontSize: '0.85rem',
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
              }}>
                Password
              </label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  border: '1px solid #FFE0C7',
                  backgroundColor: '#fff',
                  color: '#003333',
                  fontSize: '0.95rem',
                  boxSizing: 'border-box',
                  outline: 'none',
                  fontFamily: 'Josefin Sans, sans-serif',
                }}
                required
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{
                display: 'block',
                marginBottom: '6px',
                fontWeight: '600',
                color: '#007979',
                fontSize: '0.85rem',
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
              }}>
                Login as
              </label>
              <select
                value={requestedRole}
                onChange={(e) => {
                  setRequestedRole(e.target.value);
                  setOtpSent(false);
                  setOtp('');
                }}
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  border: '1px solid #FFE0C7',
                  backgroundColor: '#fff',
                  color: '#003333',
                  fontSize: '0.95rem',
                  boxSizing: 'border-box',
                  outline: 'none',
                  fontFamily: 'Josefin Sans, sans-serif',
                }}
              >
                <option value="Member">Member</option>
                <option value="GenSec">GenSec</option>
                <option value="Head">Head</option>
              </select>
            </div>

            {requestedRole !== 'Member' && (
              <div style={{ marginBottom: '16px' }}>
                <button
                  type="button"
                  onClick={requestOtp}
                  disabled={otpLoading}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: '#26BDBE',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '0.9rem',
                    fontWeight: '700',
                    cursor: 'pointer',
                    fontFamily: 'Josefin Sans, sans-serif',
                  }}
                >
                  {otpLoading ? 'Sending code...' : otpSent ? 'Resend code' : `Send OTP for ${requestedRole}`}
                </button>
              </div>
            )}

            {requestedRole !== 'Member' && (
              <div style={{ marginBottom: '16px' }}>
                <label style={{
                  display: 'block',
                  marginBottom: '6px',
                  fontWeight: '600',
                  color: '#007979',
                  fontSize: '0.85rem',
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                }}>
                  Verification code
                </label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="Enter 6-digit code"
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    borderRadius: '8px',
                    border: '1px solid #FFE0C7',
                    backgroundColor: '#fff',
                    color: '#003333',
                    fontSize: '0.95rem',
                    boxSizing: 'border-box',
                    outline: 'none',
                    fontFamily: 'Josefin Sans, sans-serif',
                  }}
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%',
                padding: '13px',
                backgroundColor: '#007979',
                color: '#FFF2E6',
                border: 'none',
                borderRadius: '8px',
                fontSize: '1rem',
                fontWeight: '700',
                cursor: 'pointer',
                fontFamily: 'Josefin Sans, sans-serif',
                letterSpacing: '0.05em',
                textTransform: 'uppercase',
              }}
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p style={{ marginTop: '24px', textAlign: 'center', color: '#26BDBE', fontSize: '0.9rem', letterSpacing: '0.02em' }}>
            Don't have an account?{' '}
            <Link href="/register" style={{ color: '#007979', fontWeight: '700', textDecoration: 'none' }}>
              Create one
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}