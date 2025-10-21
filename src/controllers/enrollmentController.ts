import { Response } from 'express';
import { z } from 'zod';
import enrollmentService from '../services/enrollmentService';
import { AuthRequest } from '../types/express';
import { sendSuccess, sendPaginatedResponse } from '../utils/apiResponse';
import { objectIdSchema } from '../utils/validators';
import { paginationSchema, getPaginationOptions } from '../utils/pagination';
import { EnrollmentStatus } from '../models/Enrollment';

const enrollSchema = z.object({
  courseId: objectIdSchema,
});

const updateProgressSchema = z.object({
  moduleId: objectIdSchema,
  progressPercentage: z.number().min(0).max(100),
  completedAt: z.string().datetime().or(z.date()).optional(),
});

export class EnrollmentController {
  async enrollInCourse(req: AuthRequest, res: Response): Promise<void> {
    const { courseId } = enrollSchema.parse(req.body);
    const enrollment = await enrollmentService.enrollStudent({
      studentId: req.user!._id.toString(),
      courseId,
    });
    sendSuccess(res, enrollment, 'Enrolled successfully', 201);
  }

  async getMyEnrollments(req: AuthRequest, res: Response): Promise<void> {
    const status = req.query.status as EnrollmentStatus | undefined;
    const pagination = getPaginationOptions(paginationSchema.parse(req.query));
    const { enrollments, total } = await enrollmentService.getStudentEnrollments(
      req.user!._id.toString(),
      status,
      pagination
    );
    sendPaginatedResponse(res, enrollments, pagination.page, pagination.limit, total);
  }

  async getEnrollment(req: AuthRequest, res: Response): Promise<void> {
    const { id } = z.object({ id: objectIdSchema }).parse(req.params);
    const enrollment = await enrollmentService.getEnrollment(id);
    sendSuccess(res, enrollment, 'Enrollment retrieved successfully');
  }

  async updateProgress(req: AuthRequest, res: Response): Promise<void> {
    const { id } = z.object({ id: objectIdSchema }).parse(req.params);
    const progressData = updateProgressSchema.parse(req.body);
    const processedData = {
      ...progressData,
      completedAt: progressData.completedAt ? new Date(progressData.completedAt) : undefined,
    };
    const enrollment = await enrollmentService.updateProgress(id, processedData);
    sendSuccess(res, enrollment, 'Progress updated successfully');
  }

  async dropEnrollment(req: AuthRequest, res: Response): Promise<void> {
    const { id } = z.object({ id: objectIdSchema }).parse(req.params);
    const enrollment = await enrollmentService.dropEnrollment(id, req.user!._id.toString());
    sendSuccess(res, enrollment, 'Enrollment dropped successfully');
  }

  async getCourseEnrollments(req: AuthRequest, res: Response): Promise<void> {
    const { courseId } = z.object({ courseId: objectIdSchema }).parse(req.params);
    const pagination = getPaginationOptions(paginationSchema.parse(req.query));
    const { enrollments, total } = await enrollmentService.getCourseEnrollments(courseId, pagination);
    sendPaginatedResponse(res, enrollments, pagination.page, pagination.limit, total);
  }
}

export default new EnrollmentController();
