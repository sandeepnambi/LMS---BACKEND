import { Router } from 'express';
import userController from '../controllers/userController';
import { authenticate } from '../middlewares/authMiddleware';
import { asyncHandler } from '../middlewares/errorHandler';

const router = Router();

// Public routes
router.post('/register', asyncHandler(userController.register.bind(userController)));
router.post('/login', asyncHandler(userController.login.bind(userController)));
router.post('/refresh-token', asyncHandler(userController.refreshToken.bind(userController)));

// Protected routes
router.use(authenticate);
router.post('/logout', asyncHandler(userController.logout.bind(userController)));
router.get('/profile', asyncHandler(userController.getProfile.bind(userController)));
router.patch('/profile', asyncHandler(userController.updateProfile.bind(userController)));
router.post('/change-password', asyncHandler(userController.changePassword.bind(userController)));

export default router;
