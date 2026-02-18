import { NextRequest, NextResponse } from 'next/server';
import { Types } from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import { EditRequest } from '@/lib/models/EditRequest';
import { Post } from '@/lib/models/Post';
import { User } from '@/lib/models/User';
import { getSessionUser } from '@/lib/auth';

// POST /api/edit-requests — requester asks for permission to edit a post
export async function POST(req: NextRequest) {
    try {
        const session = await getSessionUser();
        if (!session) return NextResponse.json({ success: false, error: 'Login required' }, { status: 401 });

        await connectDB();
        const { postId } = await req.json();
        if (!postId) return NextResponse.json({ success: false, error: 'postId required' }, { status: 400 });

        const post = await Post.findById(postId);
        if (!post) return NextResponse.json({ success: false, error: 'Post not found' }, { status: 404 });

        // Author doesn't need approval
        if (post.authorId.toString() === session.userId) {
            return NextResponse.json({ success: false, error: 'You are the author — no approval needed' }, { status: 400 });
        }

        // Check for existing active request
        const existing = await EditRequest.findOne({
            requesterId: new Types.ObjectId(session.userId),
            postId: new Types.ObjectId(postId),
            status: { $in: ['pending', 'approved'] },
        });
        if (existing) {
            return NextResponse.json({ success: false, error: `Request already ${existing.status}` }, { status: 409 });
        }

        const request = await EditRequest.create({
            requesterId: new Types.ObjectId(session.userId),
            postId: new Types.ObjectId(postId),
            postOwnerId: post.authorId,
        });

        return NextResponse.json({ success: true, data: request }, { status: 201 });
    } catch (err) {
        console.error(err);
        return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
    }
}

// GET /api/edit-requests — returns requests relevant to the logged-in user
// As owner: incoming requests (pending) — to show in notification bell
// As requester: outgoing requests — to know edit permission status
export async function GET() {
    try {
        const session = await getSessionUser();
        if (!session) return NextResponse.json({ success: false, error: 'Login required' }, { status: 401 });

        await connectDB();
        const uid = new Types.ObjectId(session.userId);

        // Requests where I am the owner (incoming)
        const incoming = await EditRequest.find({ postOwnerId: uid })
            .sort({ createdAt: -1 })
            .lean();

        // Requests where I am the requester (outgoing)
        const outgoing = await EditRequest.find({ requesterId: uid })
            .sort({ createdAt: -1 })
            .lean();

        // Collect all user + post IDs to enrich
        const userIds = new Set<string>();
        const postIds = new Set<string>();
        [...incoming, ...outgoing].forEach((r) => {
            userIds.add(r.requesterId.toString());
            userIds.add(r.postOwnerId.toString());
            postIds.add(r.postId.toString());
        });

        const [users, posts] = await Promise.all([
            User.find({ _id: { $in: [...userIds] } }).select('name email').lean(),
            Post.find({ _id: { $in: [...postIds] } }).select('title').lean(),
        ]);

        const userMap = Object.fromEntries(users.map((u) => [u._id.toString(), u]));
        const postMap = Object.fromEntries(posts.map((p) => [p._id.toString(), p]));

        const enrich = (r: typeof incoming[0]) => ({
            _id: r._id.toString(),
            requesterId: r.requesterId.toString(),
            requesterName: userMap[r.requesterId.toString()]?.name ?? 'Unknown',
            postId: r.postId.toString(),
            postTitle: postMap[r.postId.toString()]?.title ?? 'Unknown post',
            postOwnerId: r.postOwnerId.toString(),
            status: r.status,
            createdAt: r.createdAt,
            updatedAt: r.updatedAt,
        });

        return NextResponse.json({
            success: true,
            data: {
                incoming: incoming.map(enrich),
                outgoing: outgoing.map(enrich),
            },
        });
    } catch (err) {
        console.error(err);
        return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
    }
}
