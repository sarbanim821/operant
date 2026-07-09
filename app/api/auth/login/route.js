import { NextResponse } from 'next/server';
import { dbConnect} from '../../../lib/mongodb';
import User from '../../../models/User';
import bcrypt from 'bcryptjs';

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

export async function POST(req) {
  try {
    const { email, password } = await req.json();
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    await dbConnect();

    const user = await findUserByEmail(normalizedEmail);
    if (!user) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    const isMatch = await verifyPassword(user, password);
    if (!isMatch) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    if (!user.passwordHash && typeof user.password === 'string' && user.password) {
      const passwordHash = await bcrypt.hash(password, 10);
      await User.findByIdAndUpdate(user._id, { passwordHash, $unset: { password: 1 } });
    }

    return NextResponse.json({
      message: 'Login successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      }
    });

  } catch (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}
