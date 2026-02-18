'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Author { _id: string; name: string; email: string; }

interface EditEntry {
    updatedBy: string;
    updatedByName: string;
    updatedAt: string;
    prev: { title: string; content: string };
    curr: { title: string; content: string };
}

interface Post {
    _id: string;
    title: string;
    content: string;
    authorId: string;
    author: Author | null;
    editHistory: EditEntry[];
    createdAt: string;
    updatedAt: string;
}

interface SessionUser {
    userId: string;
    name: string;
    email: string;
    role: 'user' | 'admin';
}

interface EditRequestItem {
    _id: string;
    requesterId: string;
    requesterName: string;
    postId: string;
    postTitle: string;
    postOwnerId: string;
    status: 'pending' | 'approved' | 'denied';
    createdAt: string;
}

interface EditRequests {
    incoming: EditRequestItem[];
    outgoing: EditRequestItem[];
}

type ModalMode = 'create' | 'edit' | null;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function timeAgo(iso: string): string {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
}

function formatFull(iso: string): string {
    return new Date(iso).toLocaleString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit',
    });
}

function av(name: string) { return name?.[0]?.toUpperCase() ?? '?'; }

// ─── Update List ──────────────────────────────────────────────────────────────

function UpdateList({ history, authorName, createdAt }: {
    history: EditEntry[];
    authorName: string;
    createdAt: string;
}) {
    // Newest first
    const reversed = [...history].reverse();

    return (
        <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-3">
                Updates · {history.length + 1}
            </p>

            <div className="space-y-2">
                {/* Edit entries — newest first */}
                {reversed.map((entry, idx) => (
                    <div key={idx} className="border border-gray-200 rounded-lg overflow-hidden text-xs">
                        {/* Header: who + when */}
                        <div className="flex items-center justify-between px-3 py-2 bg-gray-50 border-b border-gray-100">
                            <div className="flex items-center gap-2">
                                <span className="w-5 h-5 rounded-full bg-black flex items-center justify-center text-white text-[9px] font-bold shrink-0">
                                    {av(entry.updatedByName)}
                                </span>
                                <span className="font-semibold text-gray-800">{entry.updatedByName}</span>
                                <span className="font-mono text-gray-400 text-[10px]">#{entry.updatedBy.slice(-8)}</span>
                            </div>
                            <span className="text-gray-400 text-[10px]" title={formatFull(entry.updatedAt)}>
                                {timeAgo(entry.updatedAt)}
                            </span>
                        </div>

                        {/* Body: old → new for title and/or content */}
                        <div className="divide-y divide-gray-100">
                            {/* Title diff */}
                            {entry.prev.title !== entry.curr.title && (
                                <div className="px-3 py-2.5">
                                    <p className="text-[9px] text-gray-400 uppercase tracking-wider font-semibold mb-1.5">Title</p>
                                    <div className="flex gap-1.5 items-start mb-1">
                                        <span className="text-red-500 font-mono shrink-0 mt-px">−</span>
                                        <p className="text-gray-500 line-through leading-relaxed">{entry.prev.title}</p>
                                    </div>
                                    <div className="flex gap-1.5 items-start">
                                        <span className="text-green-600 font-mono shrink-0 mt-px">+</span>
                                        <p className="text-gray-800 leading-relaxed">{entry.curr.title}</p>
                                    </div>
                                </div>
                            )}

                            {/* Content diff */}
                            {entry.prev.content !== entry.curr.content && (
                                <div className="px-3 py-2.5">
                                    <p className="text-[9px] text-gray-400 uppercase tracking-wider font-semibold mb-1.5">Content</p>
                                    <div className="flex gap-1.5 items-start mb-1">
                                        <span className="text-red-500 font-mono shrink-0 mt-px">−</span>
                                        <p className="text-gray-500 line-through leading-relaxed">{entry.prev.content}</p>
                                    </div>
                                    <div className="flex gap-1.5 items-start">
                                        <span className="text-green-600 font-mono shrink-0 mt-px">+</span>
                                        <p className="text-gray-800 leading-relaxed">{entry.curr.content}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                ))}

                {/* Original creation — always at bottom */}
                <div className="border border-gray-200 rounded-lg overflow-hidden text-xs">
                    <div className="flex items-center justify-between px-3 py-2 bg-gray-50">
                        <div className="flex items-center gap-2">
                            <span className="w-5 h-5 rounded-full bg-gray-300 flex items-center justify-center text-gray-700 text-[9px] font-bold shrink-0">
                                {av(authorName)}
                            </span>
                            <span className="font-semibold text-gray-800">{authorName}</span>
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-gray-200 text-gray-500">created</span>
                        </div>
                        <span className="text-gray-400 text-[10px]" title={formatFull(createdAt)}>{timeAgo(createdAt)}</span>
                    </div>
                </div>
            </div>
        </div>
    );
}


// ─── Notification Bell ────────────────────────────────────────────────────────

function NotificationBell({ editRequests, onAction, onRefresh }: {
    editRequests: EditRequests;
    onAction: (msg: string, type?: 'success' | 'error') => void;
    onRefresh: () => void;
}) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);

    const pendingIncoming = editRequests.incoming.filter(r => r.status === 'pending');
    const approvedOutgoing = editRequests.outgoing.filter(r => r.status === 'approved');
    const badgeCount = pendingIncoming.length + approvedOutgoing.length;

    useEffect(() => {
        function handleClick(e: MouseEvent) {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        }
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    const handleAction = async (requestId: string, action: 'approve' | 'deny') => {
        try {
            const res = await fetch(`/api/edit-requests/${requestId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error);
            onAction(action === 'approve' ? 'Request approved.' : 'Request denied.');
            onRefresh();
        } catch (err: unknown) {
            onAction(err instanceof Error ? err.message : 'Action failed', 'error');
        }
    };

    return (
        <div className="relative" ref={ref}>
            <button
                onClick={() => setOpen(v => !v)}
                className="relative w-9 h-9 flex items-center justify-center rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors text-gray-600"
                title="Notifications"
            >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                {badgeCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-4 h-4 bg-black rounded-full text-[9px] font-bold text-white flex items-center justify-center">
                        {badgeCount > 9 ? '9+' : badgeCount}
                    </span>
                )}
            </button>

            {open && (
                <div className="absolute right-0 top-11 w-80 bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-gray-900">Notifications</h3>
                        <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-700 text-lg leading-none">✕</button>
                    </div>

                    <div className="max-h-96 overflow-y-auto divide-y divide-gray-100">
                        {editRequests.incoming.length > 0 && (
                            <div>
                                <p className="px-4 py-2 text-[10px] font-semibold text-gray-400 uppercase tracking-wider bg-gray-50">
                                    Edit Requests for Your Posts
                                </p>
                                {editRequests.incoming.map(r => (
                                    <div key={r._id} className="px-4 py-3 hover:bg-gray-50 transition-colors">
                                        <div className="flex items-start gap-2 mb-2">
                                            <div className="w-6 h-6 rounded-full bg-black flex items-center justify-center text-white text-[10px] font-bold shrink-0 mt-0.5">
                                                {av(r.requesterName)}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-xs text-gray-700">
                                                    <span className="font-semibold">{r.requesterName}</span>
                                                    <span className="text-gray-400"> wants to edit </span>
                                                    <span className="font-semibold">"{r.postTitle}"</span>
                                                </p>
                                                <p className="text-[10px] text-gray-400 mt-0.5">{timeAgo(r.createdAt)}</p>
                                            </div>
                                        </div>
                                        {r.status === 'pending' ? (
                                            <div className="flex gap-2 ml-8">
                                                <button onClick={() => handleAction(r._id, 'approve')}
                                                    className="flex-1 text-[11px] py-1.5 rounded-md bg-black text-white hover:bg-gray-800 transition-colors font-medium">
                                                    Approve
                                                </button>
                                                <button onClick={() => handleAction(r._id, 'deny')}
                                                    className="flex-1 text-[11px] py-1.5 rounded-md border border-gray-300 text-gray-600 hover:bg-gray-100 transition-colors font-medium">
                                                    Deny
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="ml-8">
                                                <span className={`text-[11px] font-medium px-2 py-0.5 rounded ${r.status === 'approved' ? 'bg-gray-100 text-gray-700' : 'bg-gray-100 text-gray-500 line-through'}`}>
                                                    {r.status === 'approved' ? 'Approved' : 'Denied'}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        {editRequests.outgoing.length > 0 && (
                            <div>
                                <p className="px-4 py-2 text-[10px] font-semibold text-gray-400 uppercase tracking-wider bg-gray-50">
                                    Your Edit Requests
                                </p>
                                {editRequests.outgoing.map(r => (
                                    <div key={r._id} className="px-4 py-3 hover:bg-gray-50 transition-colors">
                                        <p className="text-xs text-gray-700 font-semibold mb-1">"{r.postTitle}"</p>
                                        <div className="flex items-center justify-between">
                                            <span className={`text-[11px] font-medium px-2 py-0.5 rounded border ${r.status === 'approved' ? 'border-black text-black bg-white' :
                                                r.status === 'denied' ? 'border-gray-300 text-gray-400 bg-gray-50' :
                                                    'border-gray-300 text-gray-500 bg-gray-50'
                                                }`}>
                                                {r.status === 'approved' ? 'Approved — edit now' :
                                                    r.status === 'denied' ? 'Denied' : 'Pending approval'}
                                            </span>
                                            <span className="text-[10px] text-gray-400">{timeAgo(r.createdAt)}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {editRequests.incoming.length === 0 && editRequests.outgoing.length === 0 && (
                            <div className="px-4 py-10 text-center text-gray-400 text-sm">
                                <p className="text-2xl mb-2">🔕</p>
                                <p>No notifications</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function PostsPage() {
    const router = useRouter();
    const [posts, setPosts] = useState<Post[]>([]);
    const [session, setSession] = useState<SessionUser | null>(null);
    const [editRequests, setEditRequests] = useState<EditRequests>({ incoming: [], outgoing: [] });
    const [loading, setLoading] = useState(true);
    const [modalMode, setModalMode] = useState<ModalMode>(null);
    const [selectedPost, setSelectedPost] = useState<Post | null>(null);
    const [form, setForm] = useState({ title: '', content: '' });
    const [saving, setSaving] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
    const [requestingPostId, setRequestingPostId] = useState<string | null>(null);
    const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

    const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 4000);
    };

    const fetchSession = useCallback(async () => {
        try {
            const res = await fetch('/api/auth/me');
            if (res.ok) setSession((await res.json()).data);
            else setSession(null);
        } catch { setSession(null); }
    }, []);

    const fetchPosts = useCallback(async () => {
        try {
            const res = await fetch('/api/posts', { cache: 'no-store' });
            setPosts((await res.json()).data ?? []);
        } catch { showToast('Failed to load posts', 'error'); }
    }, []);

    const fetchEditRequests = useCallback(async () => {
        try {
            const res = await fetch('/api/edit-requests');
            if (res.ok) setEditRequests((await res.json()).data);
        } catch { /* silent */ }
    }, []);

    useEffect(() => {
        Promise.all([fetchSession(), fetchPosts()]).finally(() => setLoading(false));
    }, [fetchSession, fetchPosts]);

    useEffect(() => {
        if (session) fetchEditRequests();
        else setEditRequests({ incoming: [], outgoing: [] });
    }, [session, fetchEditRequests]);

    const handleLogout = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        setSession(null);
        setEditRequests({ incoming: [], outgoing: [] });
        router.refresh();
        showToast('Logged out');
    };

    const openCreate = () => {
        if (!session) { router.push('/login'); return; }
        setForm({ title: '', content: '' });
        setSelectedPost(null);
        setModalMode('create');
    };

    const openEdit = (post: Post) => {
        setForm({ title: post.title, content: post.content });
        setSelectedPost(post);
        setModalMode('edit');
    };

    const closeModal = () => { setModalMode(null); setSelectedPost(null); };

    const handleSave = async () => {
        if (!form.title.trim() || !form.content.trim()) {
            showToast('Title and content are required', 'error'); return;
        }
        setSaving(true);
        try {
            if (modalMode === 'create') {
                const res = await fetch('/api/posts', {
                    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
                });
                if (!res.ok) throw new Error((await res.json()).error);
                closeModal();
                await fetchPosts();
                showToast('Post created.');
            } else if (modalMode === 'edit' && selectedPost) {
                const res = await fetch(`/api/posts/${selectedPost._id}`, {
                    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form),
                });
                if (!res.ok) throw new Error((await res.json()).error);
                closeModal();
                await fetchPosts();
                showToast('Post updated.');
            }
        } catch (err: unknown) {
            showToast(err instanceof Error ? err.message : 'Something went wrong', 'error');
        } finally { setSaving(false); }
    };

    const handleDelete = async (id: string) => {
        try {
            const res = await fetch(`/api/posts/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error((await res.json()).error);
            showToast('Post deleted.');
            setDeleteConfirm(null); fetchPosts();
        } catch (err: unknown) {
            showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
        }
    };

    const handleRequestEdit = async (postId: string) => {
        setRequestingPostId(postId);
        try {
            const res = await fetch('/api/edit-requests', {
                method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ postId }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error);
            showToast('Edit request sent. Waiting for owner approval.');
            fetchEditRequests();
        } catch (err: unknown) {
            showToast(err instanceof Error ? err.message : 'Request failed', 'error');
        } finally { setRequestingPostId(null); }
    };

    const getEditButtonState = (post: Post): 'author' | 'approved' | 'pending' | 'denied' | 'none' => {
        if (!session) return 'none';
        if (session.userId === post.authorId) return 'author';
        const req = editRequests.outgoing.find(r => r.postId === post._id);
        if (!req) return 'none';
        return req.status as 'approved' | 'pending' | 'denied';
    };

    return (
        <div className="min-h-screen bg-white text-gray-900 font-sans">

            {/* ── Toast ── */}
            {toast && (
                <div className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-lg shadow-lg text-sm font-medium border ${toast.type === 'success'
                    ? 'bg-white border-gray-200 text-gray-800'
                    : 'bg-black border-black text-white'
                    }`}>
                    {toast.msg}
                </div>
            )}

            {/* ── Header ── */}
            <header className="border-b border-gray-200 bg-white sticky top-0 z-30">
                <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <Link href="/" className="text-lg font-bold text-black tracking-tight">Posts</Link>
                        <span className="text-gray-400 text-sm">{posts.length} post{posts.length !== 1 ? 's' : ''}</span>
                    </div>

                    <div className="flex items-center gap-3">
                        {session ? (
                            <>
                                <span className="hidden sm:block text-sm text-gray-600">{session.name}</span>
                                <NotificationBell
                                    editRequests={editRequests}
                                    onAction={(msg, type) => showToast(msg, type)}
                                    onRefresh={() => { fetchEditRequests(); fetchPosts(); }}
                                />
                                <button
                                    onClick={openCreate}
                                    className="bg-black text-white text-sm px-4 py-2 rounded-lg hover:bg-gray-800 active:scale-95 transition-all font-medium"
                                >
                                    + New Post
                                </button>
                                <button onClick={handleLogout} className="text-sm text-gray-500 hover:text-gray-900 transition-colors px-2 py-2">
                                    Logout
                                </button>
                            </>
                        ) : (
                            <div className="flex items-center gap-2">
                                <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900 px-3 py-2 transition-colors">Login</Link>
                                <Link href="/signup" className="bg-black text-white text-sm px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors font-medium">Sign Up</Link>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* ── Main ── */}
            <main className="max-w-4xl mx-auto px-6 py-10">
                {!session && (
                    <div className="mb-8 border border-gray-200 rounded-lg px-5 py-4 bg-gray-50">
                        <p className="text-sm text-gray-600">
                            Posts are public.{' '}
                            <Link href="/login" className="text-black font-medium underline underline-offset-2">Login</Link> to create or edit posts.
                        </p>
                    </div>
                )}

                {loading ? (
                    <div className="flex items-center justify-center h-64">
                        <div className="w-8 h-8 border-2 border-gray-900 border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : posts.length === 0 ? (
                    <div className="text-center py-24 text-gray-400">
                        <p className="text-4xl mb-4">○</p>
                        <p>No posts yet. {session ? 'Create the first one.' : 'Login to create one.'}</p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {posts.map((post) => {
                            const editState = getEditButtonState(post);
                            return (
                                <article key={post._id} className="bg-white border border-gray-200 rounded-xl">
                                    <div className="px-6 py-5">
                                        {/* Title + actions */}
                                        <div className="flex items-start justify-between gap-4 mb-2">
                                            <h2 className="font-semibold text-gray-900 text-base leading-snug">{post.title}</h2>

                                            {session && (
                                                <div className="flex gap-2 shrink-0 flex-wrap justify-end">
                                                    {/* Edit button states */}
                                                    {editState === 'author' || editState === 'approved' ? (
                                                        <button
                                                            onClick={() => openEdit(post)}
                                                            className="text-xs px-3 py-1.5 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-100 hover:border-gray-400 transition-colors font-medium"
                                                        >
                                                            {editState === 'approved' ? 'Edit (Approved)' : 'Edit'}
                                                        </button>
                                                    ) : editState === 'pending' ? (
                                                        <button disabled className="text-xs px-3 py-1.5 rounded-md border border-gray-200 text-gray-400 cursor-not-allowed font-medium">
                                                            Pending…
                                                        </button>
                                                    ) : editState === 'denied' ? (
                                                        <button disabled className="text-xs px-3 py-1.5 rounded-md border border-gray-200 text-gray-400 cursor-not-allowed font-medium line-through">
                                                            Denied
                                                        </button>
                                                    ) : (
                                                        <button
                                                            onClick={() => handleRequestEdit(post._id)}
                                                            disabled={requestingPostId === post._id}
                                                            className="text-xs px-3 py-1.5 rounded-md border border-gray-300 text-gray-700 hover:bg-gray-100 transition-colors font-medium disabled:opacity-40"
                                                        >
                                                            {requestingPostId === post._id ? '…' : 'Request Edit'}
                                                        </button>
                                                    )}

                                                    {session.userId === post.authorId && (
                                                        <button
                                                            onClick={() => setDeleteConfirm(post._id)}
                                                            className="text-xs px-3 py-1.5 rounded-md border border-gray-200 text-gray-400 hover:border-red-300 hover:text-red-500 transition-colors font-medium"
                                                        >
                                                            Delete
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {/* Content */}
                                        <p className="text-gray-600 text-sm leading-relaxed mb-4">{post.content}</p>

                                        {/* Meta */}
                                        <div className="flex items-center justify-between text-xs text-gray-400 flex-wrap gap-2">
                                            <div className="flex items-center gap-2">
                                                <span className="w-5 h-5 rounded-full bg-gray-900 flex items-center justify-center text-white text-[10px] font-bold">{av(post.author?.name ?? '?')}</span>
                                                <span className="text-gray-600 font-medium">{post.author?.name ?? 'Unknown'}</span>
                                                <span className="font-mono text-gray-300">·{post.authorId.slice(-8)}</span>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span title={formatFull(post.createdAt)}>Created {timeAgo(post.createdAt)}</span>
                                                {post.editHistory?.length > 0 && (
                                                    <span title={formatFull(post.updatedAt)}>· Edited {timeAgo(post.updatedAt)}</span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Updates list */}
                                        <UpdateList
                                            history={post.editHistory ?? []}
                                            authorName={post.author?.name ?? 'Unknown'}
                                            createdAt={post.createdAt}
                                        />
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </main>

            {/* ── Create / Edit Modal ── */}
            {modalMode && (
                <div className="fixed inset-0 z-40 bg-black/30 flex items-center justify-center p-4" onClick={closeModal}>
                    <div className="bg-white border border-gray-200 rounded-xl w-full max-w-lg shadow-2xl" onClick={e => e.stopPropagation()}>
                        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                            <h2 className="text-base font-semibold text-gray-900">{modalMode === 'create' ? 'New Post' : 'Edit Post'}</h2>
                            <button onClick={closeModal} className="text-gray-400 hover:text-gray-700 text-xl leading-none">✕</button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1.5">Title</label>
                                <input type="text" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
                                    placeholder="Post title"
                                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-gray-900 transition-colors" />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-500 mb-1.5">Content</label>
                                <textarea value={form.content} onChange={e => setForm({ ...form, content: e.target.value })}
                                    placeholder="Write your post…" rows={6}
                                    className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-gray-900 transition-colors resize-none" />
                            </div>
                        </div>
                        <div className="px-6 py-4 border-t border-gray-100 flex gap-3 justify-end">
                            <button onClick={closeModal} className="px-4 py-2 rounded-lg text-sm text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors">Cancel</button>
                            <button onClick={handleSave} disabled={saving}
                                className="px-5 py-2 rounded-lg text-sm font-semibold bg-black text-white hover:bg-gray-800 disabled:opacity-40 transition-colors active:scale-95">
                                {saving ? 'Saving…' : modalMode === 'create' ? 'Publish' : 'Save'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Delete Confirm ── */}
            {deleteConfirm && (
                <div className="fixed inset-0 z-50 bg-black/30 flex items-center justify-center p-4" onClick={() => setDeleteConfirm(null)}>
                    <div className="bg-white border border-gray-200 rounded-xl w-full max-w-sm p-6 shadow-2xl" onClick={e => e.stopPropagation()}>
                        <h3 className="text-base font-semibold text-gray-900 mb-1">Delete this post?</h3>
                        <p className="text-sm text-gray-500 mb-6">This cannot be undone.</p>
                        <div className="flex gap-3 justify-end">
                            <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 rounded-lg text-sm text-gray-500 hover:bg-gray-100 transition-colors">Cancel</button>
                            <button onClick={() => handleDelete(deleteConfirm)} className="px-4 py-2 rounded-lg text-sm font-semibold bg-black text-white hover:bg-gray-800 transition-colors">Delete</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
