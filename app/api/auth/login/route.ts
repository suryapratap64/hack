import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { User } from '@/lib/models/User';
import { comparePassword, signToken, setAuthCookie } from '@/lib/auth';

export async function POST(req: NextRequest) {
    try {
        await connectDB();
        const { email, password } = await req.json();

        if (!email || !password) {
            return NextResponse.json({ success: false, error: 'email and password are required' }, { status: 400 });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return NextResponse.json({ success: false, error: 'Invalid credentials' }, { status: 401 });
        }

        const valid = await comparePassword(password, user.password);
        if (!valid) {
            return NextResponse.json({ success: false, error: 'Invalid credentials' }, { status: 401 });
        }

        const token = signToken({ userId: user._id.toString(), email: user.email, role: user.role, name: user.name });
        const { name: cookieName, value, options } = setAuthCookie(token);

        const res = NextResponse.json({
            success: true,
            data: { id: user._id, name: user.name, email: user.email, role: user.role },
        });

        res.cookies.set(cookieName, value, options as Parameters<typeof res.cookies.set>[2]);
        return res;
    } catch (err) {
        console.error(err);
        return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
    }
}
