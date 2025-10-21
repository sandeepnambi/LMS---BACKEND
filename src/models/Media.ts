import mongoose, { Document, Schema } from 'mongoose';

export enum MediaType {
  IMAGE = 'image',
  VIDEO = 'video',
  DOCUMENT = 'document',
  AUDIO = 'audio',
  OTHER = 'other',
}

export interface IMedia extends Document {
  _id: mongoose.Types.ObjectId;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number; // File size in bytes
  type: MediaType;
  url: string; // S3 URL or local path
  s3Key?: string; // S3 object key
  uploadedBy: mongoose.Types.ObjectId;
  relatedTo?: {
    model: string; // Model name (Course, Assessment, etc.)
    id: mongoose.Types.ObjectId;
  };
  metadata: Record<string, unknown>;
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const mediaSchema = new Schema<IMedia>(
  {
    filename: {
      type: String,
      required: [true, 'Filename is required'],
      trim: true,
    },
    originalName: {
      type: String,
      required: [true, 'Original filename is required'],
      trim: true,
    },
    mimeType: {
      type: String,
      required: [true, 'MIME type is required'],
    },
    size: {
      type: Number,
      required: [true, 'File size is required'],
      min: [0, 'File size cannot be negative'],
    },
    type: {
      type: String,
      enum: Object.values(MediaType),
      required: true,
    },
    url: {
      type: String,
      required: [true, 'URL is required'],
    },
    s3Key: {
      type: String,
    },
    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Uploader is required'],
    },
    relatedTo: {
      model: {
        type: String,
      },
      id: {
        type: Schema.Types.ObjectId,
      },
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
mediaSchema.index({ uploadedBy: 1 });
mediaSchema.index({ type: 1 });
mediaSchema.index({ 'relatedTo.model': 1, 'relatedTo.id': 1 });
mediaSchema.index({ createdAt: -1 });
mediaSchema.index({ s3Key: 1 }, { sparse: true });

// Virtual for human-readable file size
mediaSchema.virtual('sizeFormatted').get(function () {
  const bytes = this.size;
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i] || 'Bytes'}`;
});

const Media = mongoose.model<IMedia>('Media', mediaSchema);

export default Media;
