import { Router } from 'express';
import assessmentController from '../controllers/assessmentController';
import { authenticate, authorize } from '../middlewares/authMiddleware';
import { asyncHandler } from '../middlewares/errorHandler';
import { UserRole } from '../models/User';

const router = Router();

router.use(authenticate);

// Student routes
router.get('/:id', asyncHandler(assessmentController.getAssessment.bind(assessmentController)));
router.get('/course/:courseId', asyncHandler(assessmentController.getCourseAssessments.bind(assessmentController)));

// Instructor/Admin routes
router.post(
  '/',
  authorize(UserRole.INSTRUCTOR, UserRole.ADMIN),
  asyncHandler(assessmentController.createAssessment.bind(assessmentController))
);

router.patch(
  '/:id',
  authorize(UserRole.INSTRUCTOR, UserRole.ADMIN),
  asyncHandler(assessmentController.updateAssessment.bind(assessmentController))
);

router.delete(
  '/:id',
  authorize(UserRole.INSTRUCTOR, UserRole.ADMIN),
  asyncHandler(assessmentController.deleteAssessment.bind(assessmentController))
);

router.post(
  '/:id/publish',
  authorize(UserRole.INSTRUCTOR, UserRole.ADMIN),
  asyncHandler(assessmentController.publishAssessment.bind(assessmentController))
);

export default router;
