import mongoose from 'mongoose';
import Enrollment from '../models/Enrollment';
import Course from '../models/Course';

export class CourseAnalytics {
  async getCoursePerformance(courseId: string) {
    const results = await Enrollment.aggregate([
      {
        $match: {
          course: new mongoose.Types.ObjectId(courseId),
        },
      },
      {
        $group: {
          _id: null,
          totalEnrollments: { $sum: 1 },
          activeEnrollments: {
            $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] },
          },
          completedEnrollments: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
          droppedEnrollments: {
            $sum: { $cond: [{ $eq: ['$status', 'dropped'] }, 1, 0] },
          },
          avgProgress: { $avg: '$overallProgress' },
          avgGrade: { $avg: '$grade' },
        },
      },
    ]);

    return results[0] || {
      totalEnrollments: 0,
      activeEnrollments: 0,
      completedEnrollments: 0,
      droppedEnrollments: 0,
      avgProgress: 0,
      avgGrade: 0,
    };
  }

  async getEnrollmentTrends(courseId: string, startDate: Date, endDate: Date) {
    const results = await Enrollment.aggregate([
      {
        $match: {
          course: new mongoose.Types.ObjectId(courseId),
          enrolledAt: { $gte: startDate, $lte: endDate },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$enrolledAt' },
            month: { $month: '$enrolledAt' },
            day: { $dayOfMonth: '$enrolledAt' },
          },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 },
      },
    ]);

    return results;
  }

  async getInstructorDashboard(instructorId: string) {
    const courses = await Course.find({ instructor: instructorId });
    const courseIds = courses.map((c) => c._id);

    const [enrollmentStats, completionStats] = await Promise.all([
      Enrollment.aggregate([
        {
          $match: {
            course: { $in: courseIds },
          },
        },
        {
          $group: {
            _id: '$course',
            totalEnrollments: { $sum: 1 },
            activeEnrollments: {
              $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] },
            },
            completedEnrollments: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
            },
            avgProgress: { $avg: '$overallProgress' },
          },
        },
      ]),
      Enrollment.aggregate([
        {
          $match: {
            course: { $in: courseIds },
            status: 'completed',
          },
        },
        {
          $group: {
            _id: null,
            totalCompleted: { $sum: 1 },
          },
        },
      ]),
    ]);

    return {
      totalCourses: courses.length,
      courseStats: enrollmentStats,
      totalCompletions: completionStats[0]?.totalCompleted || 0,
    };
  }

  async getCourseCompletionRate(courseId: string) {
    const result = await Enrollment.aggregate([
      {
        $match: {
          course: new mongoose.Types.ObjectId(courseId),
        },
      },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          completed: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
        },
      },
      {
        $project: {
          completionRate: {
            $multiply: [{ $divide: ['$completed', '$total'] }, 100],
          },
        },
      },
    ]);

    return result[0]?.completionRate || 0;
  }
}

export const courseAnalytics = new CourseAnalytics();
