import NextAuth from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import { randomInt } from 'crypto';
import { dbConnect } from '../../../lib/mongodb';
import User from '../../../models/User';
import bcrypt from 'bcryptjs';
import { sendEmail } from '../../../lib/mailer';

const normalizeEmail = (value = '') => value.trim().toLowerCase();

const findUserByEmail = async (email) => {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return null;

  const escapedEmail = normalizedEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return User.findOne({
    email: { $regex: `^${escapedEmail}$`, $options: 'i' },
  });
};

const verifyPassword = async (user, password) => {
  if (!user || !password) return false;

  if (user.passwordHash) {
    return bcrypt.compare(password, user.passwordHash);
  }

  if (typeof user.password === 'string' && user.password) {
    return password === user.password;
  }

  return false;
};

const generateOtp = () => randomInt(100000, 999999).toString();

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const email = normalizeEmail(credentials?.email || '');
        const password = credentials?.password || '';
        const requestedRole = (credentials?.requestedRole || 'Member').toString();
        const otp = (credentials?.otp || '').toString();

        if (!email || !password) return null;

        try {
  await dbConnect();
} catch (error) {
  console.error('DB connection failed during login:', error);
  return null;
}

        const user = await findUserByEmail(email);
        if (!user) return null;

        const isMatch = await verifyPassword(user, password);
        if (!isMatch) return null;

        if (!user.passwordHash && typeof user.password === 'string' && user.password) {
          const passwordHash = await bcrypt.hash(password, 10);
          await User.findByIdAndUpdate(user._id, { passwordHash, $unset: { password: 1 } });
        }

        if (requestedRole === 'Member') {
          return {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: 'Member',
            avatar: user.avatar || null,
            teamId: user.teams?.[0]?.toString() || null,
          };
        }

        if (!['GenSec', 'Head'].includes(requestedRole)) return null;
        if (!otp) return null;

        const otpExpired = !user.roleOtpHash || !user.roleOtpExpiresAt || new Date(user.roleOtpExpiresAt) < new Date();
        if (otpExpired) return null;

        const otpMatches = await bcrypt.compare(otp, user.roleOtpHash);
        if (!otpMatches) return null;

        await User.findByIdAndUpdate(user._id, { $unset: { roleOtpHash: 1, roleOtpExpiresAt: 1 } });

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: requestedRole,
          avatar: user.avatar || null,
          teamId: user.teams?.[0]?.toString() || null,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.id = user.id;
        token.avatar = user.avatar || null;
        token.teamId = user.teamId; // ✅ persist teamId in JWT
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.role = token.role;
        session.user.id = token.id;
        session.user.avatar = token.avatar || null;
        session.user.teamId = token.teamId; // ✅ available in session
      }
      return session;
    },
  },
  pages: { signIn: '/login' },
  session: { strategy: 'jwt' },
  secret: process.env.NEXTAUTH_SECRET || 'dev-secret-change-me',
  trustHost: true,
};

const handler = NextAuth(authOptions);
export { handler as GET, handler as POST };