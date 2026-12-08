import { Router } from 'express';
import { getLeaderboard, submitQuizScore } from '../controllers/leaderboardController.js';

const router = Router();

/**
 * @route   GET /api/leaderboard
 * @desc    Return top 15 students sorted by points descending
 */
router.get('/', getLeaderboard);

/**
 * @route   POST /api/leaderboard/quiz-score
 * @desc    Record a completed quiz score and award +10 points if score >= 4/5
 */
router.post('/quiz-score', submitQuizScore);

export default router;
