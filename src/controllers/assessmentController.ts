import { Response } from 'express';
import { z } from 'zod';
import assessmentService from '../services/assessmentService';
import { AuthRequest } from '../types/express';
import { sendSuccess } from '../utils/apiResponse';
import { objectIdSchema } from '../utils/validators';
import { AssessmentType } from '../models/Assessment';

const createAssessmentSchema = z.object({
  course: objectIdSchema,
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  type: z.nativeEnum(AssessmentType),
  maxScore: z.number().min(0),
  passingScore: z.number().min(0).optional(),
  dueDate: z.string().datetime().or(z.date()).optional(),
  duration: z.number().min(1).optional(),
  attempts: z.number().min(1).optional(),
  questions: z.array(z.any()),
  instructions: z.string().max(2000).optional(),
});

export class AssessmentController {
  async createAssessment(req: AuthRequest, res: Response): Promise<void> {
    const data = createAssessmentSchema.parse(req.body);
    const processedData = {
      ...data,
      dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
    };
    const assessment = await assessmentService.createAssessment(processedData, req.user!._id.toString());
    sendSuccess(res, assessment, 'Assessment created successfully', 201);
  }

  async getAssessment(req: AuthRequest, res: Response): Promise<void> {
    const { id } = z.object({ id: objectIdSchema }).parse(req.params);
    const assessment = await assessmentService.getAssessmentById(id);
    sendSuccess(res, assessment, 'Assessment retrieved successfully');
  }

  async getCourseAssessments(req: AuthRequest, res: Response): Promise<void> {
    const { courseId } = z.object({ courseId: objectIdSchema }).parse(req.params);
    const assessments = await assessmentService.getCourseAssessments(courseId);
    sendSuccess(res, assessments, 'Assessments retrieved successfully');
  }

  async updateAssessment(req: AuthRequest, res: Response): Promise<void> {
    const { id } = z.object({ id: objectIdSchema }).parse(req.params);
    const updates = req.body;
    const assessment = await assessmentService.updateAssessment(id, updates);
    sendSuccess(res, assessment, 'Assessment updated successfully');
  }

  async deleteAssessment(req: AuthRequest, res: Response): Promise<void> {
    const { id } = z.object({ id: objectIdSchema }).parse(req.params);
    await assessmentService.deleteAssessment(id);
    sendSuccess(res, null, 'Assessment deleted successfully');
  }

  async publishAssessment(req: AuthRequest, res: Response): Promise<void> {
    const { id } = z.object({ id: objectIdSchema }).parse(req.params);
    const assessment = await assessmentService.publishAssessment(id);
    sendSuccess(res, assessment, 'Assessment published successfully');
  }
}

export default new AssessmentController();
