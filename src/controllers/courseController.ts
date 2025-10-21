import { Response } from 'express';
import { z } from 'zod';
import courseService from '../services/courseService';
import { AuthRequest } from '../types/express';
import { sendSuccess, sendPaginatedResponse } from '../utils/apiResponse';
import { objectIdSchema } from '../utils/validators';
import { paginationSchema, getPaginationOptions } from '../utils/pagination';
import { CourseLevel, CourseStatus } from '../models/Course';

const createCourseSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().min(1).max(2000),
  category: z.string().min(1),
  level: z.nativeEnum(CourseLevel).optional(),
  price: z.number().min(0).optional(),
  duration: z.number().min(0).optional(),
  thumbnailUrl: z.string().url().optional(),
  modules: z.array(z.any()).optional(),
  tags: z.array(z.string()).optional(),
  maxEnrollments: z.number().min(1).optional(),
  startDate: z.string().datetime().or(z.date()).optional(),
  endDate: z.string().datetime().or(z.date()).optional(),
  prerequisites: z.array(z.string()).optional(),
  learningOutcomes: z.array(z.string()).optional(),
});

export class CourseController {
  async createCourse(req: AuthRequest, res: Response): Promise<void> {
    const data = createCourseSchema.parse(req.body);
    const processedData = {
      ...data,
      instructor: req.user!._id.toString(),
      startDate: data.startDate ? new Date(data.startDate) : undefined,
      endDate: data.endDate ? new Date(data.endDate) : undefined,
    };
    const course = await courseService.createCourse(processedData, req.user!._id.toString());
    sendSuccess(res, course, 'Course created successfully', 201);
  }

  async getCourse(req: AuthRequest, res: Response): Promise<void> {
    const { id } = z.object({ id: objectIdSchema }).parse(req.params);
    const course = await courseService.getCourseById(id);
    sendSuccess(res, course, 'Course retrieved successfully');
  }

  async getCourses(req: AuthRequest, res: Response): Promise<void> {
    const filters = {
      category: req.query.category as string,
      level: req.query.level as CourseLevel,
      status: req.query.status as CourseStatus,
      instructor: req.query.instructor as string,
      tags: req.query.tags ? (req.query.tags as string).split(',') : undefined,
      search: req.query.search as string,
    };

    const pagination = getPaginationOptions(paginationSchema.parse(req.query));
    const { courses, total } = await courseService.getCourses(filters, pagination);

    sendPaginatedResponse(res, courses, pagination.page, pagination.limit, total);
  }

  async updateCourse(req: AuthRequest, res: Response): Promise<void> {
    const { id } = z.object({ id: objectIdSchema }).parse(req.params);
    const updates = req.body;
    const course = await courseService.updateCourse(id, updates, req.user!._id.toString(), req.user!.role);
    sendSuccess(res, course, 'Course updated successfully');
  }

  async deleteCourse(req: AuthRequest, res: Response): Promise<void> {
    const { id } = z.object({ id: objectIdSchema }).parse(req.params);
    await courseService.deleteCourse(id, req.user!._id.toString(), req.user!.role);
    sendSuccess(res, null, 'Course deleted successfully');
  }

  async addModule(req: AuthRequest, res: Response): Promise<void> {
    const { id } = z.object({ id: objectIdSchema }).parse(req.params);
    const moduleData = req.body;
    const course = await courseService.addModule(id, moduleData);
    sendSuccess(res, course, 'Module added successfully');
  }

  async getInstructorCourses(req: AuthRequest, res: Response): Promise<void> {
    const courses = await courseService.getInstructorCourses(req.user!._id.toString());
    sendSuccess(res, courses, 'Instructor courses retrieved successfully');
  }
}

export default new CourseController();
