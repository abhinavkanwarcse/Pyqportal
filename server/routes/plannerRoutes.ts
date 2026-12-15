import { Router, Request, Response } from 'express';
import { isDBConnected } from '../config/db.js';
import { recordDailyStreakActivity } from './streakRoutes.js';
import PlannerProgress from '../models/PlannerProgress.js';

const router = Router();

// In-memory fallback when DB is unavailable
const memoryPlanner = new Map<string, any>();

/**
 * GET /api/planner?userKey=...&branch=CSE&semester=3
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const userKey = String(req.query.userKey || 'guest').trim();
    const branch = String(req.query.branch || 'CSE').toUpperCase().trim();
    const semester = Math.min(8, Math.max(1, Number(req.query.semester || 3)));
    const key = `${userKey}::${branch}::${semester}`;

    if (isDBConnected()) {
      const doc = await PlannerProgress.findOne({ userKey, branch, semester }).lean();
      res.status(200).json({
        success: true,
        data: doc || {
          userKey,
          branch,
          semester,
          examType: 'End-Sem',
          examDate: '',
          completedUnits: [],
          habits: [],
          assignments: [],
          examTimetable: [],
        },
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: memoryPlanner.get(key) || {
        userKey,
        branch,
        semester,
        examType: 'End-Sem',
        examDate: '',
        completedUnits: [],
        habits: [],
        assignments: [],
        examTimetable: [],
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to load planner progress',
      error: error.message,
    });
  }
});

/**
 * PUT /api/planner
 */
router.put('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const userKey = String(req.body.userKey || 'guest').trim();
    const branch = String(req.body.branch || 'CSE').toUpperCase().trim();
    const semester = Math.min(8, Math.max(1, Number(req.body.semester || 3)));
    const examType = req.body.examType === 'Mid-Sem' ? 'Mid-Sem' : 'End-Sem';
    const examDate = String(req.body.examDate || '');
    const completedUnits = Array.isArray(req.body.completedUnits)
      ? req.body.completedUnits.map(String)
      : [];
    const habits = Array.isArray(req.body.habits) ? req.body.habits : undefined;
    const assignments = Array.isArray(req.body.assignments) ? req.body.assignments : undefined;
    const examTimetable = Array.isArray(req.body.examTimetable)
      ? req.body.examTimetable
      : undefined;

    const updateSet: Record<string, any> = {
      userKey,
      branch,
      semester,
      examType,
      examDate,
      completedUnits,
    };
    if (habits !== undefined) updateSet.habits = habits;
    if (assignments !== undefined) updateSet.assignments = assignments;
    if (examTimetable !== undefined) updateSet.examTimetable = examTimetable;

    if (isDBConnected()) {
      const updated = await PlannerProgress.findOneAndUpdate(
        { userKey, branch, semester },
        updateSet,
        { upsert: true, new: true, setDefaultsOnInsert: true }
      ).lean();

      if (completedUnits.length > 0) {
        await recordDailyStreakActivity(userKey).catch(() => null);
      }

      res.status(200).json({ success: true, data: updated });
      return;
    }

    if (completedUnits.length > 0) {
      await recordDailyStreakActivity(userKey).catch(() => null);
    }

    const key = `${userKey}::${branch}::${semester}`;
    const existing = memoryPlanner.get(key) || {};
    const payload = { ...existing, ...updateSet };
    memoryPlanner.set(key, payload);
    res.status(200).json({ success: true, data: payload });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to save planner progress',
      error: error.message,
    });
  }
});

export default router;
