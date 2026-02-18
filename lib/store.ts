// ─── In-Memory Data Store ─────────────────────────────────────────────────────
// NOTE: This resets on every server restart.
// Replace with a real DB (Prisma + PostgreSQL, etc.) for production.

import { User, Post } from './models';

// Seed data
const users: User[] = [
    {
        id: 'u1',
        name: 'Alice Johnson',
        email: 'alice@example.com',
        createdAt: new Date('2024-01-10').toISOString(),
    },
    {
        id: 'u2',
        name: 'Bob Smith',
        email: 'bob@example.com',
        createdAt: new Date('2024-02-15').toISOString(),
    },
];

const posts: Post[] = [
    {
        id: 'p1',
        title: 'Getting Started with Next.js',
        content:
            'Next.js is a powerful React framework that enables server-side rendering and static site generation out of the box.',
        authorId: 'u1',
        createdAt: new Date('2024-03-01').toISOString(),
        updatedAt: new Date('2024-03-01').toISOString(),
    },
    {
        id: 'p2',
        title: 'TypeScript Best Practices',
        content:
            'Using TypeScript with strict mode enabled helps catch bugs at compile time and improves code maintainability.',
        authorId: 'u2',
        createdAt: new Date('2024-03-05').toISOString(),
        updatedAt: new Date('2024-03-05').toISOString(),
    },
];

// ─── User helpers ─────────────────────────────────────────────────────────────

export function getUsers(): User[] {
    return [...users];
}

export function getUserById(id: string): User | undefined {
    return users.find((u) => u.id === id);
}

export function createUser(data: Omit<User, 'id' | 'createdAt'>): User {
    const user: User = {
        id: `u${Date.now()}`,
        ...data,
        createdAt: new Date().toISOString(),
    };
    users.push(user);
    return user;
}

export function updateUser(id: string, data: Partial<Omit<User, 'id' | 'createdAt'>>): User | null {
    const idx = users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    users[idx] = { ...users[idx], ...data };
    return users[idx];
}

export function deleteUser(id: string): boolean {
    const idx = users.findIndex((u) => u.id === id);
    if (idx === -1) return false;
    users.splice(idx, 1);
    return true;
}

// ─── Post helpers ─────────────────────────────────────────────────────────────

export function getPosts(): Post[] {
    return [...posts];
}

export function getPostById(id: string): Post | undefined {
    return posts.find((p) => p.id === id);
}

export function createPost(data: Omit<Post, 'id' | 'createdAt' | 'updatedAt'>): Post {
    const post: Post = {
        id: `p${Date.now()}`,
        ...data,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
    posts.push(post);
    return post;
}

export function updatePost(
    id: string,
    data: Partial<Omit<Post, 'id' | 'authorId' | 'createdAt' | 'updatedAt'>>
): Post | null {
    const idx = posts.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    posts[idx] = { ...posts[idx], ...data, updatedAt: new Date().toISOString() };
    return posts[idx];
}

export function deletePost(id: string): boolean {
    const idx = posts.findIndex((p) => p.id === id);
    if (idx === -1) return false;
    posts.splice(idx, 1);
    return true;
}
