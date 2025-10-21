import { Router } from 'express';
import courseController from '../controllers/courseController';
import { authenticate, authorize } from '../middlewares/authMiddleware';
import { asyncHandler } from '../middlewares/errorHandler';
import { UserRole } from '../models/User';

const router = Router();

// Public routes
router.get('/', asyncHandler(courseController.getCourses.bind(courseController)));
router.get('/:id', asyncHandler(courseController.getCourse.bind(courseController)));

// Protected routes
router.use(authenticate);

// Instructor/Admin only
router.post(
  '/',
  authorize(UserRole.INSTRUCTOR, UserRole.ADMIN),
  asyncHandler(courseController.createCourse.bind(courseController))
);

router.patch(
  '/:id',
  authorize(UserRole.INSTRUCTOR, UserRole.ADMIN),
  asyncHandler(courseController.updateCourse.bind(courseController))
);

router.delete(
  '/:id',
  authorize(UserRole.INSTRUCTOR, UserRole.ADMIN),
  asyncHandler(courseController.deleteCourse.bind(courseController))
);

router.post(
  '/:id/modules',
  authorize(UserRole.INSTRUCTOR, UserRole.ADMIN),
  asyncHandler(courseController.addModule.bind(courseController))
);

router.get(
  '/instructor/my-courses',
  authorize(UserRole.INSTRUCTOR, UserRole.ADMIN),
  asyncHandler(courseController.getInstructorCourses.bind(courseController))
);

export default router;
