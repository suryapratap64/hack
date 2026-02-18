import { NextRequest, NextResponse } from 'next/server';
import { getUsers, createUser } from '@/lib/store';
import { CreateUserDto } from '@/lib/models';

// GET /api/users  – list all users
export async function GET() {
    const users = getUsers();
    return NextResponse.json({ success: true, data: users });
}

// POST /api/users  – create a new user
export async function POST(req: NextRequest) {
    try {
        const body: CreateUserDto = await req.json();

        if (!body.name || !body.email) {
            return NextResponse.json(
                { success: false, error: 'name and email are required' },
                { status: 400 }
            );
        }

        const user = createUser({ name: body.name, email: body.email });
        return NextResponse.json({ success: true, data: user }, { status: 201 });
    } catch {
        return NextResponse.json(
            { success: false, error: 'Invalid JSON body' },
            { status: 400 }
        );
    }
}
