import mongoose, { Document, Schema } from 'mongoose';

export enum ContentType {
  BOOK = 'book',
  ARTICLE = 'article',
  QUIZ_QUESTION = 'quiz_question',
  VIDEO = 'video',
  DOCUMENT = 'document',
}

export enum ContentSource {
  OPEN_LIBRARY = 'open_library',
  OPENALEX = 'openalex',
  OPENTDB = 'opentdb',
  MANUAL = 'manual',
}

export interface IContent extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  type: ContentType;
  source: ContentSource;
  externalId?: string; // ID from external source
  url?: string;
  metadata: Record<string, unknown>;
  tags: string[];
  category?: string;
  difficulty?: string;
  language?: string;
  author?: string;
  publishedDate?: Date;
  importedAt: Date;
  importedBy?: mongoose.Types.ObjectId;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const contentSchema = new Schema<IContent>(
  {
    title: {
      type: String,
      required: [true, 'Content title is required'],
      trim: true,
      maxlength: [500, 'Title cannot exceed 500 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    type: {
      type: String,
      enum: Object.values(ContentType),
      required: true,
    },
    source: {
      type: String,
      enum: Object.values(ContentSource),
      required: true,
    },
    externalId: {
      type: String,
      trim: true,
    },
    url: {
      type: String,
      trim: true,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    category: {
      type: String,
      trim: true,
    },
    difficulty: {
      type: String,
      trim: true,
    },
    language: {
      type: String,
      default: 'en',
    },
    author: {
      type: String,
      trim: true,
    },
    publishedDate: {
      type: Date,
    },
    importedAt: {
      type: Date,
      default: Date.now,
    },
    importedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
contentSchema.index({ type: 1 });
contentSchema.index({ source: 1 });
contentSchema.index({ externalId: 1, source: 1 }, { unique: true, sparse: true });
contentSchema.index({ tags: 1 });
contentSchema.index({ category: 1 });
contentSchema.index({ isActive: 1 });
contentSchema.index({ title: 'text', description: 'text' });

const Content = mongoose.model<IContent>('Content', contentSchema);

export default Content;
