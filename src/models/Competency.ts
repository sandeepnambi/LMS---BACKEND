import mongoose, { Document, Schema } from 'mongoose';

export interface ICompetency extends Document {
  name: string;
  description: string;
  category: string;
  parentCompetency?: string;
  createdAt: Date;
  updatedAt: Date;
}

const competencySchema = new Schema<ICompetency>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    description: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      required: true,
      enum: ['knowledge', 'skill', 'ability', 'behavior'],
    },
    parentCompetency: {
      type: String,
      ref: 'Competency',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual for child competencies
competencySchema.virtual('children', {
  ref: 'Competency',
  localField: '_id',
  foreignField: 'parentCompetency',
});

// Indexes
competencySchema.index({ name: 'text', description: 'text' });

export default mongoose.model<ICompetency>('Competency', competencySchema);
