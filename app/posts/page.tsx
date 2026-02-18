'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Author {
    _id: string;
    name: string;
    email: string;
}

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

function avatar(name: string) {
    return name?.[0]?.toUpperCase() ?? '?';
}

// ─── Sub-components ───────────────────────────────────────────────────────────

/** A single commit row in the history timeline */
function CommitRow({ entry, index, total }: { entry: EditEntry; index: number; total: number }) {
    const [expanded, setExpanded] = useState(false);
    const titleChanged = entry.prev.title !== entry.curr.title;
    const contentChanged = entry.prev.content !== entry.curr.content;
    const changedFields = [titleChanged && 'title', contentChanged && 'content'].filter(Boolean);

    return (
        <li className="relative flex gap-3">
            {/* Vertical line */}
            {index < total - 1 && (
                <div className="absolute left-[13px] top-7 bottom-0 w-px bg-white/5" />
            )}

            {/* Avatar dot */}
            <div className="flex-shrink-0 w-7 h-7 rounded-full bg-violet-600/80 border border-violet-500/40 flex items-center justify-center text-white text-[10px] font-bold z-10">
                {avatar(entry.updatedByName)}
            </div>

            {/* Commit card */}
            <div className="flex-1 mb-3">
                <button
                    onClick={() => setExpanded((v) => !v)}
                    className="w-full text-left bg-slate-800/50 hover:bg-slate-800/80 border border-white/5 hover:border-white/10 rounded-xl px-3 py-2.5 transition-all group"
                >
                    {/* Header */}
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 min-w-0">
                            <span className="text-slate-200 text-xs font-medium truncate">{entry.updatedByName}</span>
                            <span className="text-slate-600 font-mono text-[10px] shrink-0">#{entry.updatedBy.slice(-6)}</span>
                            <span className="text-slate-600 text-[10px]">edited</span>
                            <div className="flex gap-1">
                                {changedFields.map((f) => (
                                    <span key={f as string} className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/20">
                                        {f as string}
                                    </span>
                                ))}
                            </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <span className="text-slate-600 text-[10px]" title={formatFull(entry.updatedAt)}>
                                {timeAgo(entry.updatedAt)}
                            </span>
                            <span className={`text-slate-500 text-[10px] transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}>▾</span>
                        </div>
                    </div>
                </button>

                {/* Expanded diff */}
                {expanded && (
                    <div className="mt-1.5 bg-slate-900/80 border border-white/5 rounded-xl overflow-hidden text-xs">
                        {/* Full timestamp */}
                        <div className="px-3 py-2 border-b border-white/5 text-slate-500 text-[10px] font-mono">
                            {formatFull(entry.updatedAt)} · by {entry.updatedByName} ({entry.updatedBy})
                        </div>

                        {titleChanged && (
                            <div className="px-3 py-2.5 border-b border-white/5">
                                <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1.5 font-semibold">Title</p>
                                <div className="space-y-1">
                                    <div className="flex gap-2 items-start">
                                        <span className="text-red-500 font-mono text-[11px] shrink-0 mt-0.5">−</span>
                                        <p className="text-red-400/90 line-through leading-relaxed">{entry.prev.title}</p>
                                    </div>
                                    <div className="flex gap-2 items-start">
                                        <span className="text-emerald-500 font-mono text-[11px] shrink-0 mt-0.5">+</span>
                                        <p className="text-emerald-400/90 leading-relaxed">{entry.curr.title}</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {contentChanged && (
                            <div className="px-3 py-2.5">
                                <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1.5 font-semibold">Content</p>
                                <div className="space-y-1">
                                    <div className="flex gap-2 items-start">
                                        <span className="text-red-500 font-mono text-[11px] shrink-0 mt-0.5">−</span>
                                        <p className="text-red-400/90 line-through leading-relaxed line-clamp-4">{entry.prev.content}</p>
                                    </div>
                                    <div className="flex gap-2 items-start">
                                        <span className="text-emerald-500 font-mono text-[11px] shrink-0 mt-0.5">+</span>
                                        <p className="text-emerald-400/90 leading-relaxed line-clamp-4">{entry.curr.content}</p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </li>
    );
}

/** The full commits timeline for a post */
function CommitsTimeline({ history, authorName, createdAt }: {
    history: EditEntry[];
    authorName: string;
    createdAt: string;
}) {
    // Show newest first
    const reversed = [...history].reverse();

    return (
        <div className="mt-4 pt-4 border-t border-white/5">
            <div className="flex items-center justify-between mb-3">
                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
                    Commits · {history.length + 1}
                </p>
            </div>

            <ol className="space-y-0">
                {/* Edit commits (newest first) */}
                {reversed.map((entry, idx) => (
                    <CommitRow key={idx} entry={entry} index={idx} total={reversed.length + 1} />
                ))}

                {/* Initial creation commit */}
                <li className="relative flex gap-3">
                    <div className="flex-shrink-0 w-7 h-7 rounded-full bg-indigo-600/80 border border-indigo-500/40 flex items-center justify-center text-white text-[10px] font-bold z-10">
                        {avatar(authorName)}
                    </div>
                    <div className="flex-1 mb-1">
                        <div className="bg-slate-800/30 border border-white/5 rounded-xl px-3 py-2.5">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                <div className="flex items-center gap-2">
                                    <span className="text-slate-300 text-xs font-medium">{authorName}</span>
                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-indigo-500/15 text-indigo-400 border border-indigo-500/20">
                                        created
                                    </span>
                                </div>
                                <span className="text-slate-600 text-[10px]" title={formatFull(createdAt)}>
                                    {timeAgo(createdAt)}
                                </span>
                            </div>
                        </div>
                    </div>
                </li>
            </ol>
        </div>
    );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function PostsPage() {
    const router = useRouter();
    const [posts, setPosts] = useState<Post[]>([]);
    const [session, setSession] = useState<SessionUser | null>(null);
    const [loading, setLoading] = useState(true);
    const [modalMode, setModalMode] = useState<ModalMode>(null);
    const [selectedPost, setSelectedPost] = useState<Post | null>(null);
    const [form, setForm] = useState({ title: '', content: '' });
    const [saving, setSaving] = useState(false);
    const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
    const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

    const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3500);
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
            const res = await fetch('/api/posts');
            setPosts((await res.json()).data ?? []);
        } catch { showToast('Failed to load posts', 'error'); }
    }, []);

    useEffect(() => {
        Promise.all([fetchSession(), fetchPosts()]).finally(() => setLoading(false));
    }, [fetchSession, fetchPosts]);

    const handleLogout = async () => {
        await fetch('/api/auth/logout', { method: 'POST' });
        setSession(null);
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
        if (!session) { router.push('/login'); return; }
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
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(form),
                });
                if (!res.ok) throw new Error((await res.json()).error);
                showToast('Post created!');
            } else if (modalMode === 'edit' && selectedPost) {
                const res = await fetch(`/api/posts/${selectedPost._id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(form),
                });
                if (!res.ok) throw new Error((await res.json()).error);
                showToast('Post updated!');
            }
            closeModal();
            fetchPosts();
        } catch (err: unknown) {
            showToast(err instanceof Error ? err.message : 'Something went wrong', 'error');
        } finally { setSaving(false); }
    };

    const handleDelete = async (id: string) => {
        try {
            const res = await fetch(`/api/posts/${id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error((await res.json()).error);
            showToast('Post deleted!');
            setDeleteConfirm(null);
            fetchPosts();
        } catch (err: unknown) {
            showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white">

            {/* ── Toast ── */}
            {toast && (
                <div className={`fixed top-5 right-5 z-50 px-5 py-3 rounded-xl shadow-2xl text-sm font-medium animate-in fade-in slide-in-from-top-2 duration-300 ${toast.type === 'success' ? 'bg-emerald-500/90' : 'bg-red-500/90'
                    }`}>
                    {toast.msg}
                </div>
            )}

            {/* ── Header ── */}
            <header className="border-b border-white/10 backdrop-blur-sm bg-white/5 sticky top-0 z-30">
                <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <Link href="/" className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent">
                            📝 Posts
                        </Link>
                        <span className="text-slate-600 text-sm hidden sm:block">{posts.length} post{posts.length !== 1 ? 's' : ''}</span>
                    </div>

                    <div className="flex items-center gap-3">
                        {session ? (
                            <>
                                <span className="hidden sm:block text-slate-300 text-sm">{session.name}</span>
                                <button
                                    onClick={openCreate}
                                    className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 transition-all px-4 py-2 rounded-xl text-sm font-semibold shadow-lg shadow-indigo-900/40"
                                >
                                    <span className="text-base leading-none">+</span> New Post
                                </button>
                                <button onClick={handleLogout} className="text-slate-400 hover:text-white text-sm px-3 py-2 rounded-xl hover:bg-white/5 transition-all">
                                    Logout
                                </button>
                            </>
                        ) : (
                            <div className="flex items-center gap-2">
                                <Link href="/login" className="text-slate-300 hover:text-white text-sm px-4 py-2 rounded-xl hover:bg-white/5 transition-all">Login</Link>
                                <Link href="/signup" className="bg-indigo-600 hover:bg-indigo-500 text-sm px-4 py-2 rounded-xl font-semibold transition-all">Sign Up</Link>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            {/* ── Main ── */}
            <main className="max-w-5xl mx-auto px-6 py-10">
                {!session && (
                    <div className="mb-8 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl px-6 py-4">
                        <p className="text-slate-300 text-sm">
                            👋 Posts are public.{' '}
                            <Link href="/login" className="text-indigo-400 hover:underline">Login</Link> to create or edit posts.
                        </p>
                    </div>
                )}

                {loading ? (
                    <div className="flex items-center justify-center h-64">
                        <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                    </div>
                ) : posts.length === 0 ? (
                    <div className="text-center py-24 text-slate-500">
                        <p className="text-5xl mb-4">📭</p>
                        <p className="text-lg">No posts yet. {session ? 'Create the first one!' : 'Login to create one!'}</p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {posts.map((post) => (
                            <article
                                key={post._id}
                                className="bg-white/5 border border-white/10 rounded-2xl overflow-hidden transition-all duration-300 hover:border-indigo-500/30 hover:shadow-xl hover:shadow-indigo-900/20"
                            >
                                {/* ── Post body ── */}
                                <div className="p-6">
                                    <div className="flex items-start justify-between gap-4 mb-3">
                                        <h2 className="font-semibold text-white text-lg leading-snug">{post.title}</h2>
                                        {/* Action buttons */}
                                        {session && (
                                            <div className="flex gap-2 shrink-0">
                                                <button
                                                    onClick={() => openEdit(post)}
                                                    className="text-xs px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-400 hover:text-indigo-300 border border-indigo-500/20 transition-all"
                                                >
                                                    ✏️ Edit
                                                </button>
                                                {session.userId === post.authorId && (
                                                    <button
                                                        onClick={() => setDeleteConfirm(post._id)}
                                                        className="text-xs px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/40 text-red-400 hover:text-red-300 border border-red-500/20 transition-all"
                                                    >
                                                        🗑️ Delete
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    <p className="text-slate-400 text-sm leading-relaxed mb-4">{post.content}</p>

                                    {/* Author + timestamps */}
                                    <div className="flex items-center justify-between text-xs text-slate-500 flex-wrap gap-2">
                                        <div className="flex items-center gap-2">
                                            <span className="w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center text-white text-[10px] font-bold">
                                                {avatar(post.author?.name ?? '?')}
                                            </span>
                                            <span>{post.author?.name ?? 'Unknown'}</span>
                                            <span className="font-mono text-[10px] text-slate-700">({post.authorId.slice(-8)})</span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            <span title={formatFull(post.createdAt)}>Created {timeAgo(post.createdAt)}</span>
                                            {post.editHistory?.length > 0 && (
                                                <span className="text-amber-600/80" title={formatFull(post.updatedAt)}>
                                                    · Last edited {timeAgo(post.updatedAt)}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* ── Commits timeline ── */}
                                <div className="px-6 pb-6">
                                    <CommitsTimeline
                                        history={post.editHistory ?? []}
                                        authorName={post.author?.name ?? 'Unknown'}
                                        createdAt={post.createdAt}
                                    />
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </main>

            {/* ── Create / Edit Modal ── */}
            {modalMode && (
                <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={closeModal}>
                    <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl" onClick={(e) => e.stopPropagation()}>
                        <div className="p-6 border-b border-white/10 flex items-center justify-between">
                            <h2 className="text-lg font-semibold">{modalMode === 'create' ? '✨ New Post' : '✏️ Edit Post'}</h2>
                            <button onClick={closeModal} className="text-slate-400 hover:text-white text-xl transition-colors">✕</button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-slate-400 mb-1.5">Title</label>
                                <input
                                    type="text"
                                    value={form.title}
                                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                                    placeholder="Enter post title…"
                                    className="w-full bg-slate-800 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-400 mb-1.5">Content</label>
                                <textarea
                                    value={form.content}
                                    onChange={(e) => setForm({ ...form, content: e.target.value })}
                                    placeholder="Write your post content…"
                                    rows={6}
                                    className="w-full bg-slate-800 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors resize-none"
                                />
                            </div>
                        </div>
                        <div className="p-6 border-t border-white/10 flex gap-3 justify-end">
                            <button onClick={closeModal} className="px-4 py-2 rounded-xl text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-all">Cancel</button>
                            <button
                                onClick={handleSave}
                                disabled={saving}
                                className="px-5 py-2 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95"
                            >
                                {saving ? 'Saving…' : modalMode === 'create' ? 'Create Post' : 'Save Changes'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Delete Confirm ── */}
            {deleteConfirm && (
                <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setDeleteConfirm(null)}>
                    <div className="bg-slate-900 border border-red-500/30 rounded-2xl w-full max-w-sm p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-lg font-semibold mb-2">Delete Post?</h3>
                        <p className="text-slate-400 text-sm mb-6">This action cannot be undone.</p>
                        <div className="flex gap-3 justify-end">
                            <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2 rounded-xl text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-all">Cancel</button>
                            <button onClick={() => handleDelete(deleteConfirm)} className="px-5 py-2 rounded-xl text-sm font-semibold bg-red-600 hover:bg-red-500 transition-all active:scale-95">Delete</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
