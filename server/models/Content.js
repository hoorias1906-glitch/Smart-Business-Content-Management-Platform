import mongoose from 'mongoose';

const contentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    type: {
      type: String,
      required: [true, 'Content type is required'],
      enum: ['Article', 'Blog Post', 'Video', 'Infographic', 'Newsletter', 'Social Media', 'Press Release', 'Case Study', 'Whitepaper'],
    },
    body: {
      type: String,
      default: '',
    },
    excerpt: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['Draft', 'Published', 'Archived', 'Scheduled'],
      default: 'Draft',
    },
    tags: [String],
    category: {
      type: String,
      default: 'General',
    },
    business: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    thumbnail: {
      type: String,
      default: '',
    },
    views: {
      type: Number,
      default: 0,
    },
    likes: {
      type: Number,
      default: 0,
    },
    publishedAt: {
      type: Date,
    },
    scheduledAt: {
      type: Date,
    },
    seo: {
      metaTitle: String,
      metaDescription: String,
      keywords: [String],
    },
  },
  { timestamps: true }
);

contentSchema.index({ title: 'text', body: 'text', tags: 'text' });

export default mongoose.model('Content', contentSchema);

