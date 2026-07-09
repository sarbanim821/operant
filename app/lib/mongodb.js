import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI;

let cached = global.mongoose || { conn: null, promise: null };
global.mongoose = cached;

export async function dbConnect() {
  if (!MONGODB_URI) {
    throw new Error('Please add your Mongo URI to environment variables');
  }
  if (cached.conn) return cached.conn;
  cached.promise = mongoose.connect(MONGODB_URI);
  cached.conn = await cached.promise;
  return cached.conn;
}

export default dbConnect;

export function getMongoUri() {
  return process.env.MONGODB_URI || '';
}
