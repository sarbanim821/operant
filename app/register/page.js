'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Icon from '../components/Icon';

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });

    const data = await res.json();
    setLoading(false);

    if (!res.ok) {
      setError(data.error);
    } else {
      router.push('/login');
    }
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
          Join your team on Operant and start managing tasks like a pro.
        </p>
        <div style={{ marginTop: '48px', display: 'flex', flexDirection: 'column', gap: '16px', width: '100%', maxWidth: '320px' }}>
          {[
            { icon: 'lock', text: 'Secure role-based access' },
            { icon: 'rocket', text: 'Get started in minutes' },
            { icon: 'star', text: 'Beautiful modern interface' },
            { icon: 'phone', text: 'Works on all devices' },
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
            Create your account
          </h2>
          <p style={{ color: '#26BDBE', marginBottom: '32px', fontSize: '0.95rem', letterSpacing: '0.02em' }}>
            Join Operant and start collaborating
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
            }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '16px' }}>
              <label style={{
                display: 'block', marginBottom: '6px', fontWeight: '600',
                color: '#007979', fontSize: '0.85rem', letterSpacing: '0.05em', textTransform: 'uppercase',
              }}>
                Full Name
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Your name"
                style={{
                  width: '100%', padding: '12px 14px', borderRadius: '8px',
                  border: '1px solid #FFE0C7', backgroundColor: '#fff',
                  color: '#003333', fontSize: '0.95rem', boxSizing: 'border-box',
                  outline: 'none', fontFamily: 'Josefin Sans, sans-serif',
                }}
                required
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{
                display: 'block', marginBottom: '6px', fontWeight: '600',
                color: '#007979', fontSize: '0.85rem', letterSpacing: '0.05em', textTransform: 'uppercase',
              }}>
                Email address
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                style={{
                  width: '100%', padding: '12px 14px', borderRadius: '8px',
                  border: '1px solid #FFE0C7', backgroundColor: '#fff',
                  color: '#003333', fontSize: '0.95rem', boxSizing: 'border-box',
                  outline: 'none', fontFamily: 'Josefin Sans, sans-serif',
                }}
                required
              />
            </div>

            <div style={{ marginBottom: '28px' }}>
              <label style={{
                display: 'block', marginBottom: '6px', fontWeight: '600',
                color: '#007979', fontSize: '0.85rem', letterSpacing: '0.05em', textTransform: 'uppercase',
              }}>
                Password
              </label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                style={{
                  width: '100%', padding: '12px 14px', borderRadius: '8px',
                  border: '1px solid #FFE0C7', backgroundColor: '#fff',
                  color: '#003333', fontSize: '0.95rem', boxSizing: 'border-box',
                  outline: 'none', fontFamily: 'Josefin Sans, sans-serif',
                }}
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: '13px',
                backgroundColor: '#007979', color: '#FFF2E6',
                border: 'none', borderRadius: '8px',
                fontSize: '1rem', fontWeight: '700', cursor: 'pointer',
                fontFamily: 'Josefin Sans, sans-serif',
                letterSpacing: '0.05em', textTransform: 'uppercase',
              }}
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p style={{ marginTop: '24px', textAlign: 'center', color: '#26BDBE', fontSize: '0.9rem' }}>
            Already have an account?{' '}
            <Link href="/login" style={{ color: '#007979', fontWeight: '700', textDecoration: 'none' }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}