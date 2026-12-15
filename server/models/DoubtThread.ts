import mongoose, { Schema, Document } from 'mongoose';

export interface IDoubtAnswer {
  _id?: mongoose.Types.ObjectId;
  responderId?: string;
  authorName: string;
  authorEmail?: string;
  authorRole: 'student' | 'admin' | 'senior';
  isVerifiedSenior: boolean;
  body: string;
  codeSnippet?: string;
  upvotes: number;
  upvotedBy: string[];
  isAcceptedSolution: boolean;
  createdAt: Date;
}

export interface IDoubtThread extends Document {
  resourceId: string;
  resourceTitle?: string;
  courseCode?: string;
  authorId?: string;
  authorName: string;
  authorEmail?: string;
  authorBranch?: string;
  authorRole: 'student' | 'admin' | 'senior';
  question: string;
  codeSnippet?: string;
  answers: IDoubtAnswer[];
  upvotes: number;
  upvotedBy: string[];
  status: 'open' | 'resolved';
  createdAt: Date;
  updatedAt: Date;
}

const DoubtAnswerSchema = new Schema(
  {
    responderId: { type: String, trim: true, default: '' },
    authorName: { type: String, required: true, trim: true },
    authorEmail: { type: String, trim: true },
    authorRole: {
      type: String,
      enum: ['student', 'admin', 'senior'],
      default: 'student',
    },
    isVerifiedSenior: { type: Boolean, default: false },
    body: { type: String, required: true, trim: true },
    codeSnippet: { type: String, default: '' },
    upvotes: { type: Number, default: 0 },
    upvotedBy: { type: [String], default: [] },
    isAcceptedSolution: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const DoubtThreadSchema: Schema = new Schema(
  {
    resourceId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    resourceTitle: { type: String, trim: true, default: '' },
    courseCode: { type: String, trim: true, default: '' },
    authorId: { type: String, trim: true, default: '' },
    authorName: {
      type: String,
      required: true,
      trim: true,
    },
    authorEmail: {
      type: String,
      trim: true,
    },
    authorBranch: {
      type: String,
      trim: true,
      default: 'CSE',
    },
    authorRole: {
      type: String,
      enum: ['student', 'admin', 'senior'],
      default: 'student',
    },
    question: {
      type: String,
      required: true,
      trim: true,
    },
    codeSnippet: {
      type: String,
      default: '',
    },
    answers: {
      type: [DoubtAnswerSchema],
      default: [],
    },
    upvotes: {
      type: Number,
      default: 0,
    },
    upvotedBy: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['open', 'resolved'],
      default: 'open',
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IDoubtThread>('DoubtThread', DoubtThreadSchema);
