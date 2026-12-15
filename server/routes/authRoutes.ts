import { Router } from 'express';
import {
  registerStudent,
  loginStudent,
  googleAuthStudent,
  resetStudentPassword,
  issueGuestPass,
} from '../controllers/authController.js';
import { gradingAndAuthLimiter } from '../middleware/authAndRateLimit.js';

const router = Router();

router.post('/register', registerStudent);
router.post('/login', loginStudent);
router.post('/google', googleAuthStudent);
router.post('/reset-password', resetStudentPassword);
router.post('/guest-pass', gradingAndAuthLimiter, issueGuestPass);

export default router;
