import mongoose, { Document, Model, Schema } from 'mongoose';
import { QuizRunExplanation, QuizRunMode } from './QuizRun.js';

export interface ICachedQuestionBatch extends Document {
  batchId: string;
  mode: QuizRunMode;
  branch?: string;
  payload: any;
  correctIndices: number[];
  explanations: QuizRunExplanation[];
  createdAt: Date;
  expiresAt: Date;
}

const CachedQuestionBatchSchema = new Schema<ICachedQuestionBatch>({
  batchId: { type: String, required: true, unique: true, index: true },
  mode: { type: String, enum: ['scenario_gauntlet', 'branch_quiz'], required: true, index: true },
  branch: { type: String, required: false, index: true },
  payload: { type: Schema.Types.Mixed, required: true },
  correctIndices: { type: [Number], required: true },
  explanations: {
    type: [
      {
        en: { type: String, required: true },
        hinglish: { type: String, required: false },
      },
    ],
    required: true,
  },
  createdAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, required: true },
});

CachedQuestionBatchSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
CachedQuestionBatchSchema.index({ mode: 1, branch: 1, createdAt: -1 });

export const CachedQuestionBatch: Model<ICachedQuestionBatch> =
  mongoose.models.CachedQuestionBatch ||
  mongoose.model<ICachedQuestionBatch>('CachedQuestionBatch', CachedQuestionBatchSchema);
