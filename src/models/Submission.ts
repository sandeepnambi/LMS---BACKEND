import mongoose, { Document, Schema } from 'mongoose';

export enum SubmissionStatus {
  SUBMITTED = 'submitted',
  GRADED = 'graded',
  LATE = 'late',
  PENDING = 'pending',
}

export interface IAnswer {
  questionId: mongoose.Types.ObjectId;
  answer: string | number | string[];
  pointsEarned?: number;
  feedback?: string;
}

export interface ISubmission extends Document {
  _id: mongoose.Types.ObjectId;
  assessment: mongoose.Types.ObjectId;
  student: mongoose.Types.ObjectId;
  answers: IAnswer[];
  score?: number;
  status: SubmissionStatus;
  submittedAt: Date;
  gradedAt?: Date;
  gradedBy?: mongoose.Types.ObjectId;
  attempt: number;
  timeSpent?: number; // Time spent in minutes
  feedback?: string;
  attachments?: string[]; // URLs to uploaded files
  createdAt: Date;
  updatedAt: Date;
}

const answerSchema = new Schema<IAnswer>(
  {
    questionId: {
      type: Schema.Types.ObjectId,
      required: true,
    },
    answer: {
      type: Schema.Types.Mixed,
      required: true,
    },
    pointsEarned: {
      type: Number,
      min: 0,
    },
    feedback: {
      type: String,
      maxlength: [500, 'Feedback cannot exceed 500 characters'],
    },
  },
  { _id: false }
);

const submissionSchema = new Schema<ISubmission>(
  {
    assessment: {
      type: Schema.Types.ObjectId,
      ref: 'Assessment',
      required: [true, 'Assessment is required'],
    },
    student: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Student is required'],
    },
    answers: [answerSchema],
    score: {
      type: Number,
      min: 0,
    },
    status: {
      type: String,
      enum: Object.values(SubmissionStatus),
      default: SubmissionStatus.PENDING,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    gradedAt: {
      type: Date,
    },
    gradedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    attempt: {
      type: Number,
      required: true,
      min: 1,
    },
    timeSpent: {
      type: Number,
      min: 0,
    },
    feedback: {
      type: String,
      maxlength: [2000, 'Feedback cannot exceed 2000 characters'],
    },
    attachments: [
      {
        type: String,
      },
    ],
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Compound indexes
submissionSchema.index({ assessment: 1, student: 1, attempt: 1 }, { unique: true });
submissionSchema.index({ assessment: 1 });
submissionSchema.index({ student: 1 });
submissionSchema.index({ status: 1 });
submissionSchema.index({ submittedAt: -1 });

// Update status when graded
submissionSchema.pre('save', function (next) {
  if (this.score !== undefined && !this.gradedAt) {
    this.gradedAt = new Date();
    this.status = SubmissionStatus.GRADED;
  }
  next();
});

// Virtual for percentage score
submissionSchema.virtual('percentageScore').get(function () {
  if (!this.score) return 0;
  return this.score;
});

const Submission = mongoose.model<ISubmission>('Submission', submissionSchema);

export default Submission;
