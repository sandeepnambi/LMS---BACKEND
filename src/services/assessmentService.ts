import Assessment, { IAssessment, AssessmentType } from '../models/Assessment';
import { NotFoundError } from '../utils/AppError';
import logger from '../utils/logger';

export interface CreateAssessmentData {
  course: string;
  title: string;
  description?: string;
  type: AssessmentType;
  maxScore: number;
  passingScore?: number;
  dueDate?: Date;
  duration?: number;
  attempts?: number;
  questions: IAssessment['questions'];
  instructions?: string;
}

export class AssessmentService {
  async createAssessment(data: CreateAssessmentData, instructorId: string): Promise<IAssessment> {
    const assessment = await Assessment.create({
      ...data,
      createdBy: instructorId,
    });

    logger.info('Assessment created', { assessmentId: assessment._id, instructorId });
    return assessment;
  }

  async getAssessmentById(assessmentId: string): Promise<IAssessment> {
    const assessment = await Assessment.findById(assessmentId).populate('course', 'title');
    if (!assessment) {
      throw new NotFoundError('Assessment');
    }
    return assessment;
  }

  async getCourseAssessments(courseId: string): Promise<IAssessment[]> {
    return Assessment.find({ course: courseId, isPublished: true }).sort({ createdAt: -1 });
  }

  async updateAssessment(
    assessmentId: string,
    updates: Partial<CreateAssessmentData>
  ): Promise<IAssessment> {
    const assessment = await Assessment.findByIdAndUpdate(assessmentId, updates, {
      new: true,
      runValidators: true,
    });

    if (!assessment) {
      throw new NotFoundError('Assessment');
    }

    logger.info('Assessment updated', { assessmentId });
    return assessment;
  }

  async deleteAssessment(assessmentId: string): Promise<void> {
    await Assessment.findByIdAndDelete(assessmentId);
    logger.info('Assessment deleted', { assessmentId });
  }

  async publishAssessment(assessmentId: string): Promise<IAssessment> {
    const assessment = await Assessment.findById(assessmentId);
    if (!assessment) {
      throw new NotFoundError('Assessment');
    }

    assessment.isPublished = true;
    await assessment.save();

    logger.info('Assessment published', { assessmentId });
    return assessment;
  }
}

export default new AssessmentService();
