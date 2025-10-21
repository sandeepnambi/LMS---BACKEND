import { Router } from 'express';
import contentController from '../controllers/contentController';
import { authenticate, authorize } from '../middlewares/authMiddleware';
import { asyncHandler } from '../middlewares/errorHandler';
import { UserRole } from '../models/User';

const router = Router();

router.use(authenticate);

// All authenticated users can search/view content
router.get('/search', asyncHandler(contentController.searchContent.bind(contentController)));
router.get('/:id', asyncHandler(contentController.getContent.bind(contentController)));

// Admin only
router.patch(
  '/:id',
  authorize(UserRole.ADMIN),
  asyncHandler(contentController.updateContent.bind(contentController))
);

router.delete(
  '/:id',
  authorize(UserRole.ADMIN),
  asyncHandler(contentController.deleteContent.bind(contentController))
);

export default router;
