import dotenv from 'dotenv';
dotenv.config();

import connectDB from '../models/mongoose';
import logger from '../utils/logger';
import contentWorker from './contentWorker';
import emailWorker from './emailWorker';
import analyticsWorker from './analyticsWorker';

const startWorkers = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    logger.info('🚀 Workers started successfully');
    logger.info('Workers running:', {
      contentWorker: 'content-ingestion',
      emailWorker: 'email-queue',
      analyticsWorker: 'analytics-queue',
    });

    // Graceful shutdown
    process.on('SIGTERM', async () => {
      logger.info('SIGTERM received, shutting down workers gracefully');
      await Promise.all([
        contentWorker.close(),
        emailWorker.close(),
        analyticsWorker.close(),
      ]);
      process.exit(0);
    });

    process.on('SIGINT', async () => {
      logger.info('SIGINT received, shutting down workers gracefully');
      await Promise.all([
        contentWorker.close(),
        emailWorker.close(),
        analyticsWorker.close(),
      ]);
      process.exit(0);
    });
  } catch (error) {
    logger.error('Failed to start workers', { error });
    process.exit(1);
  }
};

startWorkers();
