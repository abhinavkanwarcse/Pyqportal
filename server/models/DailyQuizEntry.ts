import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IDailyQuizEntry extends Document {
  dateKey: string;
  userKey: string;
  studentName: string;
  branch: string;
  semester?: number;
  score: number;
  totalQuestions: number;
  accuracy: number;
  timeTakenSeconds: number;
  createdAt: Date;
  updatedAt: Date;
}

const DailyQuizEntrySchema = new Schema<IDailyQuizEntry>(
  {
    dateKey: {
      type: String,
      required: true,
      index: true,
    },
    userKey: {
      type: String,
      required: true,
      trim: true,
    },
    studentName: {
      type: String,
      required: true,
      trim: true,
    },
    branch: {
      type: String,
      default: 'CSE',
      trim: true,
    },
    semester: {
      type: Number,
      min: 1,
      max: 8,
    },
    score: {
      type: Number,
      required: true,
      min: 0,
    },
    totalQuestions: {
      type: Number,
      required: true,
      min: 1,
    },
    accuracy: {
      type: Number,
      required: true,
    },
    timeTakenSeconds: {
      type: Number,
      default: 60,
    },
  },
  { timestamps: true }
);

DailyQuizEntrySchema.index({ dateKey: 1, userKey: 1 }, { unique: true });
DailyQuizEntrySchema.index({ dateKey: 1, score: -1, timeTakenSeconds: 1 });

export const DailyQuizEntry: Model<IDailyQuizEntry> =
  mongoose.models.DailyQuizEntry ||
  mongoose.model<IDailyQuizEntry>('DailyQuizEntry', DailyQuizEntrySchema);

export default DailyQuizEntry;
