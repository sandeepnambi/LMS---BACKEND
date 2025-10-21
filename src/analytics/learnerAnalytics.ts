import mongoose from 'mongoose';
import Enrollment from '../models/Enrollment';
import Submission from '../models/Submission';

export class LearnerAnalytics {
  async getLearnerProgress(studentId: string) {
    const enrollments = await Enrollment.aggregate([
      {
        $match: {
          student: new mongoose.Types.ObjectId(studentId),
        },
      },
      {
        $lookup: {
          from: 'courses',
          localField: 'course',
          foreignField: '_id',
          as: 'courseInfo',
        },
      },
      {
        $unwind: '$courseInfo',
      },
      {
        $project: {
          courseId: '$course',
          courseTitle: '$courseInfo.title',
          status: 1,
          overallProgress: 1,
          grade: 1,
          enrolledAt: 1,
          completedAt: 1,
        },
      },
      {
        $sort: { enrolledAt: -1 },
      },
    ]);

    const summary = await Enrollment.aggregate([
      {
        $match: {
          student: new mongoose.Types.ObjectId(studentId),
        },
      },
      {
        $group: {
          _id: null,
          totalCourses: { $sum: 1 },
          activeCourses: {
            $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] },
          },
          completedCourses: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
          avgProgress: { $avg: '$overallProgress' },
          avgGrade: { $avg: '$grade' },
        },
      },
    ]);

    return {
      enrollments,
      summary: summary[0] || {
        totalCourses: 0,
        activeCourses: 0,
        completedCourses: 0,
        avgProgress: 0,
        avgGrade: 0,
      },
    };
  }

  async getLearnerPerformance(studentId: string) {
    const submissions = await Submission.aggregate([
      {
        $match: {
          student: new mongoose.Types.ObjectId(studentId),
          status: 'graded',
        },
      },
      {
        $lookup: {
          from: 'assessments',
          localField: 'assessment',
          foreignField: '_id',
          as: 'assessmentInfo',
        },
      },
      {
        $unwind: '$assessmentInfo',
      },
      {
        $project: {
          assessmentTitle: '$assessmentInfo.title',
          assessmentType: '$assessmentInfo.type',
          score: 1,
          maxScore: '$assessmentInfo.maxScore',
          percentage: {
            $multiply: [{ $divide: ['$score', '$assessmentInfo.maxScore'] }, 100],
          },
          submittedAt: 1,
        },
      },
      {
        $sort: { submittedAt: -1 },
      },
    ]);

    const performanceSummary = await Submission.aggregate([
      {
        $match: {
          student: new mongoose.Types.ObjectId(studentId),
          status: 'graded',
        },
      },
      {
        $lookup: {
          from: 'assessments',
          localField: 'assessment',
          foreignField: '_id',
          as: 'assessmentInfo',
        },
      },
      {
        $unwind: '$assessmentInfo',
      },
      {
        $group: {
          _id: null,
          totalAssessments: { $sum: 1 },
          avgScore: { $avg: '$score' },
          avgPercentage: {
            $avg: {
              $multiply: [{ $divide: ['$score', '$assessmentInfo.maxScore'] }, 100],
            },
          },
        },
      },
    ]);

    return {
      submissions,
      summary: performanceSummary[0] || {
        totalAssessments: 0,
        avgScore: 0,
        avgPercentage: 0,
      },
    };
  }

  async getLearningStreak(studentId: string) {
    const activities = await Enrollment.aggregate([
      {
        $match: {
          student: new mongoose.Types.ObjectId(studentId),
        },
      },
      {
        $unwind: '$progress',
      },
      {
        $match: {
          'progress.completedAt': { $exists: true },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$progress.completedAt' },
            month: { $month: '$progress.completedAt' },
            day: { $dayOfMonth: '$progress.completedAt' },
          },
          activities: { $sum: 1 },
        },
      },
      {
        $sort: { '_id.year': -1, '_id.month': -1, '_id.day': -1 },
      },
      {
        $limit: 90,
      },
    ]);

    return activities;
  }
}

export const learnerAnalytics = new LearnerAnalytics();
