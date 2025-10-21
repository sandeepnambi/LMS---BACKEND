import Submission, { ISubmission, IAnswer } from '../models/Submission';
import Assessment from '../models/Assessment';
import { NotFoundError, ValidationError } from '../utils/AppError';
import logger from '../utils/logger';

export interface CreateSubmissionData {
  assessment: string;
  student: string;
  answers: IAnswer[];
  timeSpent?: number;
  attachments?: string[];
}

export class SubmissionService {
  async createSubmission(data: CreateSubmissionData): Promise<ISubmission> {
    const assessment = await Assessment.findById(data.assessment);
    if (!assessment) {
      throw new NotFoundError('Assessment');
    }

    // Check attempt count
    const previousSubmissions = await Submission.countDocuments({
      assessment: data.assessment,
      student: data.student,
    });

    if (previousSubmissions >= assessment.attempts) {
      throw new ValidationError('Maximum attempts reached');
    }

    const submission = await Submission.create({
      ...data,
      attempt: previousSubmissions + 1,
    });

    logger.info('Submission created', { submissionId: submission._id });
    return submission;
  }

  async getSubmissionById(submissionId: string): Promise<ISubmission> {
    const submission = await Submission.findById(submissionId)
      .populate('assessment')
      .populate('student', 'firstName lastName email');

    if (!submission) {
      throw new NotFoundError('Submission');
    }

    return submission;
  }

  async getStudentSubmissions(studentId: string, assessmentId: string): Promise<ISubmission[]> {
    return Submission.find({ student: studentId, assessment: assessmentId }).sort({ attempt: 1 });
  }

  async gradeSubmission(submissionId: string, score: number, feedback?: string): Promise<ISubmission> {
    const submission = await Submission.findById(submissionId);
    if (!submission) {
      throw new NotFoundError('Submission');
    }

    submission.score = score;
    if (feedback) {
      submission.feedback = feedback;
    }
    await submission.save();

    logger.info('Submission graded', { submissionId, score });
    return submission;
  }
}

export default new SubmissionService();
