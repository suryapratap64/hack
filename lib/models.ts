// ─── TypeScript Models ────────────────────────────────────────────────────────

export interface User {
    id: string;
    name: string;
    email: string;
    createdAt: string;
}

export interface Post {
    id: string;
    title: string;
    content: string;
    authorId: string;   // references User.id
    createdAt: string;
    updatedAt: string;
}

// ─── Request / Response shapes ────────────────────────────────────────────────

export type CreateUserDto = Omit<User, 'id' | 'createdAt'>;
export type UpdateUserDto = Partial<CreateUserDto>;

export type CreatePostDto = Omit<Post, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdatePostDto = Partial<Omit<CreatePostDto, 'authorId'>>;
