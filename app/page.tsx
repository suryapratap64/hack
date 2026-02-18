import Link from 'next/link';

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans">
      <header className="border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <span className="font-bold text-lg tracking-tight">Posts</span>
          <div className="flex items-center gap-3">
            <Link href="/login" className="text-sm text-gray-600 hover:text-gray-900 transition-colors px-3 py-2">Login</Link>
            <Link href="/signup" className="bg-black text-white text-sm px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors font-medium">Sign Up</Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-20">
        <div className="max-w-xl">
          <h1 className="text-4xl font-bold text-gray-900 leading-tight mb-4">
            A simple place to write and share.
          </h1>
          <p className="text-gray-500 text-lg mb-8 leading-relaxed">
            Create posts, collaborate with others, and track every change with a full edit history.
          </p>
          <div className="flex items-center gap-3">
            <Link href="/posts" className="bg-black text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-gray-800 transition-colors">
              Browse Posts
            </Link>
            <Link href="/signup" className="border border-gray-200 text-gray-700 px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-gray-50 transition-colors">
              Get Started
            </Link>
          </div>
        </div>

        <div className="mt-20 grid grid-cols-1 sm:grid-cols-3 gap-6">
          {[
            { title: 'Write', desc: 'Create and publish posts instantly.' },
            { title: 'Collaborate', desc: 'Request edit access on any post. Owners approve or deny.' },
            { title: 'Track', desc: 'Every edit is recorded with a full diff history.' },
          ].map(f => (
            <div key={f.title} className="border border-gray-100 rounded-xl p-5 bg-gray-50">
              <h3 className="font-semibold text-gray-900 mb-1">{f.title}</h3>
              <p className="text-gray-500 text-sm">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
