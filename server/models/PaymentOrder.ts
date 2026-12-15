import mongoose, { Document, Schema } from 'mongoose';

export interface IPaymentOrder extends Document {
  orderId: string;
  userKey: string;
  studentName: string;
  studentEmail: string;
  itemType: 'pro_plan' | 'resource';
  plan?: 'monthly' | 'semester';
  resourceId?: string;
  itemTitle: string;
  amountInr: number;
  promoCode?: string;
  discountInr: number;
  finalAmountInr: number;
  paymentMethod?: string;
  gateway: 'razorpay' | 'upi_intent' | 'sandbox';
  gatewayOrderId?: string;
  paymentId?: string;
  status: 'created' | 'paid' | 'failed';
  expiresAt: Date;
  paidAt?: Date;
}

const paymentOrderSchema = new Schema<IPaymentOrder>(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    userKey: { type: String, required: true, index: true },
    studentName: { type: String, default: 'IIIT-NR Student', trim: true },
    studentEmail: { type: String, default: '', trim: true },
    itemType: { type: String, enum: ['pro_plan', 'resource'], default: 'pro_plan' },
    plan: { type: String, enum: ['monthly', 'semester'] },
    resourceId: { type: String, trim: true },
    itemTitle: { type: String, required: true, trim: true },
    amountInr: { type: Number, required: true },
    promoCode: { type: String, trim: true },
    discountInr: { type: Number, default: 0 },
    finalAmountInr: { type: Number, required: true },
    paymentMethod: { type: String, trim: true },
    gateway: { type: String, enum: ['razorpay', 'upi_intent', 'sandbox'], default: 'sandbox' },
    gatewayOrderId: { type: String, trim: true, index: true },
    paymentId: { type: String, trim: true },
    status: { type: String, enum: ['created', 'paid', 'failed'], default: 'created', index: true },
    expiresAt: { type: Date, required: true },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

const PaymentOrder = mongoose.model<IPaymentOrder>('PaymentOrder', paymentOrderSchema);
export default PaymentOrder;
