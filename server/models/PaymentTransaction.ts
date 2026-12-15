import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IPaymentTransaction extends Document {
  userId?: mongoose.Types.ObjectId;
  userKey: string;
  studentName: string;
  studentEmail?: string;
  plan: 'monthly' | 'semester';
  amount: number;
  currency: string;
  utrNumber: string;
  upiId: string;
  status: 'pending' | 'verified' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
}

const PaymentTransactionSchema = new Schema<IPaymentTransaction>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    userKey: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    studentName: {
      type: String,
      default: 'IIIT-NR Student',
      trim: true,
    },
    studentEmail: {
      type: String,
      default: '',
      trim: true,
    },
    plan: {
      type: String,
      enum: ['monthly', 'semester'],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    utrNumber: {
      type: String,
      required: true,
      trim: true,
    },
    upiId: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

export const PaymentTransaction: Model<IPaymentTransaction> =
  mongoose.models.PaymentTransaction ||
  mongoose.model<IPaymentTransaction>('PaymentTransaction', PaymentTransactionSchema);

export default PaymentTransaction;
