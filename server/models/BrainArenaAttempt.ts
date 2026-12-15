import mongoose, { Document, Model, Schema } from 'mongoose';

export type ArenaGameType =
  | 'branch_challenge'
  | 'fallback_quiz';

export interface IBrainArenaAttempt extends Document {
  attemptId: string;
  userKey: string;
  resourceId: string;
  gameType: ArenaGameType;
  puzzlePayload: any;
  expectedAnswers: any;
  expiresAt: Date | null;
  used: boolean;
  passed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const BrainArenaAttemptSchema = new Schema<IBrainArenaAttempt>(
  {
    attemptId: { type: String, required: true, unique: true, index: true },
    userKey: { type: String, required: true, trim: true, index: true },
    resourceId: { type: String, required: true, trim: true, index: true },
    gameType: {
      type: String,
      enum: ['branch_challenge', 'fallback_quiz'],
      required: true,
    },
    puzzlePayload: { type: Schema.Types.Mixed, required: true },
    expectedAnswers: { type: Schema.Types.Mixed, required: true },
    expiresAt: { type: Date, default: null },
    used: { type: Boolean, default: false },
    passed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export interface IBrainArenaProgress extends Document {
  userKey: string;
  resourceId: string;
  failedAttempts: number;
  cooldownUntil: Date | null;
  pointsAwarded: boolean;
  unlocked: boolean;
  updatedAt: Date;
}

const BrainArenaProgressSchema = new Schema<IBrainArenaProgress>(
  {
    userKey: { type: String, required: true, trim: true },
    resourceId: { type: String, required: true, trim: true },
    failedAttempts: { type: Number, default: 0, min: 0 },
    cooldownUntil: { type: Date, default: null },
    pointsAwarded: { type: Boolean, default: false },
    unlocked: { type: Boolean, default: false },
  },
  { timestamps: true }
);

BrainArenaProgressSchema.index({ userKey: 1, resourceId: 1 }, { unique: true });

export const BrainArenaAttempt: Model<IBrainArenaAttempt> =
  mongoose.models.BrainArenaAttempt ||
  mongoose.model<IBrainArenaAttempt>('BrainArenaAttempt', BrainArenaAttemptSchema);

export const BrainArenaProgress: Model<IBrainArenaProgress> =
  mongoose.models.BrainArenaProgress ||
  mongoose.model<IBrainArenaProgress>('BrainArenaProgress', BrainArenaProgressSchema);
