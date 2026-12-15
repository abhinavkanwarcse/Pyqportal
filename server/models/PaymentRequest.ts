import mongoose, { Document, Schema } from 'mongoose';

export interface IPaymentRequest extends Document {
  requestId: string;
  orderCode: string;
  userId: string;
  studentName: string;
  studentEmail: string;
  resourceId?: string;
  plan?: 'monthly' | 'semester';
  itemTitle: string;
  amount: number;
  utrNumber: string;
  upiId: string;
  screenshotDataUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  reviewedBy?: string;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const paymentRequestSchema = new Schema<IPaymentRequest>(
  {
    requestId: { type: String, required: true, unique: true, index: true },
    orderCode: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    studentName: { type: String, default: 'IIIT-NR Student', trim: true },
    studentEmail: { type: String, default: '', trim: true },
    resourceId: { type: String, trim: true, index: true },
    plan: { type: String, enum: ['monthly', 'semester'] },
    itemTitle: { type: String, required: true, trim: true },
    amount: { type: Number, required: true },
    utrNumber: { type: String, required: true, trim: true },
    upiId: { type: String, required: true, trim: true },
    screenshotDataUrl: { type: String },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    adminNote: { type: String, trim: true },
    reviewedBy: { type: String, trim: true },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

// Unique sparse index on utrNumber so the same UTR cannot be submitted twice
paymentRequestSchema.index({ utrNumber: 1 }, { unique: true, sparse: true });
paymentRequestSchema.index({ userId: 1, resourceId: 1, status: 1 });

const PaymentRequest = mongoose.model<IPaymentRequest>('PaymentRequest', paymentRequestSchema);
export default PaymentRequest;
