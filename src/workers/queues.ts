import { Queue } from 'bullmq';
import { config } from '../config';

const connection = {
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password,
};

export const contentIngestionQueue = new Queue('content-ingestion', {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: 100,
    removeOnFail: 50,
  },
});

export const emailQueue = new Queue('email-queue', {
  connection,
  defaultJobOptions: {
    attempts: 5,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: 1000,
    removeOnFail: 100,
  },
});

export const analyticsQueue = new Queue('analytics-queue', {
  connection,
  defaultJobOptions: {
    attempts: 2,
    backoff: {
      type: 'fixed',
      delay: 10000,
    },
    removeOnComplete: 50,
    removeOnFail: 25,
  },
});

export const addContentIngestionJob = async (data: any) => {
  return contentIngestionQueue.add('ingest-content', data);
};

export const addEmailJob = async (data: any) => {
  return emailQueue.add('send-email', data);
};

export const addAnalyticsJob = async (data: any) => {
  return analyticsQueue.add('generate-analytics', data);
};
