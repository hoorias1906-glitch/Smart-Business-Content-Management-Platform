import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: [true, 'First name is required'],
      trim: true,
    },
    lastName: {
      type: String,
      required: [true, 'Last name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    phone: {
      type: String,
      default: '',
    },
    company: {
      type: String,
      default: '',
    },
    business: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive', 'Lead', 'VIP'],
      default: 'Lead',
    },
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      zip: String,
    },
    totalPurchases: {
      type: Number,
      default: 0,
    },
    totalSpent: {
      type: Number,
      default: 0,
    },
    notes: {
      type: String,
      default: '',
    },
    tags: [String],
    source: {
      type: String,
      enum: ['Website', 'Referral', 'Social Media', 'Email Campaign', 'Walk-in', 'Cold Call', 'Other'],
      default: 'Website',
    },
    lastContactDate: {
      type: Date,
    },
    avatar: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

customerSchema.index({ firstName: 'text', lastName: 'text', email: 'text', company: 'text' });

export default mongoose.model('Customer', customerSchema);

