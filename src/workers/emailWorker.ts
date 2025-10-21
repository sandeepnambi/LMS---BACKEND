import { Worker, Job } from 'bullmq';
import { config } from '../config';
import logger from '../utils/logger';

interface EmailJob {
  to: string;
  subject: string;
  body: string;
  html?: string;
}

const connection = {
  host: config.redis.host,
  port: config.redis.port,
  password: config.redis.password,
};

export const emailWorker = new Worker(
  'email-queue',
  async (job: Job<EmailJob>) => {
    logger.info('Processing email job', { jobId: job.id, to: job.data.to });

    try {
      // Here you would integrate with your email service (SendGrid, AWS SES, etc.)
      // For now, we'll just log the email
      
      logger.info('Email sent successfully', {
        jobId: job.id,
        to: job.data.to,
        subject: job.data.subject,
      });

      // Simulated email sending
      // await sendEmail(job.data);

      return { success: true, sentAt: new Date() };
    } catch (error) {
      logger.error('Email job failed', { jobId: job.id, error });
      throw error;
    }
  },
  {
    connection,
    concurrency: 10,
    limiter: {
      max: 100,
      duration: 60000, // 100 emails per minute
    },
  }
);

emailWorker.on('completed', (job) => {
  logger.info('Email job completed', { jobId: job.id });
});

emailWorker.on('failed', (job, err) => {
  logger.error('Email job failed', { jobId: job?.id, error: err });
});

export default emailWorker;
