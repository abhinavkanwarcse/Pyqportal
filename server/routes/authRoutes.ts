import { Router } from 'express';
import {
  registerStudent,
  loginStudent,
  googleAuthStudent,
  resetStudentPassword,
} from '../controllers/authController.js';

const router = Router();

router.post('/register', registerStudent);
router.post('/login', loginStudent);
router.post('/google', googleAuthStudent);
router.post('/reset-password', resetStudentPassword);

export default router;
