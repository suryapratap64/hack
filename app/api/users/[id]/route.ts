import { NextRequest, NextResponse } from 'next/server';
import { getUserById, updateUser, deleteUser } from '@/lib/store';
import { UpdateUserDto } from '@/lib/models';

type Params = { params: Promise<{ id: string }> };

// GET /api/users/[id]  – get a single user
export async function GET(_req: NextRequest, { params }: Params) {
    const { id } = await params;
    const user = getUserById(id);
    if (!user) {
        return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: user });
}

// PUT /api/users/[id]  – update a user
export async function PUT(req: NextRequest, { params }: Params) {
    const { id } = await params;
    try {
        const body: UpdateUserDto = await req.json();
        const updated = updateUser(id, body);
        if (!updated) {
            return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
        }
        return NextResponse.json({ success: true, data: updated });
    } catch {
        return NextResponse.json({ success: false, error: 'Invalid JSON body' }, { status: 400 });
    }
}

// DELETE /api/users/[id]  – delete a user
export async function DELETE(_req: NextRequest, { params }: Params) {
    const { id } = await params;
    const deleted = deleteUser(id);
    if (!deleted) {
        return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, message: 'User deleted successfully' });
}
