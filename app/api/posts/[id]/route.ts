import { NextRequest, NextResponse } from 'next/server';
import { Types } from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import { Post } from '@/lib/models/Post';
import { User } from '@/lib/models/User';
import { EditRequest } from '@/lib/models/EditRequest';
import { getSessionUser } from '@/lib/auth';

type Params = { params: Promise<{ id: string }> };

// GET /api/posts/[id]  – public
export async function GET(_req: NextRequest, { params }: Params) {
    const { id } = await params;
    try {
        await connectDB();
        const post = await Post.findById(id).lean();
        if (!post) return NextResponse.json({ success: false, error: 'Post not found' }, { status: 404 });

        const author = await User.findById(post.authorId).select('name email').lean();
        return NextResponse.json({
            success: true,
            data: { ...post, _id: post._id.toString(), authorId: post.authorId.toString(), author },
        });
    } catch {
        return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
    }
}

// PUT /api/posts/[id]  – requires login; must be author OR have an approved edit request
export async function PUT(req: NextRequest, { params }: Params) {
    const { id } = await params;
    try {
        const session = await getSessionUser();
        if (!session) return NextResponse.json({ success: false, error: 'Login required' }, { status: 401 });

        await connectDB();
        const { title, content } = await req.json();

        // Fetch current state before updating (to record prev snapshot)
        const existing = await Post.findById(id);
        if (!existing) return NextResponse.json({ success: false, error: 'Post not found' }, { status: 404 });

        const isAuthor = existing.authorId.toString() === session.userId;

        if (!isAuthor) {
            // Check for an approved edit request
            const approved = await EditRequest.findOne({
                requesterId: new Types.ObjectId(session.userId),
                postId: new Types.ObjectId(id),
                status: 'approved',
            });
            if (!approved) {
                return NextResponse.json(
                    { success: false, error: 'You need approval from the post owner to edit this post' },
                    { status: 403 }
                );
            }
        }

        const newTitle = title ?? existing.title;
        const newContent = content ?? existing.content;

        // Push edit history entry — store updatedBy as ObjectId so lookup works
        const historyEntry = {
            updatedBy: new Types.ObjectId(session.userId),
            updatedAt: new Date(),
            prev: { title: existing.title, content: existing.content },
            curr: { title: newTitle, content: newContent },
        };

        const post = await Post.findByIdAndUpdate(
            id,
            {
                title: newTitle,
                content: newContent,
                $push: { editHistory: historyEntry },
            },
            { new: true }
        );

        return NextResponse.json({
            success: true,
            data: { ...post!.toObject(), _id: post!._id.toString(), authorId: post!.authorId.toString() },
        });
    } catch {
        return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
    }
}

// DELETE /api/posts/[id]  – requires login + must be the post's author
export async function DELETE(_req: NextRequest, { params }: Params) {
    const { id } = await params;
    try {
        const session = await getSessionUser();
        if (!session) return NextResponse.json({ success: false, error: 'Login required' }, { status: 401 });

        await connectDB();
        const post = await Post.findById(id);
        if (!post) return NextResponse.json({ success: false, error: 'Post not found' }, { status: 404 });

        if (post.authorId.toString() !== session.userId) {
            return NextResponse.json({ success: false, error: 'You can only delete your own posts' }, { status: 403 });
        }

        await Post.findByIdAndDelete(id);
        return NextResponse.json({ success: true, message: 'Post deleted successfully' });
    } catch {
        return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
    }
}
