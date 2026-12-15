import mongoose, { Document, Schema, Model } from 'mongoose';

export interface IChatAttachment {
  type: 'pyq' | 'quiz' | 'file';
  resourceId: string;
  title: string;
  subjectCode?: string;
  branch?: string;
  semester?: number;
  fileUrl?: string;
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
}

const ChatAttachmentSchema = new Schema<IChatAttachment>(
  {
    type: { type: String, enum: ['pyq', 'quiz', 'file'], required: true },
    resourceId: { type: String, required: true },
    title: { type: String, required: true },
    subjectCode: { type: String, default: '' },
    branch: { type: String, default: 'CSE' },
    semester: { type: Number, default: 3 },
    fileUrl: { type: String, default: '' },
    fileName: { type: String, default: '' },
    mimeType: { type: String, default: '' },
    fileSize: { type: Number, default: 0 },
  },
  { _id: false }
);

export interface IFriendship extends Document {
  requesterKey: string;
  requesterName: string;
  requesterEmail: string;
  requesterBranch: string;
  requesterSemester: number;
  recipientKey: string;
  recipientName: string;
  recipientEmail: string;
  recipientBranch: string;
  recipientSemester: number;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: Date;
  updatedAt: Date;
}

const FriendshipSchema = new Schema<IFriendship>(
  {
    requesterKey: { type: String, required: true, trim: true },
    requesterName: { type: String, required: true, trim: true },
    requesterEmail: { type: String, default: '', trim: true },
    requesterBranch: { type: String, default: 'CSE', trim: true },
    requesterSemester: { type: Number, default: 3 },
    recipientKey: { type: String, required: true, trim: true },
    recipientName: { type: String, required: true, trim: true },
    recipientEmail: { type: String, default: '', trim: true },
    recipientBranch: { type: String, default: 'CSE', trim: true },
    recipientSemester: { type: Number, default: 3 },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

FriendshipSchema.index({ requesterKey: 1, recipientKey: 1 }, { unique: true });

export interface IDirectMessageItem {
  _id?: mongoose.Types.ObjectId;
  senderKey: string;
  senderName: string;
  text: string;
  attachment?: IChatAttachment;
  readBy: string[];
  createdAt: Date;
}

export interface IDirectThread extends Document {
  threadKey: string;
  participants: string[];
  messages: IDirectMessageItem[];
  createdAt: Date;
  updatedAt: Date;
}

const DirectThreadSchema = new Schema<IDirectThread>(
  {
    threadKey: { type: String, required: true, unique: true, trim: true },
    participants: { type: [String], required: true },
    messages: {
      type: [
        {
          senderKey: { type: String, required: true },
          senderName: { type: String, required: true },
          text: { type: String, default: '', maxlength: 1000 },
          attachment: { type: ChatAttachmentSchema, required: false },
          readBy: { type: [String], default: [] },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

export interface ICustomGroupMember {
  userKey: string;
  name: string;
  email?: string;
  branch: string;
  semester: number;
  role: 'admin' | 'member';
  status: 'pending' | 'approved' | 'rejected';
  joinedAt: Date;
}

export interface ICustomGroupMessage {
  _id?: mongoose.Types.ObjectId;
  senderKey: string;
  senderName: string;
  senderRole: 'admin' | 'member';
  text: string;
  attachment?: IChatAttachment;
  readBy: string[];
  createdAt: Date;
}

export interface ICustomGroup extends Document {
  name: string;
  description: string;
  branchTag: string;
  semesterTag?: number;
  requireApproval: boolean;
  creatorKey: string;
  creatorName: string;
  adminIds: string[];
  members: ICustomGroupMember[];
  messages: ICustomGroupMessage[];
  createdAt: Date;
  updatedAt: Date;
}

const CustomGroupSchema = new Schema<ICustomGroup>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, default: '', trim: true, maxlength: 240 },
    branchTag: { type: String, default: 'ALL', trim: true },
    semesterTag: { type: Number, required: false },
    requireApproval: { type: Boolean, default: false },
    creatorKey: { type: String, required: true, trim: true },
    creatorName: { type: String, required: true, trim: true },
    adminIds: { type: [String], default: [] },
    members: {
      type: [
        {
          userKey: { type: String, required: true },
          name: { type: String, required: true },
          email: { type: String, default: '' },
          branch: { type: String, default: 'CSE' },
          semester: { type: Number, default: 3 },
          role: { type: String, enum: ['admin', 'member'], default: 'member' },
          status: {
            type: String,
            enum: ['pending', 'approved', 'rejected'],
            default: 'approved',
          },
          joinedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    messages: {
      type: [
        {
          senderKey: { type: String, required: true },
          senderName: { type: String, required: true },
          senderRole: { type: String, enum: ['admin', 'member'], default: 'member' },
          text: { type: String, default: '', maxlength: 1000 },
          attachment: { type: ChatAttachmentSchema, required: false },
          readBy: { type: [String], default: [] },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

export const Friendship: Model<IFriendship> =
  mongoose.models.Friendship || mongoose.model<IFriendship>('Friendship', FriendshipSchema);

export const DirectThread: Model<IDirectThread> =
  mongoose.models.DirectThread || mongoose.model<IDirectThread>('DirectThread', DirectThreadSchema);

export const CustomGroup: Model<ICustomGroup> =
  mongoose.models.CustomGroup || mongoose.model<ICustomGroup>('CustomGroup', CustomGroupSchema);
