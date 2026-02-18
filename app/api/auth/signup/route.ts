import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { User } from '@/lib/models/User';
import { hashPassword, signToken, setAuthCookie } from '@/lib/auth';

export async function POST(req: NextRequest) {
    try {
        await connectDB();
        const { name, email, password, role } = await req.json();

        if (!name || !email || !password) {
            return NextResponse.json({ success: false, error: 'name, email and password are required' }, { status: 400 });
        }

        const existing = await User.findOne({ email });
        if (existing) {
            return NextResponse.json({ success: false, error: 'Email already registered' }, { status: 409 });
        }

        const hashed = await hashPassword(password);
        // Allow setting role=admin only if explicitly passed (for dev/testing)
        const userRole = role === 'admin' ? 'admin' : 'user';
        const user = await User.create({ name, email, password: hashed, role: userRole });

        const token = signToken({ userId: user._id.toString(), email: user.email, role: user.role, name: user.name });
        const { name: cookieName, value, options } = setAuthCookie(token);

        const res = NextResponse.json({
            success: true,
            data: { id: user._id, name: user.name, email: user.email, role: user.role },
        }, { status: 201 });

        res.cookies.set(cookieName, value, options as Parameters<typeof res.cookies.set>[2]);
        return res;
    } catch (err) {
        console.error(err);
        return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
    }
}
