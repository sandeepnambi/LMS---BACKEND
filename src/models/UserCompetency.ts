import mongoose, { Document, Schema } from 'mongoose';

export interface IUserCompetency extends Document {
  interval?: number;
  easeFactor?: number;
  repetitions?: number;
  user: mongoose.Types.ObjectId;
  competency: mongoose.Types.ObjectId;
  masteryScore: number; // 0-1 scale
  confidence: number; // 0-1 scale
  lastPracticed: Date;
  nextReview: Date;
  history: Array<{
    score: number;
    timestamp: Date;
    activityType: string;
    activityId: mongoose.Types.ObjectId;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const userCompetencySchema = new Schema<IUserCompetency>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    competency: {
      type: Schema.Types.ObjectId,
      ref: 'Competency',
      required: true,
    },
    masteryScore: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      max: 1,
    },
    confidence: {
      type: Number,
      required: true,
      default: 0.5,
      min: 0,
      max: 1,
    },
    lastPracticed: {
      type: Date,
      default: Date.now,
    },
    nextReview: {
      type: Date,
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000), // Default to 1 day later
    },
    history: [
      {
        score: { type: Number, required: true },
        timestamp: { type: Date, default: Date.now },
        activityType: { type: String, required: true }, // e.g., 'quiz', 'assignment', 'practice'
        activityId: { type: Schema.Types.ObjectId, required: true },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Compound index for user-competency pair
userCompetencySchema.index({ user: 1, competency: 1 }, { unique: true });

// Index for review scheduling
userCompetencySchema.index({ user: 1, nextReview: 1 });

export default mongoose.model<IUserCompetency>('UserCompetency', userCompetencySchema);
