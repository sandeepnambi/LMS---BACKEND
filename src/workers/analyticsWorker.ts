import { Worker, Job } from 'bullmq';
import { config } from '../config';
import logger from '../utils/logger';
import { courseAnalytics } from '../analytics/courseAnalytics';
import { learnerAnalytics } from '../analytics/learnerAnalytics';
import { assessmentAnalytics } from '../analytics/assessmentAnalytics';

interface AnalyticsJob {
  type: 'course_performance' | 'learner_progress' | 'assessment_stats';
  resourceId: string;
  params?: Record<string, any>;
}

const connection = {
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password,
};

export const analyticsWorker = new Worker(
  'analytics-queue',
  async (job: Job<AnalyticsJob>) => {
    logger.info('Processing analytics job', { jobId: job.id, type: job.data.type });

    try {
      let result;

      switch (job.data.type) {
        case 'course_performance':
          result = await courseAnalytics.getCoursePerformance(job.data.resourceId);
          break;

        case 'learner_progress':
          result = await learnerAnalytics.getLearnerProgress(job.data.resourceId);
          break;

        case 'assessment_stats':
          result = await assessmentAnalytics.getAssessmentStatistics(job.data.resourceId);
          break;

        default:
          throw new Error(`Unknown analytics job type: ${job.data.type}`);
      }

      logger.info('Analytics job completed', {
        jobId: job.id,
        type: job.data.type,
      });

      return { success: true, data: result };
    } catch (error) {
      logger.error('Analytics job failed', { jobId: job.id, error });
      throw error;
    }
  },
  {
    connection,
    concurrency: 3,
  }
);

analyticsWorker.on('completed', (job) => {
  logger.info('Analytics job completed', { jobId: job.id });
});

analyticsWorker.on('failed', (job, err) => {
  logger.error('Analytics job failed', { jobId: job?.id, error: err });
});

export default analyticsWorker;
