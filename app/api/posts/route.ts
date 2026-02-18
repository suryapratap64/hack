import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { Post } from '@/lib/models/Post';
import { User } from '@/lib/models/User';
import { getSessionUser } from '@/lib/auth';

// GET /api/posts  – public, list all posts with author info + edit history
export async function GET() {
    try {
        await connectDB();
        const posts = await Post.find().sort({ createdAt: -1 }).lean();

        // Collect all unique user IDs (authors + history updaters)
        // updatedBy may be stored as ObjectId or as a plain string — handle both
        const allUserIds = new Set<string>();
        posts.forEach((p) => {
            allUserIds.add(p.authorId.toString());
            (p.editHistory ?? []).forEach((h: { updatedBy: unknown }) => {
                if (h.updatedBy) allUserIds.add(String(h.updatedBy));
            });
        });

        const users = await User.find({ _id: { $in: [...allUserIds] } }).select('name email').lean();
        const userMap = Object.fromEntries(users.map((u) => [u._id.toString(), u]));

        const enriched = posts.map((p) => ({
            ...p,
            _id: p._id.toString(),
            authorId: p.authorId.toString(),
            author: userMap[p.authorId.toString()] ?? null,
            editHistory: (p.editHistory ?? []).map((h: {
                updatedBy: unknown;
                updatedAt: Date;
                prev: { title: string; content: string };
                curr: { title: string; content: string };
            }) => {
                const uid = String(h.updatedBy);
                return {
                    updatedBy: uid,
                    updatedByName: userMap[uid]?.name ?? 'Unknown',
                    updatedAt: h.updatedAt,
                    prev: h.prev,
                    curr: h.curr,
                };
            }),
        }));

        return NextResponse.json({ success: true, data: enriched });
    } catch (err) {
        console.error(err);
        return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
    }
}

// POST /api/posts  – requires login
export async function POST(req: NextRequest) {
    try {
        const session = await getSessionUser();
        if (!session) {
            return NextResponse.json({ success: false, error: 'Login required' }, { status: 401 });
        }

        await connectDB();
        const { title, content } = await req.json();

        if (!title || !content) {
            return NextResponse.json({ success: false, error: 'title and content are required' }, { status: 400 });
        }

        const post = await Post.create({ title, content, authorId: session.userId });
        return NextResponse.json({ success: true, data: { ...post.toObject(), _id: post._id.toString() } }, { status: 201 });
    } catch (err) {
        console.error(err);
        return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
    }
}
