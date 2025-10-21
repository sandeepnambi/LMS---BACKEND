import { Router } from 'express';
import submissionController from '../controllers/submissionController';
import { authenticate, authorize } from '../middlewares/authMiddleware';
import { asyncHandler } from '../middlewares/errorHandler';
import { UserRole } from '../models/User';

const router = Router();

router.use(authenticate);

// Student routes
router.post('/', asyncHandler(submissionController.createSubmission.bind(submissionController)));
router.get('/:id', asyncHandler(submissionController.getSubmission.bind(submissionController)));
router.get('/assessment/:assessmentId/my-submissions', asyncHandler(submissionController.getMySubmissions.bind(submissionController)));

// Instructor/Admin routes
router.post(
  '/:id/grade',
  authorize(UserRole.INSTRUCTOR, UserRole.ADMIN),
  asyncHandler(submissionController.gradeSubmission.bind(submissionController))
);

export default router;
