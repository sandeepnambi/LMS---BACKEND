import UserCompetency, { IUserCompetency } from '../models/UserCompetency';
import { Types } from 'mongoose';

export interface IReviewSchedule {
  nextReview: Date;
  interval: number; // in days
  easeFactor: number;
  repetitions: number;
}

class AdaptiveLearningService {
  /**
   * Get all competencies for a specific user
   * @param userId - The ID of the user
   * @returns Promise with the user's competencies
   */
  async getUserCompetencies(userId: Types.ObjectId): Promise<IUserCompetency[]> {
    try {
      const userCompetencies = await UserCompetency.find({ user: userId })
        .populate('competency');
      return userCompetencies;
    } catch (error) {
      console.error('Error fetching user competencies:', error);
      throw new Error('Failed to fetch user competencies');
    }
  }
  // SM-2 Spaced Repetition Algorithm Implementation
  private calculateSM2(
    performanceRating: number, // 0-1 scale (0 = complete failure, 1 = perfect)
    previousInterval: number = 0,
    previousEaseFactor: number = 2.5,
    previousRepetitions: number = 0
  ): IReviewSchedule {
    let easeFactor: number;
    let repetitions: number;
    let interval: number;

    if (performanceRating >= 0.6) {
      // Correct response
      if (previousRepetitions === 0) {
        interval = 1; // 1 day
      } else if (previousRepetitions === 1) {
        interval = 6; // 6 days
      } else {
        interval = Math.round(previousInterval * previousEaseFactor);
      }
      
      repetitions = previousRepetitions + 1;
      
      // Adjust ease factor based on performance
      easeFactor = Math.max(1.3, previousEaseFactor + (0.1 - (1 - performanceRating) * (0.08 + (1 - performanceRating) * 0.02)));
    } else {
      // Incorrect response
      repetitions = 0;
      interval = 1; // Reset to 1 day
      easeFactor = Math.max(1.3, previousEaseFactor - 0.15);
    }

    // Cap the interval at a reasonable maximum (e.g., 2 years)
    interval = Math.min(interval, 730);

    const nextReview = new Date();
    nextReview.setDate(nextReview.getDate() + interval);

    return {
      nextReview,
      interval,
      easeFactor,
      repetitions,
    };
  }

  // Update user competency after an activity
  async updateUserCompetency(
    userId: Types.ObjectId,
    competencyId: Types.ObjectId,
    performanceScore: number, // 0-1 scale
    activityType: string,
    activityId: Types.ObjectId
  ) {
    // Get or create user competency
    let userCompetency = await UserCompetency.findOneAndUpdate(
      { user: userId, competency: competencyId },
      { $setOnInsert: { 
        masteryScore: 0,
        confidence: 0.5,
        lastPracticed: new Date(),
        nextReview: new Date(),
        history: []
      } },
      { upsert: true, new: true }
    );

    if (!userCompetency) {
      throw new Error('Failed to create/update user competency');
    }

    // Update history
    userCompetency.history.push({
      score: performanceScore,
      timestamp: new Date(),
      activityType,
      activityId,
    });

    // Calculate new mastery score (exponential moving average)
    const alpha = 0.3; // Smoothing factor
    const newMastery = userCompetency.masteryScore > 0
      ? alpha * performanceScore + (1 - alpha) * userCompetency.masteryScore
      : performanceScore;

    // Update confidence (increases with more data points)
    const historyLength = userCompetency.history.length;
    const confidence = 1 - Math.exp(-0.1 * historyLength);

    // Calculate next review using SM-2
    const sm2Result = this.calculateSM2(
      performanceScore,
      userCompetency.interval || 0,
      userCompetency.easeFactor || 2.5,
      userCompetency.repetitions || 0
    );

    // Update user competency
    userCompetency.masteryScore = newMastery;
    userCompetency.confidence = confidence;
    userCompetency.lastPracticed = new Date();
    userCompetency.nextReview = sm2Result.nextReview;
    userCompetency.interval = sm2Result.interval;
    userCompetency.easeFactor = sm2Result.easeFactor;
    userCompetency.repetitions = sm2Result.repetitions;

    return await userCompetency.save();
  }

  // Get recommended content based on user's competencies and learning path
  async getRecommendedContent(userId: Types.ObjectId, limit: number = 5) {
    // Get user's weak areas (low mastery or due for review)
    const weakAreas = await UserCompetency.find({
      user: userId,
      $or: [
        { masteryScore: { $lt: 0.7 } }, // Low mastery
        { nextReview: { $lte: new Date() } }, // Due for review
      ],
    })
      .sort({ nextReview: 1, masteryScore: 1 })
      .limit(limit)
      .populate('competency')
      .lean();

    // In a real implementation, you would map these competencies to actual content
    // For now, we'll return the competency IDs
    return {
      recommendations: weakAreas.map(area => ({
        competency: area.competency,
        reason: area.nextReview <= new Date() ? 'Due for review' : 'Low mastery',
        priority: area.nextReview <= new Date() ? 'high' : 'medium',
      })),
    };
  }
}

export default new AdaptiveLearningService();
