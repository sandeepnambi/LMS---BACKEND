import { Router } from 'express';
import enrollmentController from '../controllers/enrollmentController';
import { authenticate, authorize } from '../middlewares/authMiddleware';
import { asyncHandler } from '../middlewares/errorHandler';
import { UserRole } from '../models/User';

const router = Router();

router.use(authenticate);

// Student routes
router.post('/', asyncHandler(enrollmentController.enrollInCourse.bind(enrollmentController)));
router.get('/my-enrollments', asyncHandler(enrollmentController.getMyEnrollments.bind(enrollmentController)));
router.get('/:id', asyncHandler(enrollmentController.getEnrollment.bind(enrollmentController)));
router.patch('/:id/progress', asyncHandler(enrollmentController.updateProgress.bind(enrollmentController)));
router.post('/:id/drop', asyncHandler(enrollmentController.dropEnrollment.bind(enrollmentController)));

// Instructor/Admin routes
router.get(
  '/course/:courseId',
  authorize(UserRole.INSTRUCTOR, UserRole.ADMIN),
  asyncHandler(enrollmentController.getCourseEnrollments.bind(enrollmentController))
);

export default router;
