import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IMentorProfile extends Document {
  userKey: string;
  userId?: mongoose.Types.ObjectId;
  name: string;
  email: string;
  branch: 'CSE' | 'DSAI' | 'ECE';
  semester: number;
  cgpaOrRankBadge: string;
  focusAreas: string[];
  expertiseTags: string[];
  bio: string;
  availableSlots: string[];
  rating: number;
  totalSessionsHelped: number;
  verifiedAnswersCount: number;
  isVerifiedMentor: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const MentorProfileSchema = new Schema<IMentorProfile>(
  {
    userKey: { type: String, required: true, unique: true, trim: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: '', trim: true, lowercase: true },
    branch: {
      type: String,
      enum: ['CSE', 'DSAI', 'ECE'],
      required: true,
      uppercase: true,
      trim: true,
    },
    semester: { type: Number, required: true, min: 1, max: 8 },
    cgpaOrRankBadge: { type: String, default: 'Verified IIIT-NR Senior', trim: true },
    focusAreas: { type: [String], default: ['Core Theory & Labs'] },
    expertiseTags: { type: [String], default: [] },
    bio: { type: String, default: '', trim: true, maxlength: 400 },
    availableSlots: {
      type: [String],
      default: ['Today 6:30 PM', 'Tomorrow 5:00 PM'],
    },
    rating: { type: Number, default: 4.9, min: 1, max: 5 },
    totalSessionsHelped: { type: Number, default: 0, min: 0 },
    verifiedAnswersCount: { type: Number, default: 0, min: 0 },
    isVerifiedMentor: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export interface IMentorshipSession extends Document {
  mentorId: string;
  mentorKey: string;
  mentorName: string;
  mentorEmail: string;
  mentorBranch: string;
  menteeKey: string;
  menteeName: string;
  menteeEmail: string;
  topic: string;
  preferredSlot: string;
  status: 'pending' | 'accepted' | 'completed' | 'declined';
  meetingLinkOrChatRoomId: string;
  notes: string;
  createdAt: Date;
  updatedAt: Date;
}

const MentorshipSessionSchema = new Schema<IMentorshipSession>(
  {
    mentorId: { type: String, required: true, trim: true, index: true },
    mentorKey: { type: String, required: true, trim: true, index: true },
    mentorName: { type: String, required: true, trim: true },
    mentorEmail: { type: String, default: '', trim: true },
    mentorBranch: { type: String, default: 'CSE', trim: true },
    menteeKey: { type: String, required: true, trim: true, index: true },
    menteeName: { type: String, required: true, trim: true },
    menteeEmail: { type: String, default: '', trim: true },
    topic: { type: String, required: true, trim: true, maxlength: 300 },
    preferredSlot: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'completed', 'declined'],
      default: 'pending',
    },
    meetingLinkOrChatRoomId: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

export const MentorProfile: Model<IMentorProfile> =
  mongoose.models.MentorProfile ||
  mongoose.model<IMentorProfile>('MentorProfile', MentorProfileSchema);

export const MentorshipSession: Model<IMentorshipSession> =
  mongoose.models.MentorshipSession ||
  mongoose.model<IMentorshipSession>('MentorshipSession', MentorshipSessionSchema);
