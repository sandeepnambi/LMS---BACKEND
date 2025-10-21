import mongoose, { Document, Schema } from 'mongoose';

export enum AssessmentType {
  QUIZ = 'quiz',
  ASSIGNMENT = 'assignment',
  EXAM = 'exam',
  PROJECT = 'project',
}

export enum QuestionType {
  MULTIPLE_CHOICE = 'multiple_choice',
  TRUE_FALSE = 'true_false',
  SHORT_ANSWER = 'short_answer',
  ESSAY = 'essay',
}

export interface IQuestion {
  _id: mongoose.Types.ObjectId;
  type: QuestionType;
  question: string;
  options?: string[]; // For multiple choice
  correctAnswer?: string | number; // For auto-graded questions
  points: number;
  order: number;
}

export interface IAssessment extends Document {
  _id: mongoose.Types.ObjectId;
  course: mongoose.Types.ObjectId;
  title: string;
  description?: string;
  type: AssessmentType;
  maxScore: number;
  passingScore?: number;
  dueDate?: Date;
  duration?: number; // Time limit in minutes
  attempts: number; // Max number of attempts allowed
  questions: IQuestion[];
  isPublished: boolean;
  instructions?: string;
  createdBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const questionSchema = new Schema<IQuestion>(
  {
    type: {
      type: String,
      enum: Object.values(QuestionType),
      required: true,
    },
    question: {
      type: String,
      required: [true, 'Question text is required'],
      trim: true,
    },
    options: [
      {
        type: String,
        trim: true,
      },
    ],
    correctAnswer: {
      type: Schema.Types.Mixed,
    },
    points: {
      type: Number,
      required: true,
      min: [0, 'Points cannot be negative'],
    },
    order: {
      type: Number,
      required: true,
    },
  },
  { _id: true }
);

const assessmentSchema = new Schema<IAssessment>(
  {
    course: {
      type: Schema.Types.ObjectId,
      ref: 'Course',
      required: [true, 'Course is required'],
    },
    title: {
      type: String,
      required: [true, 'Assessment title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    type: {
      type: String,
      enum: Object.values(AssessmentType),
      required: true,
    },
    maxScore: {
      type: Number,
      required: true,
      min: [0, 'Max score cannot be negative'],
    },
    passingScore: {
      type: Number,
      min: [0, 'Passing score cannot be negative'],
    },
    dueDate: {
      type: Date,
    },
    duration: {
      type: Number,
      min: [1, 'Duration must be at least 1 minute'],
    },
    attempts: {
      type: Number,
      default: 1,
      min: [1, 'Must allow at least 1 attempt'],
    },
    questions: [questionSchema],
    isPublished: {
      type: Boolean,
      default: false,
    },
    instructions: {
      type: String,
      maxlength: [2000, 'Instructions cannot exceed 2000 characters'],
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes
assessmentSchema.index({ course: 1 });
assessmentSchema.index({ type: 1 });
assessmentSchema.index({ isPublished: 1 });
assessmentSchema.index({ dueDate: 1 });
assessmentSchema.index({ createdBy: 1 });

// Validate passing score doesn't exceed max score
assessmentSchema.pre('save', function (next) {
  if (this.passingScore && this.passingScore > this.maxScore) {
    next(new Error('Passing score cannot exceed max score'));
  }
  next();
});

// Virtual for question count
assessmentSchema.virtual('questionCount').get(function () {
  return this.questions.length;
});

const Assessment = mongoose.model<IAssessment>('Assessment', assessmentSchema);

export default Assessment;
