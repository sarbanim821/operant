import './globals.css';
import SessionWrapper from './SessionWrapper';
import AppLayout from './components/AppLayout';

export const metadata = {
  title: 'Operant',
  description: 'Operant role-based team and task management',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <SessionWrapper>
          <AppLayout>
            {children}
          </AppLayout>
        </SessionWrapper>
      </body>
    </html>
  );
}