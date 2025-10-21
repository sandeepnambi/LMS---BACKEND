import { Types } from 'mongoose';
import UserCompetency from '../models/UserCompetency';
import Course, { ICourse } from '../models/Course';
import { FlattenMaps } from 'mongoose';

interface RecommendedCourse extends FlattenMaps<ICourse> {
  rating?: number;
  enrollmentCount: number;
  _id: Types.ObjectId;
}

class RecommendationService {
  // Content-based recommendations
  private async getContentBasedRecommendations(
    userId: Types.ObjectId,
    limit: number = 5
  ) {
    // Get user's competencies
    const userCompetencies = await UserCompetency.find({ 
      user: userId,
      masteryScore: { $gte: 0.7 } // Only consider areas of strength
    })
      .sort({ masteryScore: -1 })
      .limit(10)
      .populate('competency');

    if (userCompetencies.length === 0) {
      return [];
    }

    // Find courses that match the user's strong competencies
    const competencyIds = userCompetencies.map(uc => uc.competency._id);
    
    // Find courses that match the user's competencies
    const recommendedCourses = await Course.aggregate<RecommendedCourse>([
      {
        $match: {
          'competencies': { $in: competencyIds },
          'enrollments': { $nin: [userId] } // Don't recommend already enrolled courses
        }
      },
      {
        $addFields: {
          // Add a default rating if not present
          rating: { $ifNull: ['$rating', 4] },
          // Use the correct field name for enrollment count
          enrollmentCount: { $size: { $ifNull: ['$enrollments', []] } }
        }
      },
      {
        $sort: { 
          rating: -1, 
          enrollmentCount: -1 
        }
      },
      { $limit: limit }
    ]);

    return recommendedCourses;
  }

  // Collaborative filtering recommendations
  private async getCollaborativeRecommendations(
    userId: Types.ObjectId,
    limit: number = 5
  ) {
    // In a production system, this would use a more sophisticated algorithm
    // For now, we'll return popular courses among similar users
    
    // Step 1: Find users with similar competencies
    const userCompetencies = await UserCompetency.find({ user: userId });
    const competencyIds = userCompetencies.map(uc => uc.competency);
    
    // Find users who share at least 3 competencies with the target user
    const similarUsers = await UserCompetency.aggregate([
      {
        $match: {
          user: { $ne: userId },
          competency: { $in: competencyIds },
          masteryScore: { $gte: 0.7 } // Only consider strong matches
        }
      },
      {
        $group: {
          _id: '$user',
          commonCompetencies: { $sum: 1 }
        }
      },
      {
        $match: { commonCompetencies: { $gte: 3 } } // At least 3 common competencies
      },
      { $sort: { commonCompetencies: -1 } },
      { $limit: 10 }
    ]);

    if (similarUsers.length === 0) {
      return [];
    }

    const similarUserIds = similarUsers.map(u => u._id);

    // Get courses that similar users have enrolled in
    // In a real implementation, you would have an enrollment model
    // For now, we'll return popular courses
    const recommendedCourses = await Course.find({
      'enrollments': { 
        $in: similarUserIds,
        $nin: [userId] // Don't recommend already enrolled courses
      }
    })
      .sort({ rating: -1, enrollmentsCount: -1 })
      .limit(limit)
      .lean();

    return recommendedCourses;
  }

  // Hybrid recommendation system
  async getRecommendations(userId: Types.ObjectId, limit: number = 5) {
    try {
      const [contentBased, collaborative] = await Promise.all([
        this.getContentBasedRecommendations(userId, limit),
        this.getCollaborativeRecommendations(userId, limit)
      ]);

      // Combine and deduplicate recommendations
      const allRecommendations = [...contentBased, ...collaborative];
      const seen = new Set();
      const uniqueRecommendations = allRecommendations.filter(item => {
        const duplicate = seen.has(item._id.toString());
        seen.add(item._id.toString());
        return !duplicate;
      });

      // Sort by a combination of rating and enrollments
      return uniqueRecommendations
        .sort((a, b) => {
          const ratingA = 'rating' in a ? a.rating || 0 : 0;
          const ratingB = 'rating' in b ? b.rating || 0 : 0;
          const scoreA = (ratingA * 0.7) + ((a.enrollmentCount || 0) * 0.3);
          const scoreB = (ratingB * 0.7) + ((b.enrollmentCount || 0) * 0.3);
          return scoreB - scoreA;
        })
        .slice(0, limit);
    } catch (error) {
      console.error('Error generating recommendations:', error);
      return [];
    }
  }

  // Get recommended review items based on spaced repetition
  async getReviewItems(userId: Types.ObjectId, limit: number = 5) {
    const itemsDueForReview = await UserCompetency.find({
      user: userId,
      nextReview: { $lte: new Date() },
      $or: [
        { masteryScore: { $lt: 0.9 } }, // Only include items that aren't mastered
        { lastPracticed: { $lt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } // Or haven't been practiced in 30 days
      ]
    })
      .sort({ nextReview: 1, masteryScore: 1 })
      .limit(limit)
      .populate('competency');

    // Map to review items with additional context
    return itemsDueForReview.map(item => {
      const competency = item.competency as unknown as { name: string };
      return {
        competency: item.competency,
        lastPracticed: item.lastPracticed,
        nextReview: item.nextReview,
        masteryScore: item.masteryScore,
        // In a real implementation, you would fetch actual content here
        content: {
          type: 'review',
          title: `Review: ${competency?.name || 'Skill'}`,
          description: `Practice questions for ${competency?.name || 'this skill'}`,
          estimatedTime: '15 min',
          priority: 'high',
        }
      };
    })
  }
}

export default new RecommendationService();
