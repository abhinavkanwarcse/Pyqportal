import mongoose, { Schema, Document } from 'mongoose';

export interface IHabitEntry {
  id: string;
  title: string;
  streak: number;
  lastCompletedDate: string;
}

export interface IAssignmentEntry {
  id: string;
  title: string;
  subjectCode: string;
  dueDate: string;
  completed: boolean;
}

export interface IExamTimetableEntry {
  id: string;
  subjectCode: string;
  subjectName: string;
  examDate: string;
  timeSlot: string;
  room: string;
}

export interface IPlannerProgress extends Document {
  userKey: string;
  branch: string;
  semester: number;
  examType: 'Mid-Sem' | 'End-Sem';
  examDate: string;
  completedUnits: string[];
  habits: IHabitEntry[];
  assignments: IAssignmentEntry[];
  examTimetable: IExamTimetableEntry[];
  updatedAt: Date;
}

const PlannerProgressSchema: Schema = new Schema(
  {
    userKey: {
      type: String,
      required: true,
      trim: true,
    },
    branch: {
      type: String,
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
    examType: {
      type: String,
      enum: ['Mid-Sem', 'End-Sem'],
      default: 'End-Sem',
    },
    examDate: {
      type: String,
      default: '',
    },
    completedUnits: {
      type: [String],
      default: [],
    },
    habits: {
      type: [
        {
          id: { type: String, required: true },
          title: { type: String, required: true },
          streak: { type: Number, default: 0 },
          lastCompletedDate: { type: String, default: '' },
        },
      ],
      default: [],
    },
    assignments: {
      type: [
        {
          id: { type: String, required: true },
          title: { type: String, required: true },
          subjectCode: { type: String, default: '' },
          dueDate: { type: String, default: '' },
          completed: { type: Boolean, default: false },
        },
      ],
      default: [],
    },
    examTimetable: {
      type: [
        {
          id: { type: String, required: true },
          subjectCode: { type: String, required: true },
          subjectName: { type: String, required: true },
          examDate: { type: String, required: true },
          timeSlot: { type: String, default: '09:30 AM - 12:30 PM' },
          room: { type: String, default: 'Academic Block A' },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

PlannerProgressSchema.index({ userKey: 1, branch: 1, semester: 1 }, { unique: true });

export default mongoose.model<IPlannerProgress>('PlannerProgress', PlannerProgressSchema);
