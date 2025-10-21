import mongoose, { Document, Schema } from 'mongoose';

export enum CourseLevel {
  BEGINNER = 'beginner',
  INTERMEDIATE = 'intermediate',
  ADVANCED = 'advanced',
}

export enum CourseStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
}

export interface IModule {
  _id?: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  order: number;
  duration?: number; // in minutes
  resources?: string[];
}

export interface ICourse extends Document {
  _id: mongoose.Types.ObjectId;
  title: string;
  description: string;
  instructor: mongoose.Types.ObjectId;
  category: string;
  level: CourseLevel;
  status: CourseStatus;
  thumbnailUrl?: string;
  price: number;
  duration?: number; // Total duration in hours
  modules: IModule[];
  tags: string[];
  enrollmentCount: number;
  maxEnrollments?: number;
  startDate?: Date;
  endDate?: Date;
  prerequisites?: string[];
  learningOutcomes?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const moduleSchema = new Schema<IModule>(
  {
    title: {
      type: String,
      required: [true, 'Module title is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    order: {
      type: Number,
      required: true,
    },
    duration: {
      type: Number,
      min: [0, 'Duration cannot be negative'],
    },
    resources: [
      {
        type: String,
      },
    ],
  },
  { _id: true }
);

const courseSchema = new Schema<ICourse>(
  {
    title: {
      type: String,
      required: [true, 'Course title is required'],
      trim: true,
      maxlength: [200, 'Course title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Course description is required'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    instructor: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Instructor is required'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    level: {
      type: String,
      enum: Object.values(CourseLevel),
      default: CourseLevel.BEGINNER,
    },
    status: {
      type: String,
      enum: Object.values(CourseStatus),
      default: CourseStatus.DRAFT,
    },
    thumbnailUrl: {
      type: String,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
      default: 0,
    },
    duration: {
      type: Number,
      min: [0, 'Duration cannot be negative'],
    },
    modules: [moduleSchema],
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    enrollmentCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxEnrollments: {
      type: Number,
      min: [1, 'Max enrollments must be at least 1'],
    },
    startDate: {
      type: Date,
    },
    endDate: {
      type: Date,
    },
    prerequisites: [
      {
        type: String,
        trim: true,
      },
    ],
    learningOutcomes: [
      {
        type: String,
        trim: true,
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
courseSchema.index({ instructor: 1 });
courseSchema.index({ category: 1 });
courseSchema.index({ level: 1 });
courseSchema.index({ status: 1 });
courseSchema.index({ tags: 1 });
courseSchema.index({ title: 'text', description: 'text' });

// Virtual for checking if enrollment is full
courseSchema.virtual('isFull').get(function () {
  if (!this.maxEnrollments) return false;
  return this.enrollmentCount >= this.maxEnrollments;
});

// Validate end date is after start date
courseSchema.pre('save', function (next) {
  if (this.startDate && this.endDate && this.endDate <= this.startDate) {
    next(new Error('End date must be after start date'));
  }
  next();
});

const Course = mongoose.model<ICourse>('Course', courseSchema);

export default Course;
