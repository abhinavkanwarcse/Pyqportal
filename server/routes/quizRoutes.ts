import { Router, Request, Response } from 'express';
import { isDBConnected } from '../config/db.js';
import { recordDailyStreakActivity } from './streakRoutes.js';
import QuizAttempt from '../models/QuizAttempt.js';

const router = Router();

const memoryAttempts: any[] = [];

/**
 * GET /api/quizzes/attempts?userKey=...
 */
router.get('/attempts', async (req: Request, res: Response): Promise<void> => {
  try {
    const userKey = String(req.query.userKey || 'guest').trim();

    await recordDailyStreakActivity(String(userKey).trim()).catch(() => null);

    if (isDBConnected()) {
      const attempts = await QuizAttempt.find({ userKey })
        .sort({ createdAt: -1 })
        .limit(25)
        .lean();
      res.status(200).json({ success: true, data: attempts });
      return;
    }

    const filtered = memoryAttempts
      .filter((a) => a.userKey === userKey)
      .slice(0, 25);
    res.status(200).json({ success: true, data: filtered });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch quiz attempts',
      error: error.message,
    });
  }
});

/**
 * POST /api/quizzes/attempts
 */
router.post('/attempts', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      userKey = 'guest',
      resourceId,
      resourceTitle,
      subject,
      score,
      totalQuestions,
      weakTopics = [],
      topicBreakdown = [],
    } = req.body;

    if (!resourceId || !resourceTitle || typeof score !== 'number' || typeof totalQuestions !== 'number') {
      res.status(400).json({
        success: false,
        message: 'resourceId, resourceTitle, score, and totalQuestions are required.',
      });
      return;
    }

    const payload = {
      userKey: String(userKey).trim(),
      resourceId: String(resourceId),
      resourceTitle: String(resourceTitle),
      subject: String(subject || 'General Engineering'),
      score,
      totalQuestions,
      weakTopics: Array.isArray(weakTopics) ? weakTopics.map(String) : [],
      topicBreakdown: Array.isArray(topicBreakdown) ? topicBreakdown : [],
    };

    await recordDailyStreakActivity(String(userKey).trim()).catch(() => null);

    if (isDBConnected()) {
      const created = await QuizAttempt.create(payload);
      res.status(201).json({ success: true, data: created });
      return;
    }

    const fallback = {
      _id: `attempt-${Date.now()}`,
      ...payload,
      createdAt: new Date().toISOString(),
    };
    memoryAttempts.unshift(fallback);
    res.status(201).json({ success: true, data: fallback });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to save quiz attempt',
      error: error.message,
    });
  }
});

export default router;
