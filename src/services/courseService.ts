import Course, { ICourse, CourseStatus, CourseLevel } from '../models/Course';
import { NotFoundError, AuthorizationError } from '../utils/AppError';
import { PaginationOptions, calculateSkip } from '../utils/pagination';
import logger from '../utils/logger';

export interface CreateCourseData {
  title: string;
  description: string;
  instructor: string;
  category: string;
  level?: CourseLevel;
  price?: number;
  duration?: number;
  thumbnailUrl?: string;
  modules?: ICourse['modules'];
  tags?: string[];
  maxEnrollments?: number;
  startDate?: Date;
  endDate?: Date;
  prerequisites?: string[];
  learningOutcomes?: string[];
}

export interface UpdateCourseData extends Partial<CreateCourseData> {
  status?: CourseStatus;
}

export interface CourseFilters {
  category?: string;
  level?: CourseLevel;
  status?: CourseStatus;
  instructor?: string;
  tags?: string[];
  minPrice?: number;
  maxPrice?: number;
  search?: string;
}

export class CourseService {
  async createCourse(data: CreateCourseData, instructorId: string): Promise<ICourse> {
    const course = await Course.create({
      ...data,
      instructor: instructorId,
    });

    logger.info('Course created', { courseId: course._id, instructorId });

    return course;
  }

  async getCourseById(courseId: string, populateInstructor = true): Promise<ICourse> {
    let query = Course.findById(courseId);

    if (populateInstructor) {
      query = query.populate('instructor', 'firstName lastName email profileImage');
    }

    const course = await query;

    if (!course) {
      throw new NotFoundError('Course');
    }

    return course;
  }

  async getCourses(
    filters: CourseFilters,
    pagination: PaginationOptions
  ): Promise<{ courses: ICourse[]; total: number }> {
    const query: Record<string, unknown> = {};

    // Apply filters
    if (filters.category) {
      query.category = filters.category;
    }

    if (filters.level) {
      query.level = filters.level;
    }

    if (filters.status) {
      query.status = filters.status;
    }

    if (filters.instructor) {
      query.instructor = filters.instructor;
    }

    if (filters.tags && filters.tags.length > 0) {
      query.tags = { $in: filters.tags };
    }

    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      query.price = {};
      if (filters.minPrice !== undefined) {
        (query.price as Record<string, number>).$gte = filters.minPrice;
      }
      if (filters.maxPrice !== undefined) {
        (query.price as Record<string, number>).$lte = filters.maxPrice;
      }
    }

    if (filters.search) {
      query.$text = { $search: filters.search };
    }

    // Build sort
    const sort: Record<string, 1 | -1> = {};
    if (pagination.sortBy) {
      sort[pagination.sortBy] = pagination.sortOrder === 'asc' ? 1 : -1;
    } else {
      sort.createdAt = -1;
    }

    const [courses, total] = await Promise.all([
      Course.find(query)
        .populate('instructor', 'firstName lastName email profileImage')
        .sort(sort)
        .skip(calculateSkip(pagination.page, pagination.limit))
        .limit(pagination.limit),
      Course.countDocuments(query),
    ]);

    return { courses, total };
  }

  async updateCourse(
    courseId: string,
    updates: UpdateCourseData,
    userId: string,
    userRole: string
  ): Promise<ICourse> {
    const course = await Course.findById(courseId);

    if (!course) {
      throw new NotFoundError('Course');
    }

    // Check authorization - only instructor or admin can update
    if (userRole !== 'admin' && course.instructor.toString() !== userId) {
      throw new AuthorizationError('Only the course instructor or admin can update this course');
    }

    Object.assign(course, updates);
    await course.save();

    logger.info('Course updated', { courseId: course._id, userId });

    return course;
  }

  async deleteCourse(courseId: string, userId: string, userRole: string): Promise<void> {
    const course = await Course.findById(courseId);

    if (!course) {
      throw new NotFoundError('Course');
    }

    // Check authorization
    if (userRole !== 'admin' && course.instructor.toString() !== userId) {
      throw new AuthorizationError('Only the course instructor or admin can delete this course');
    }

    await Course.findByIdAndDelete(courseId);

    logger.info('Course deleted', { courseId, userId });
  }

  async addModule(courseId: string, moduleData: ICourse['modules'][0]): Promise<ICourse> {
    const course = await Course.findById(courseId);

    if (!course) {
      throw new NotFoundError('Course');
    }

    course.modules.push(moduleData);
    await course.save();

    logger.info('Module added to course', { courseId, moduleTitle: moduleData.title });

    return course;
  }

  async updateModule(
    courseId: string,
    moduleId: string,
    updates: Partial<ICourse['modules'][0]>
  ): Promise<ICourse> {
    const course = await Course.findById(courseId);

    if (!course) {
      throw new NotFoundError('Course');
    }

    const module = course.modules.find(m => m._id?.toString() === moduleId);
    if (!module) {
      throw new NotFoundError('Module');
    }

    Object.assign(module, updates);
    await course.save();

    logger.info('Module updated', { courseId, moduleId });

    return course;
  }

  async deleteModule(courseId: string, moduleId: string): Promise<ICourse> {
    const course = await Course.findById(courseId);

    if (!course) {
      throw new NotFoundError('Course');
    }

    course.modules = course.modules.filter((m) => m._id && m._id.toString() !== moduleId);
    await course.save();

    logger.info('Module deleted', { courseId, moduleId });

    return course;
  }

  async incrementEnrollmentCount(courseId: string): Promise<void> {
    await Course.findByIdAndUpdate(courseId, { $inc: { enrollmentCount: 1 } });
  }

  async decrementEnrollmentCount(courseId: string): Promise<void> {
    await Course.findByIdAndUpdate(courseId, { $inc: { enrollmentCount: -1 } });
  }

  async getInstructorCourses(instructorId: string): Promise<ICourse[]> {
    return Course.find({ instructor: instructorId }).sort({ createdAt: -1 });
  }
}

export default new CourseService();
