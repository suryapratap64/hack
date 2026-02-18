import { Schema, Document, models, model, Types } from 'mongoose';

export type EditRequestStatus = 'pending' | 'approved' | 'denied';

export interface IEditRequest extends Document {
    requesterId: Types.ObjectId;   // user who wants to edit
    postId: Types.ObjectId;        // the post they want to edit
    postOwnerId: Types.ObjectId;   // the post's author (must approve)
    status: EditRequestStatus;
    createdAt: Date;
    updatedAt: Date;
}

const EditRequestSchema = new Schema<IEditRequest>(
    {
        requesterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        postId: { type: Schema.Types.ObjectId, ref: 'Post', required: true },
        postOwnerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        status: { type: String, enum: ['pending', 'approved', 'denied'], default: 'pending' },
    },
    { timestamps: true }
);

// One pending/approved request per (requester, post) pair
EditRequestSchema.index({ requesterId: 1, postId: 1 }, { unique: false });

export const EditRequest = models.EditRequest || model<IEditRequest>('EditRequest', EditRequestSchema);
