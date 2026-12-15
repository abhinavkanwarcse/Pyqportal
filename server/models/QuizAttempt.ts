import mongoose, { Schema, Document } from 'mongoose';

export interface ITopicBreakdown {
  topic: string;
  correct: number;
  total: number;
}

export interface IQuizAttempt extends Document {
  userKey: string;
  resourceId: string;
  resourceTitle: string;
  subject: string;
  score: number;
  totalQuestions: number;
  weakTopics: string[];
  topicBreakdown: ITopicBreakdown[];
  createdAt: Date;
}

const TopicBreakdownSchema = new Schema(
  {
    topic: { type: String, required: true },
    correct: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const QuizAttemptSchema: Schema = new Schema(
  {
    userKey: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    resourceId: {
      type: String,
      required: true,
      trim: true,
    },
    resourceTitle: {
      type: String,
      required: true,
      trim: true,
    },
    subject: {
      type: String,
      required: true,
      trim: true,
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
    weakTopics: {
      type: [String],
      default: [],
    },
    topicBreakdown: {
      type: [TopicBreakdownSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model<IQuizAttempt>('QuizAttempt', QuizAttemptSchema);
