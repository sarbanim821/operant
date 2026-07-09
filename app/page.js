'use client';
import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import Icon from './components/Icon';

const features = [
  { icon: 'check', text: 'Role-aware access and permissions' },
  { icon: 'clipboard', text: 'Clear task board and progress insights' },
  { icon: 'chart', text: 'Reports for teams and stakeholders' },
  { icon: 'users', text: 'Simplified collaboration across teams' },
];

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [requestedRole, setRequestedRole] = useState('Member');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const isLogin = mode === 'login';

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

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    if (isLogin) {
      const result = await signIn('credentials', {
        email: form.email.trim().toLowerCase(),
        password: form.password,
        requestedRole,
        otp,
        redirect: false,
      });

      setLoading(false);
      if (result?.error) {
        const message = result.error === 'CredentialsSignin'
          ? 'Invalid email or password'
          : result.error;
        setError(message);
      } else {
        router.push('/dashboard');
        router.refresh();
      }
      return;
    }

    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        email: form.email.trim().toLowerCase(),
      }),
    });
    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error || 'Unable to create account');
    } else {
      setError('Account created. You can sign in now.');
      setMode('login');
      setForm({ name: '', email: '', password: '' });
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f7fafc 0%, #fff8ef 100%)', fontFamily: 'Josefin Sans, sans-serif', padding: '32px 24px' }}>
      <div style={{ maxWidth: '1180px', margin: '0 auto', display: 'flex', flexWrap: 'wrap', gap: '32px', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ flex: '1 1 420px', minWidth: '320px', maxWidth: '620px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '24px' }}>
            <div style={{ width: '58px', height: '58px', borderRadius: '18px', background: 'linear-gradient(135deg, #007979 0%, #26BDBE 100%)', display: 'grid', placeItems: 'center', boxShadow: '0 12px 30px rgba(0,121,121,0.22)' }}>
              <img src="/operant%20logo.png" alt="Operant logo" style={{ width: '38px', height: '38px', borderRadius: '12px' }} />
            </div>
            <div>
              <p style={{ margin: 0, color: '#007979', fontWeight: 700, letterSpacing: '0.14em', textTransform: 'uppercase', fontSize: '0.8rem' }}>Operant</p>
              <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.9rem' }}>Team task management</p>
            </div>
          </div>

          <p style={{ margin: 0, color: '#007979', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.18em', fontSize: '0.8rem' }}>
            Intelligent task orchestration
          </p>
          <h1 style={{ fontSize: '3.2rem', lineHeight: 1.08, margin: '20px 0 14px', color: '#003333' }}>
            Make every task visible, accountable, and moving.
          </h1>
          <p style={{ fontSize: '1.02rem', lineHeight: 1.7, color: '#475569', maxWidth: '560px', marginBottom: '24px' }}>
            Operant gives your team a calm, structured way to plan work, track progress, and keep everyone aligned without the usual noise.
          </p>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '32px' }}>
            <button onClick={() => setMode('login')} style={{ padding: '14px 24px', backgroundColor: '#007979', color: '#fff', borderRadius: '12px', border: 'none', fontWeight: '700', cursor: 'pointer' }}>
              Sign in
            </button>
            <button onClick={() => setMode('register')} style={{ padding: '14px 24px', backgroundColor: '#fff', color: '#003333', border: '1px solid #CBD5E1', borderRadius: '12px', fontWeight: '700', cursor: 'pointer' }}>
              Get started
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '14px' }}>
            {features.map((feature) => (
              <div key={feature.text} style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 14px', borderRadius: '14px', backgroundColor: 'rgba(255,255,255,0.72)', border: '1px solid rgba(15,23,42,0.06)' }}>
                <Icon name={feature.icon} size={18} color="#007979" />
                <span style={{ color: '#475569', fontSize: '0.92rem' }}>{feature.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ flex: '1 1 360px', minWidth: '320px', maxWidth: '440px', padding: '28px', borderRadius: '24px', backgroundColor: '#fff', boxShadow: '0 24px 80px rgba(15, 23, 42, 0.1)' }}>
          <div style={{ marginBottom: '24px' }}>
            <p style={{ margin: 0, fontSize: '0.8rem', fontWeight: 700, color: '#007979', textTransform: 'uppercase', letterSpacing: '0.16em' }}>
              {isLogin ? 'Welcome back' : 'Create your account'}
            </p>
            <h2 style={{ margin: '8px 0 6px', color: '#003333', fontSize: '1.6rem' }}>
              {isLogin ? 'Sign in to Operant' : 'Start organizing work'}
            </h2>
            <p style={{ margin: 0, color: '#64748b', fontSize: '0.95rem' }}>
              {isLogin ? 'Continue where you left off and keep your team moving.' : 'Set up your workspace in minutes and invite your team.'}
            </p>
          </div>

          {error && (
            <div style={{ marginBottom: '16px', padding: '12px 14px', borderRadius: '10px', backgroundColor: error.includes('created') ? '#ecfdf5' : '#ffe8e0', color: error.includes('created') ? '#065f46' : '#cc3300', fontSize: '0.9rem' }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px' }}>
            {!isLogin && (
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.8rem', fontWeight: 700, color: '#007979', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Full name</label>
                <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Your name" required style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: '1px solid #e2e8f0', boxSizing: 'border-box', outline: 'none', fontFamily: 'Josefin Sans, sans-serif' }} />
              </div>
            )}
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.8rem', fontWeight: 700, color: '#007979', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Email</label>
              <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" required style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: '1px solid #e2e8f0', boxSizing: 'border-box', outline: 'none', fontFamily: 'Josefin Sans, sans-serif' }} />
            </div>
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.8rem', fontWeight: 700, color: '#007979', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Password</label>
              <input type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="••••••••" required style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: '1px solid #e2e8f0', boxSizing: 'border-box', outline: 'none', fontFamily: 'Josefin Sans, sans-serif' }} />
            </div>

            {isLogin && (
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.8rem', fontWeight: 700, color: '#007979', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Login as</label>
                <select
                  value={requestedRole}
                  onChange={(event) => {
                    setRequestedRole(event.target.value);
                    setOtpSent(false);
                    setOtp('');
                  }}
                  style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: '1px solid #e2e8f0', boxSizing: 'border-box', outline: 'none', fontFamily: 'Josefin Sans, sans-serif' }}
                >
                  <option value="Member">Member</option>
                  <option value="GenSec">GenSec</option>
                  <option value="Head">Head</option>
                </select>
              </div>
            )}

            {isLogin && requestedRole !== 'Member' && (
              <button
                type="button"
                onClick={requestOtp}
                disabled={otpLoading}
                style={{ width: '100%', padding: '10px 12px', backgroundColor: '#26BDBE', color: '#fff', border: 'none', borderRadius: '10px', fontWeight: 700, cursor: 'pointer', fontFamily: 'Josefin Sans, sans-serif' }}
              >
                {otpLoading ? 'Sending code...' : otpSent ? 'Resend code' : `Send OTP for ${requestedRole}`}
              </button>
            )}

            {isLogin && requestedRole !== 'Member' && (
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '0.8rem', fontWeight: 700, color: '#007979', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Verification code</label>
                <input
                  type="text"
                  value={otp}
                  onChange={(event) => setOtp(event.target.value)}
                  placeholder="Enter 6-digit code"
                  style={{ width: '100%', padding: '12px 14px', borderRadius: '10px', border: '1px solid #e2e8f0', boxSizing: 'border-box', outline: 'none', fontFamily: 'Josefin Sans, sans-serif' }}
                />
              </div>
            )}

            <button type="submit" disabled={loading} style={{ width: '100%', padding: '13px 16px', borderRadius: '10px', border: 'none', backgroundColor: '#007979', color: '#fff', fontWeight: 700, cursor: 'pointer', marginTop: '4px' }}>
              {loading ? (isLogin ? 'Signing in...' : 'Creating account...') : (isLogin ? 'Sign in' : 'Create account')}
            </button>
          </form>

          <p style={{ marginTop: '16px', textAlign: 'center', color: '#64748b', fontSize: '0.92rem' }}>
            {isLogin ? 'New here?' : 'Already have an account?'}{' '}
            <button type="button" onClick={() => setMode(isLogin ? 'register' : 'login')} style={{ background: 'none', border: 'none', color: '#007979', fontWeight: 700, cursor: 'pointer', padding: 0 }}>
              {isLogin ? 'Create an account' : 'Back to sign in'}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}