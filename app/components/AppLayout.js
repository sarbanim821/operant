'use client';
import Sidebar from './Sidebar';
import { useSession } from 'next-auth/react';
import { usePathname } from 'next/navigation';

const authPages = ['/', '/login', '/register'];

export default function AppLayout({ children }) {
  const { status } = useSession();
  const pathname = usePathname();
  const isAuthPage = authPages.includes(pathname);

  if (isAuthPage || status === 'unauthenticated') {
    return <>{children}</>;
  }

  return (
    <div style={{ display: 'flex' }}>
      <Sidebar />
      <main style={{
        marginLeft: '240px',
        flex: 1,
        minHeight: '100vh',
        backgroundColor: '#FFF2E6',
      }}>
        {children}
      </main>
    </div>
  );
}