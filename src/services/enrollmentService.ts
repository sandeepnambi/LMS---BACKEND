import Enrollment, { IEnrollment, EnrollmentStatus } from '../models/Enrollment';
import courseService from './courseService';
import { NotFoundError, ConflictError, ValidationError } from '../utils/AppError';
import { PaginationOptions, calculateSkip } from '../utils/pagination';
import logger from '../utils/logger';

export interface CreateEnrollmentData {
  studentId: string;
  courseId: string;
}

export interface UpdateProgressData {
  moduleId: string;
  progressPercentage: number;
  completedAt?: Date;
}

export class EnrollmentService {
  async enrollStudent(data: CreateEnrollmentData): Promise<IEnrollment> {
    // Check if course exists
    const course = await courseService.getCourseById(data.courseId, false);

    // Check if course is published
    if (course.status !== 'published') {
      throw new ValidationError('Cannot enroll in unpublished course');
    }

    // Check if enrollment is full
    if (course.maxEnrollments && course.enrollmentCount >= course.maxEnrollments) {
      throw new ConflictError('Course enrollment is full');
    }

    // Check if already enrolled
    const existingEnrollment = await Enrollment.findOne({
      student: data.studentId,
      course: data.courseId,
    });

    if (existingEnrollment) {
      if (existingEnrollment.status === EnrollmentStatus.ACTIVE) {
        throw new ConflictError('Already enrolled in this course');
      }
      if (existingEnrollment.status === EnrollmentStatus.COMPLETED) {
        throw new ConflictError('Course already completed');
      }
      
      // Re-enroll if previously dropped
      existingEnrollment.status = EnrollmentStatus.ACTIVE;
      existingEnrollment.enrolledAt = new Date();
      existingEnrollment.droppedAt = undefined;
      await existingEnrollment.save();

      await courseService.incrementEnrollmentCount(data.courseId);

      logger.info('Student re-enrolled in course', {
        studentId: data.studentId,
        courseId: data.courseId,
      });

      return existingEnrollment;
    }

    // Create new enrollment
    const enrollment = await Enrollment.create({
      student: data.studentId,
      course: data.courseId,
      status: EnrollmentStatus.ACTIVE,
      enrolledAt: new Date(),
    });

    // Increment course enrollment count
    await courseService.incrementEnrollmentCount(data.courseId);

    logger.info('Student enrolled in course', {
      studentId: data.studentId,
      courseId: data.courseId,
    });

    return enrollment;
  }

  async getEnrollment(enrollmentId: string): Promise<IEnrollment> {
    const enrollment = await Enrollment.findById(enrollmentId)
      .populate('student', 'firstName lastName email profileImage')
      .populate('course', 'title description instructor thumbnailUrl');

    if (!enrollment) {
      throw new NotFoundError('Enrollment');
    }

    return enrollment;
  }

  async getStudentEnrollments(
    studentId: string,
    status?: EnrollmentStatus,
    pagination?: PaginationOptions
  ): Promise<{ enrollments: IEnrollment[]; total: number }> {
    const query: Record<string, unknown> = { student: studentId };

    if (status) {
      query.status = status;
    }

    if (pagination) {
      const [enrollments, total] = await Promise.all([
        Enrollment.find(query)
          .populate('course', 'title description instructor thumbnailUrl level category')
          .sort({ enrolledAt: -1 })
          .skip(calculateSkip(pagination.page, pagination.limit))
          .limit(pagination.limit),
        Enrollment.countDocuments(query),
      ]);

      return { enrollments, total };
    }

    const enrollments = await Enrollment.find(query)
      .populate('course', 'title description instructor thumbnailUrl level category')
      .sort({ enrolledAt: -1 });

    return { enrollments, total: enrollments.length };
  }

  async getCourseEnrollments(
    courseId: string,
    pagination: PaginationOptions
  ): Promise<{ enrollments: IEnrollment[]; total: number }> {
    const query = { course: courseId };

    const [enrollments, total] = await Promise.all([
      Enrollment.find(query)
        .populate('student', 'firstName lastName email profileImage')
        .sort({ enrolledAt: -1 })
        .skip(calculateSkip(pagination.page, pagination.limit))
        .limit(pagination.limit),
      Enrollment.countDocuments(query),
    ]);

    return { enrollments, total };
  }

  async updateProgress(
    enrollmentId: string,
    progressData: UpdateProgressData
  ): Promise<IEnrollment> {
    const enrollment = await Enrollment.findById(enrollmentId);

    if (!enrollment) {
      throw new NotFoundError('Enrollment');
    }

    // Find existing progress for module
    const existingProgressIndex = enrollment.progress.findIndex(
      (p) => p.moduleId.toString() === progressData.moduleId
    );

    if (existingProgressIndex >= 0) {
      // Update existing progress
      const progressItem = enrollment.progress[existingProgressIndex];
      if (progressItem) {
        progressItem.progressPercentage = progressData.progressPercentage;
        if (progressData.completedAt) {
          progressItem.completedAt = progressData.completedAt;
        }
      }
    } else {
      // Add new progress
      enrollment.progress.push({
        moduleId: progressData.moduleId as any,
        progressPercentage: progressData.progressPercentage,
        completedAt: progressData.completedAt,
      });
    }

    // Calculate overall progress
    if (enrollment.progress.length > 0) {
      const totalProgress = enrollment.progress.reduce(
        (sum, p) => sum + p.progressPercentage,
        0
      );
      enrollment.overallProgress = Math.round(totalProgress / enrollment.progress.length);
    }

    await enrollment.save();

    logger.info('Enrollment progress updated', {
      enrollmentId,
      moduleId: progressData.moduleId,
    });

    return enrollment;
  }

  async dropEnrollment(enrollmentId: string, studentId: string): Promise<IEnrollment> {
    const enrollment = await Enrollment.findById(enrollmentId);

    if (!enrollment) {
      throw new NotFoundError('Enrollment');
    }

    if (enrollment.student.toString() !== studentId) {
      throw new ValidationError('Cannot drop another student\'s enrollment');
    }

    if (enrollment.status !== EnrollmentStatus.ACTIVE) {
      throw new ValidationError('Can only drop active enrollments');
    }

    enrollment.status = EnrollmentStatus.DROPPED;
    enrollment.droppedAt = new Date();
    await enrollment.save();

    // Decrement course enrollment count
    await courseService.decrementEnrollmentCount(enrollment.course.toString());

    logger.info('Enrollment dropped', { enrollmentId, studentId });

    return enrollment;
  }

  async assignGrade(enrollmentId: string, grade: number): Promise<IEnrollment> {
    const enrollment = await Enrollment.findById(enrollmentId);

    if (!enrollment) {
      throw new NotFoundError('Enrollment');
    }

    if (grade < 0 || grade > 100) {
      throw new ValidationError('Grade must be between 0 and 100');
    }

    enrollment.grade = grade;
    await enrollment.save();

    logger.info('Grade assigned', { enrollmentId, grade });

    return enrollment;
  }

  async markAsCompleted(enrollmentId: string, certificateUrl?: string): Promise<IEnrollment> {
    const enrollment = await Enrollment.findById(enrollmentId);

    if (!enrollment) {
      throw new NotFoundError('Enrollment');
    }

    enrollment.status = EnrollmentStatus.COMPLETED;
    enrollment.completedAt = new Date();
    enrollment.overallProgress = 100;
    if (certificateUrl) {
      enrollment.certificateUrl = certificateUrl;
    }

    await enrollment.save();

    logger.info('Enrollment marked as completed', { enrollmentId });

    return enrollment;
  }
}

export default new EnrollmentService();
