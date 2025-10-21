import mongoose from 'mongoose';
import Submission from '../models/Submission';
import Assessment from '../models/Assessment';

export class AssessmentAnalytics {
  async getAssessmentStatistics(assessmentId: string) {
    const assessment = await Assessment.findById(assessmentId);
    if (!assessment) {
      throw new Error('Assessment not found');
    }

    const stats = await Submission.aggregate([
      {
        $match: {
          assessment: new mongoose.Types.ObjectId(assessmentId),
          status: 'graded',
        },
      },
      {
        $group: {
          _id: null,
          totalSubmissions: { $sum: 1 },
          avgScore: { $avg: '$score' },
          minScore: { $min: '$score' },
          maxScore: { $max: '$score' },
          avgTimeSpent: { $avg: '$timeSpent' },
        },
      },
    ]);

    const scoreDistribution = await Submission.aggregate([
      {
        $match: {
          assessment: new mongoose.Types.ObjectId(assessmentId),
          status: 'graded',
        },
      },
      {
        $bucket: {
          groupBy: '$score',
          boundaries: [0, 20, 40, 60, 80, 100, assessment.maxScore + 1],
          default: 'Other',
          output: {
            count: { $sum: 1 },
            students: { $push: '$student' },
          },
        },
      },
    ]);

    const passingRate = await this.getPassingRate(assessmentId, assessment.passingScore || 60);

    return {
      assessmentInfo: {
        title: assessment.title,
        type: assessment.type,
        maxScore: assessment.maxScore,
        passingScore: assessment.passingScore,
      },
      statistics: stats[0] || {
        totalSubmissions: 0,
        avgScore: 0,
        minScore: 0,
        maxScore: 0,
        avgTimeSpent: 0,
      },
      scoreDistribution,
      passingRate,
    };
  }

  async getPassingRate(assessmentId: string, passingScore: number) {
    const result = await Submission.aggregate([
      {
        $match: {
          assessment: new mongoose.Types.ObjectId(assessmentId),
          status: 'graded',
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          passed: {
            $sum: { $cond: [{ $gte: ['$score', passingScore] }, 1, 0] },
          },
        },
      },
      {
        $project: {
          passingRate: {
            $multiply: [{ $divide: ['$passed', '$total'] }, 100],
          },
          totalSubmissions: '$total',
          passedSubmissions: '$passed',
        },
      },
    ]);

    return result[0] || {
      passingRate: 0,
      totalSubmissions: 0,
      passedSubmissions: 0,
    };
  }

  async getQuestionAnalysis(assessmentId: string) {
    const submissions = await Submission.find({
      assessment: assessmentId,
      status: 'graded',
    });

    const questionStats: Record<string, any> = {};

    submissions.forEach((submission) => {
      submission.answers.forEach((answer) => {
        const qId = answer.questionId.toString();
        if (!questionStats[qId]) {
          questionStats[qId] = {
            totalAttempts: 0,
            totalPoints: 0,
            avgPoints: 0,
          };
        }
        questionStats[qId].totalAttempts++;
        questionStats[qId].totalPoints += answer.pointsEarned || 0;
      });
    });

    Object.keys(questionStats).forEach((qId) => {
      const stats = questionStats[qId];
      stats.avgPoints = stats.totalPoints / stats.totalAttempts;
    });

    return questionStats;
  }
}

export const assessmentAnalytics = new AssessmentAnalytics();
