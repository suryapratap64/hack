import mongoose, { Schema, Document, models, model, Types } from 'mongoose';

export interface IEditEntry {
    updatedBy: Types.ObjectId;   // user who made the edit
    updatedAt: Date;
    prev: { title: string; content: string };
    curr: { title: string; content: string };
}

export interface IPost extends Document {
    title: string;
    content: string;
    authorId: Types.ObjectId;
    editHistory: IEditEntry[];
    createdAt: Date;
    updatedAt: Date;
}

const EditEntrySchema = new Schema<IEditEntry>(
    {
        updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        updatedAt: { type: Date, default: Date.now },
        prev: {
            title: { type: String, required: true },
            content: { type: String, required: true },
        },
        curr: {
            title: { type: String, required: true },
            content: { type: String, required: true },
        },
    },
    { _id: false }
);

const PostSchema = new Schema<IPost>(
    {
        title: { type: String, required: true, trim: true },
        content: { type: String, required: true },
        authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        editHistory: { type: [EditEntrySchema], default: [] },
    },
    { timestamps: true }
);

export const Post = models.Post || model<IPost>('Post', PostSchema);
