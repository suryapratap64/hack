import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white flex items-center justify-center">
      <div className="text-center max-w-lg px-6">
        <div className="text-6xl mb-6">📝</div>
        <h1 className="text-4xl font-bold bg-gradient-to-r from-indigo-400 to-violet-400 bg-clip-text text-transparent mb-4">
          Posts App
        </h1>
        <p className="text-slate-400 mb-8 text-lg">
          A full-stack Next.js app with MongoDB, JWT auth, and role-based access.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center mb-12">
          <Link href="/posts" className="bg-white/10 hover:bg-white/20 border border-white/10 transition-all px-6 py-3 rounded-xl font-medium text-sm">
            👁️ View Posts (Public)
          </Link>
          <Link href="/login" className="bg-white/10 hover:bg-white/20 border border-white/10 transition-all px-6 py-3 rounded-xl font-medium text-sm">
            🔑 Login
          </Link>
          <Link href="/signup" className="bg-indigo-600 hover:bg-indigo-500 transition-all px-6 py-3 rounded-xl font-semibold text-sm shadow-lg shadow-indigo-900/40">
            ✨ Sign Up
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
          {[
            { icon: '👁️', title: 'Public Read', desc: 'Anyone can view all posts without logging in' },
            { icon: '✏️', title: 'User Edit', desc: 'Logged-in users can create and edit any post' },
            { icon: '🛡️', title: 'Admin Delete', desc: 'Only admins can permanently delete posts' },
          ].map((f) => (
            <div key={f.title} className="bg-white/5 border border-white/10 rounded-xl p-4">
              <div className="text-2xl mb-2">{f.icon}</div>
              <h3 className="font-semibold text-sm mb-1">{f.title}</h3>
              <p className="text-slate-500 text-xs">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
