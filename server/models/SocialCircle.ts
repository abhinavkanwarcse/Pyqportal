import mongoose, { Document, Schema, Model } from 'mongoose';

export interface ICircleMember {
  userKey: string;
  name: string;
  email?: string;
  role: 'student' | 'branch_admin' | 'admin';
  status: 'pending' | 'approved' | 'rejected';
  introNote?: string;
  requestedAt: Date;
  approvedAt?: Date;
}

export interface ICircleMessage {
  _id?: mongoose.Types.ObjectId;
  senderKey: string;
  senderName: string;
  senderRole: 'student' | 'branch_admin' | 'admin';
  text: string;
  createdAt: Date;
}

export interface ISocialCircle extends Document {
  branch: 'CSE' | 'DSAI' | 'ECE';
  semester: number;
  title: string;
  description: string;
  branchAdminName: string;
  branchAdminEmail: string;
  members: ICircleMember[];
  messages: ICircleMessage[];
  createdAt: Date;
  updatedAt: Date;
}

const CircleMemberSchema = new Schema<ICircleMember>(
  {
    userKey: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: '', trim: true },
    role: {
      type: String,
      enum: ['student', 'branch_admin', 'admin'],
      default: 'student',
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    introNote: { type: String, default: '', trim: true, maxlength: 240 },
    requestedAt: { type: Date, default: Date.now },
    approvedAt: { type: Date },
  },
  { _id: false }
);

const CircleMessageSchema = new Schema<ICircleMessage>(
  {
    senderKey: { type: String, required: true, trim: true },
    senderName: { type: String, required: true, trim: true },
    senderRole: {
      type: String,
      enum: ['student', 'branch_admin', 'admin'],
      default: 'student',
    },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const SocialCircleSchema = new Schema<ISocialCircle>(
  {
    branch: {
      type: String,
      enum: ['CSE', 'DSAI', 'ECE'],
      required: true,
      uppercase: true,
      trim: true,
    },
    semester: {
      type: Number,
      required: true,
      min: 1,
      max: 8,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    branchAdminName: {
      type: String,
      required: true,
      trim: true,
    },
    branchAdminEmail: {
      type: String,
      required: true,
      trim: true,
    },
    members: {
      type: [CircleMemberSchema],
      default: [],
    },
    messages: {
      type: [CircleMessageSchema],
      default: [],
    },
  },
  { timestamps: true }
);

SocialCircleSchema.index({ branch: 1, semester: 1 }, { unique: true });

export const SocialCircle: Model<ISocialCircle> =
  mongoose.models.SocialCircle ||
  mongoose.model<ISocialCircle>('SocialCircle', SocialCircleSchema);

export default SocialCircle;
