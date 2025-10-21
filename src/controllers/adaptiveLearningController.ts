import { Response, NextFunction } from 'express';
import { Types } from 'mongoose';

// Define ICompetency interface since it's used in the code
interface ICompetency {
  _id: Types.ObjectId;
  name: string;
  // Add other properties as needed
}
import adaptiveLearningService from '../services/adaptiveLearningService';
import recommendationService from '../services/recommendationService';
import { z } from 'zod';
import { AuthRequest } from '../types/express';

// Type for async request handlers with proper error handling
type AsyncRequestHandler = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => Promise<void>;

// Type assertion for async handler to work with our custom request type
const asyncHandler = (fn: AsyncRequestHandler) => 
  (req: any, res: Response, next: NextFunction) => 
    Promise.resolve(fn(req as AuthRequest, res, next)).catch(next);

// Zod schema for request validation
const updateCompetencySchema = z.object({
  competencyId: z.string().refine(val => Types.ObjectId.isValid(val), {
    message: 'Invalid competency ID',
  }),
  performanceScore: z.number().min(0).max(1),
  activityType: z.string().min(1),
  activityId: z.string().refine(val => Types.ObjectId.isValid(val), {
    message: 'Invalid activity ID',
  }),
});

// @desc    Update user competency after an activity
// @route   POST /api/v1/adaptive-learning/update-competency
// @access  Private
const updateUserCompetency = asyncHandler(async (req: AuthRequest, res: Response) => {
  // The auth middleware ensures req.user exists for protected routes
  const userId = req.user._id;
  const { error } = updateCompetencySchema.safeParse(req.body);
  
  if (error) {
    res.status(400);
    throw new Error(error.errors.map(e => e.message).join(', '));
  }

  const { competencyId, performanceScore, activityType, activityId } = req.body;
  
  const updatedCompetency = await adaptiveLearningService.updateUserCompetency(
    userId,
    new Types.ObjectId(competencyId),
    performanceScore,
    activityType,
    new Types.ObjectId(activityId)
  );

  res.status(200).json({
    success: true,
    data: updatedCompetency,
  });
});

// @desc    Get recommended content for the user
// @route   GET /api/v1/adaptive-learning/recommendations
// @access  Private
const getRecommendations = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    res.status(401);
    throw new Error('Not authorized, user not found');
  }
  
  const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
  
  const recommendations = await recommendationService.getRecommendations(
    req.user._id,
    limit
  );

  res.status(200).json({
    success: true,
    count: recommendations.length,
    data: recommendations,
  });
});

// @desc    Get items due for review
// @route   GET /api/v1/adaptive-learning/review-items
// @access  Private
const getReviewItems = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    res.status(401);
    throw new Error('Not authorized, user not found');
  }
  
  const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
  
  const reviewItems = await recommendationService.getReviewItems(
    req.user._id,
    limit
  );

  res.status(200).json({
    success: true,
    count: reviewItems.length,
    data: reviewItems,
  });
});

// @desc    Get user's learning dashboard
// @route   GET /api/v1/adaptive-learning/dashboard
// @access  Private
const getLearningDashboard = asyncHandler(async (req: AuthRequest, res: Response) => {
  if (!req.user) {
    res.status(401);
    throw new Error('Not authorized, user not found');
  }

  const userId = new Types.ObjectId(req.user._id);
  
  // Get user's competencies
  const userCompetencies = await adaptiveLearningService.getUserCompetencies(userId);
  
  // Get recommendations
  const recommendations = await recommendationService.getRecommendations(userId, 5);
  
  // Get review items
  const reviewItems = await recommendationService.getReviewItems(userId, 5);
  
  // Calculate learning statistics
  const stats = {
    totalCompetencies: userCompetencies.length,
    masteredCompetencies: userCompetencies.filter((uc: { masteryScore: number }) => uc.masteryScore >= 0.8).length,
    inProgressCompetencies: userCompetencies.filter((uc: { masteryScore: number }) => uc.masteryScore >= 0.3 && uc.masteryScore < 0.8).length,
    newCompetencies: userCompetencies.filter((uc: { masteryScore: number }) => uc.masteryScore < 0.3).length,
    dueForReview: reviewItems.length,
  };

  res.status(200).json({
    success: true,
    data: {
      stats,
      recommendations,
      reviewItems,
      recentActivity: userCompetencies
        .sort((a: { updatedAt: Date }, b: { updatedAt: Date }) => b.updatedAt.getTime() - a.updatedAt.getTime())
        .slice(0, 5)
        .map((uc: {
          competency: Types.ObjectId | ICompetency;
          lastPracticed: Date;
          nextReview: Date;
          masteryScore: number;
          updatedAt: Date;
        }) => ({
          competency: uc.competency,
          lastPracticed: uc.lastPracticed,
          nextReview: uc.nextReview,
          masteryScore: uc.masteryScore,
        })),
    },
  });
});

export {
  updateUserCompetency,
  getRecommendations,
  getReviewItems,
  getLearningDashboard,
};
