import mongoose, { Document, Schema, Model } from 'mongoose';

/**
 * User Interface defining document structure in TypeScript
 */
export interface IUser extends Document {
  name: string;
  email: string;
  role: 'student' | 'admin';
  department: string;
  branch?: 'CSE' | 'DSAI' | 'ECE' | 'General';
  semester: number;
  points: number;
  uploadsCount: number;
  quizzesCompleted: number;
  badges: string[];
  completedQuizResourceIds: string[];
  streakDays?: number;
  lastActiveDate?: string;
  streakPointsAwardedDate?: string;
  unlockedResourceIds?: mongoose.Types.ObjectId[];
  brainGameWins?: number;
  dailyBranchQuizCount?: number;
  lastBranchQuizDate?: string;
  isProSubscriber?: boolean;
  proPlan?: 'monthly' | 'semester';
  proExpiryDate?: Date;
  passwordHash?: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Mongoose Schema for User
 * Represents registered students and administrators who can upload and manage academic resources.
 */
const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: [true, 'User name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email address',
      ],
    },
    role: {
      type: String,
      enum: {
        values: ['student', 'admin'],
        message: '{VALUE} is not a valid role. Allowed roles: student, admin',
      },
      default: 'student',
      required: true,
    },
    department: {
      type: String,
      required: [true, 'Department is required (e.g., Computer Science, Electrical Engineering)'],
      trim: true,
    },
    branch: {
      type: String,
      enum: ['CSE', 'DSAI', 'ECE', 'General'],
      required: false,
      uppercase: true,
      trim: true,
    },
    semester: {
      type: Number,
      required: [true, 'Semester is required'],
      min: [1, 'Semester must be at least 1'],
      max: [8, 'Semester cannot exceed 8'],
    },
    points: {
      type: Number,
      default: 0,
      min: [0, 'Points cannot be negative'],
    },
    uploadsCount: {
      type: Number,
      default: 0,
      min: [0, 'Uploads count cannot be negative'],
    },
    quizzesCompleted: {
      type: Number,
      default: 0,
      min: [0, 'Quizzes completed cannot be negative'],
    },
    badges: {
      type: [String],
      default: [],
    },
    completedQuizResourceIds: {
      type: [String],
      default: [],
    },
    streakDays: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastActiveDate: {
      type: String,
      default: '',
    },
    streakPointsAwardedDate: {
      type: String,
      default: '',
    },
    unlockedResourceIds: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'Resource',
      default: [],
    },
    brainGameWins: {
      type: Number,
      default: 0,
      min: 0,
    },
    dailyBranchQuizCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastBranchQuizDate: {
      type: String,
      default: '',
    },
    isProSubscriber: {
      type: Boolean,
      default: false,
    },
    proPlan: {
      type: String,
      enum: ['monthly', 'semester'],
    },
    proExpiryDate: {
      type: Date,
    },
    passwordHash: {
      type: String,
      select: false,
    },
  },
  {
    timestamps: true, // Automatically manages createdAt and updatedAt
  }
);

// Campus leaderboard performance index
UserSchema.index({ points: -1 });

// Export Mongoose Model (re-uses existing compiled model if already cached)
export const User: Model<IUser> = mongoose.models.User || mongoose.model<IUser>('User', UserSchema);
