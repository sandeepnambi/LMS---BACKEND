import { Worker, Job } from 'bullmq';
import { config } from '../config';
import logger from '../utils/logger';
import ingestRunner, { IngestionJob } from '../ingestion/ingestRunner';

const connection = {
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password,
};

export const contentWorker = new Worker(
  'content-ingestion',
  async (job: Job<IngestionJob & { userId?: string }>) => {
    logger.info('Processing content ingestion job', { jobId: job.id, data: job.data });

    try {
      const count = await ingestRunner.runIngestion(job.data, job.data.userId);

      logger.info('Content ingestion job completed', {
        jobId: job.id,
        contentCreated: count,
      });

      return { success: true, contentCreated: count };
    } catch (error) {
      logger.error('Content ingestion job failed', { jobId: job.id, error });
      throw error;
    }
  },
  {
    connection,
    concurrency: 5,
    limiter: {
      max: 10,
      duration: 60000, // 10 jobs per minute
    },
  }
);

contentWorker.on('completed', (job) => {
  logger.info('Content ingestion job completed', { jobId: job.id });
});

contentWorker.on('failed', (job, err) => {
  logger.error('Content ingestion job failed', { jobId: job?.id, error: err });
});

export default contentWorker;
