export const dynamic = 'force-dynamic';
import { dbConnect } from '@/app/lib/mongodb';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    await dbConnect();
    
    return NextResponse.json({ status: 'Connected successfully to MongoDB Atlas! 🚀' });
    
    return NextResponse.json({ status: "Connected successfully to MongoDB Atlas! 🚀" });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}