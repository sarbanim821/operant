import { NextResponse } from 'next/server';
import { dbConnect } from '../../../lib/mongodb';
import User from '../../../models/User';
import bcrypt from 'bcryptjs';
import { randomInt } from 'crypto';
import { sendEmail } from '../../../lib/mailer';

const normalizeEmail = (value = '') => value.trim().toLowerCase();

export async function POST(req) {
  try {
    const { email, role, password } = await req.json();
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail || !role || !password) {
      return NextResponse.json({ error: 'Email, role and password are required' }, { status: 400 });
    }

    if (!['GenSec', 'Head'].includes(role)) {
      return NextResponse.json({ error: 'Invalid role requested' }, { status: 400 });
    }

    await dbConnect();

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
    }

    const otp = randomInt(100000, 999999).toString();
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await User.findByIdAndUpdate(user._id, {
      roleOtpHash: otpHash,
      roleOtpExpiresAt: expiresAt,
    });

    const subject = `Your ${role} login verification code`;
    const text = `Hello ${user.name},\n\nYour verification code is ${otp}. It expires in 10 minutes.\n\nUse it on the login screen to continue as ${role}.`;

    await sendEmail({
      to: user.email,
      subject,
      text,
    });

    return NextResponse.json({ message: 'Verification code sent to your email' });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
