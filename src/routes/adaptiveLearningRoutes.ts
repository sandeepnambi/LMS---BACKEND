import express, { RequestHandler } from 'express';
import {
  updateUserCompetency,
  getRecommendations,
  getReviewItems,
  getLearningDashboard,
} from '../controllers/adaptiveLearningController';
import { authenticate } from '../middlewares/authMiddleware';

const router = express.Router();

// All routes are protected and require authentication
router.use(authenticate as RequestHandler);

// Update user competency after an activity
router.post('/update-competency', updateUserCompetency as RequestHandler);

// Get recommended content for the user
router.get('/recommendations', getRecommendations as RequestHandler);

// Get items due for review
router.get('/review-items', getReviewItems as RequestHandler);

// Get learning dashboard
router.get('/dashboard', getLearningDashboard as RequestHandler);

export default router;
