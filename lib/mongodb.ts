import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI!;

if (!MONGODB_URI) {
    throw new Error('Please define MONGODB_URI in .env');
}

// Cache connection across hot reloads in dev
const globalWithMongoose = global as typeof globalThis & {
    _mongooseConn: typeof mongoose | null;
    _mongoosePromise: Promise<typeof mongoose> | null;
};

let cached = globalWithMongoose._mongooseConn;
let cachedPromise = globalWithMongoose._mongoosePromise;

export async function connectDB() {
    if (cached) return cached;

    if (!cachedPromise) {
        cachedPromise = mongoose.connect(MONGODB_URI, {
            bufferCommands: false,
        });
    }

    cached = await cachedPromise;
    globalWithMongoose._mongooseConn = cached;
    globalWithMongoose._mongoosePromise = cachedPromise;
    return cached;
}
