import { courseAnalytics } from '../analytics/courseAnalytics';
import { learnerAnalytics } from '../analytics/learnerAnalytics';
import { assessmentAnalytics } from '../analytics/assessmentAnalytics';
import logger from '../utils/logger';

export class AnalyticsService {
  async getCoursePerformance(courseId: string) {
    logger.info('Fetching course performance analytics', { courseId });
    return courseAnalytics.getCoursePerformance(courseId);
  }

  async getEnrollmentTrends(courseId: string, startDate: Date, endDate: Date) {
    logger.info('Fetching enrollment trends', { courseId });
    return courseAnalytics.getEnrollmentTrends(courseId, startDate, endDate);
  }

  async getLearnerProgress(studentId: string) {
    logger.info('Fetching learner progress', { studentId });
    return learnerAnalytics.getLearnerProgress(studentId);
  }

  async getLearnerPerformance(studentId: string) {
    logger.info('Fetching learner performance', { studentId });
    return learnerAnalytics.getLearnerPerformance(studentId);
  }

  async getAssessmentStatistics(assessmentId: string) {
    logger.info('Fetching assessment statistics', { assessmentId });
    return assessmentAnalytics.getAssessmentStatistics(assessmentId);
  }

  async getInstructorDashboard(instructorId: string) {
    logger.info('Fetching instructor dashboard', { instructorId });
    return courseAnalytics.getInstructorDashboard(instructorId);
  }
}

export default new AnalyticsService();
