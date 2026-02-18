import { NextRequest, NextResponse } from 'next/server';
import { Types } from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import { EditRequest } from '@/lib/models/EditRequest';
import { getSessionUser } from '@/lib/auth';

type Params = { params: Promise<{ id: string }> };

// PATCH /api/edit-requests/[id] — owner approves or denies a request
export async function PATCH(req: NextRequest, { params }: Params) {
    const { id } = await params;
    try {
        const session = await getSessionUser();
        if (!session) return NextResponse.json({ success: false, error: 'Login required' }, { status: 401 });

        await connectDB();
        const { action } = await req.json(); // 'approve' | 'deny'
        if (!['approve', 'deny'].includes(action)) {
            return NextResponse.json({ success: false, error: 'action must be approve or deny' }, { status: 400 });
        }

        const request = await EditRequest.findById(id);
        if (!request) return NextResponse.json({ success: false, error: 'Request not found' }, { status: 404 });

        // Only the post owner can approve/deny
        if (request.postOwnerId.toString() !== session.userId) {
            return NextResponse.json({ success: false, error: 'Only the post owner can approve/deny' }, { status: 403 });
        }

        if (request.status !== 'pending') {
            return NextResponse.json({ success: false, error: `Request is already ${request.status}` }, { status: 409 });
        }

        request.status = action === 'approve' ? 'approved' : 'denied';
        await request.save();

        return NextResponse.json({ success: true, data: { _id: request._id.toString(), status: request.status } });
    } catch (err) {
        console.error(err);
        return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
    }
}
