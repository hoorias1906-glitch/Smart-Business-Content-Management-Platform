import mongoose from 'mongoose';

const businessSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
    },
    type: {
      type: String,
      required: [true, 'Business type is required'],
      enum: ['Retail', 'Technology', 'Healthcare', 'Finance', 'Education', 'Manufacturing', 'Food & Beverage', 'Real Estate', 'Consulting', 'Other'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    phone: {
      type: String,
      required: [true, 'Phone is required'],
    },
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      zip: String,
    },
    website: {
      type: String,
      default: '',
    },
    description: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['Active', 'Inactive', 'Pending'],
      default: 'Active',
    },
    revenue: {
      type: Number,
      default: 0,
    },
    employees: {
      type: Number,
      default: 0,
    },
    logo: {
      type: String,
      default: '',
    },
    tags: [String],
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

// Add text index for search
businessSchema.index({ name: 'text', description: 'text', type: 'text' });

export default mongoose.model('Business', businessSchema);

