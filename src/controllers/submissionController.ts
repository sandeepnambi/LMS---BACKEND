import { Response } from 'express';
import { z } from 'zod';
import { Types } from 'mongoose';
import submissionService from '../services/submissionService';
import { AuthRequest } from '../types/express';
import { sendSuccess } from '../utils/apiResponse';
import { objectIdSchema } from '../utils/validators';

const createSubmissionSchema = z.object({
  assessment: objectIdSchema,
  answers: z.array(z.object({
    questionId: objectIdSchema,
    answer: z.any(),
  })),
  timeSpent: z.number().min(0).optional(),
  attachments: z.array(z.string()).optional(),
});

const gradeSubmissionSchema = z.object({
  score: z.number().min(0),
  feedback: z.string().max(2000).optional(),
});

export class SubmissionController {
  async createSubmission(req: AuthRequest, res: Response): Promise<void> {
    const data = createSubmissionSchema.parse(req.body);
    const submission = await submissionService.createSubmission({
      ...data,
      student: req.user!._id.toString(),
      answers: data.answers.map(answer => ({
        questionId: new Types.ObjectId(answer.questionId),
        answer: answer.answer,
      })),
    });
    sendSuccess(res, submission, 'Submission created successfully', 201);
  }

  async getSubmission(req: AuthRequest, res: Response): Promise<void> {
    const { id } = z.object({ id: objectIdSchema }).parse(req.params);
    const submission = await submissionService.getSubmissionById(id);
    sendSuccess(res, submission, 'Submission retrieved successfully');
  }

  async getMySubmissions(req: AuthRequest, res: Response): Promise<void> {
    const { assessmentId } = z.object({ assessmentId: objectIdSchema }).parse(req.params);
    const submissions = await submissionService.getStudentSubmissions(req.user!._id.toString(), assessmentId);
    sendSuccess(res, submissions, 'Submissions retrieved successfully');
  }

  async gradeSubmission(req: AuthRequest, res: Response): Promise<void> {
    const { id } = z.object({ id: objectIdSchema }).parse(req.params);
    const { score, feedback } = gradeSubmissionSchema.parse(req.body);
    const submission = await submissionService.gradeSubmission(id, score, feedback);
    sendSuccess(res, submission, 'Submission graded successfully');
  }
}

export default new SubmissionController();
