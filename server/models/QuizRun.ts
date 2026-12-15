import mongoose, { Document, Model, Schema } from 'mongoose';

export type QuizRunMode = 'scenario_gauntlet' | 'branch_quiz';

export interface QuizRunExplanation {
  en: string;
  hinglish?: string;
}

export interface IQuizRun extends Document {
  runId: string;
  mode: QuizRunMode;
  userId: string;
  resourceId?: string;
  branch?: string;
  correctIndices: number[];
  explanations: QuizRunExplanation[];
  issuedAt: Date;
  expiresAt: Date;
  used: boolean;
  gradedResult?: Record<string, any>;
}

const QuizRunSchema = new Schema<IQuizRun>(
  {
    runId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    mode: {
      type: String,
      enum: ['scenario_gauntlet', 'branch_quiz'],
      required: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    resourceId: {
      type: String,
      required: false,
    },
    branch: {
      type: String,
      required: false,
    },
    correctIndices: {
      type: [Number],
      required: true,
    },
    explanations: {
      type: [
        {
          en: { type: String, required: true },
          hinglish: { type: String, required: false },
        },
      ],
      required: true,
      default: [],
    },
    issuedAt: {
      type: Date,
      required: true,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    used: {
      type: Boolean,
      required: true,
      default: false,
    },
    gradedResult: {
      type: Schema.Types.Mixed,
      required: false,
    },
  },
  {
    timestamps: false,
  }
);

// TTL index: automatically purge runs once expiresAt (issuedAt + 15 minutes) is reached
QuizRunSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const QuizRun: Model<IQuizRun> =
  mongoose.models.QuizRun || mongoose.model<IQuizRun>('QuizRun', QuizRunSchema);
