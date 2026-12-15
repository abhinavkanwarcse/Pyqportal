import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { isDBConnected } from '../config/db.js';
import { User } from '../models/User.js';
import { Resource } from '../models/Resource.js';
import DoubtThread from '../models/DoubtThread.js';
import PlannerProgress from '../models/PlannerProgress.js';

const router = Router();

interface MemoryStreak {
  streakDays: number;
  lastActiveDate: string;
  streakPointsAwardedDate: string;
  bonusPoints: number;
}

const memoryStreaks = new Map<string, MemoryStreak>();

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayDateString(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

async function resolveUserByKey(userKey: string) {
  if (!userKey || !isDBConnected()) return null;
  if (userKey.startsWith('user:')) {
    const id = userKey.slice('user:'.length);
    if (mongoose.Types.ObjectId.isValid(id)) {
      return User.findById(id);
    }
  }
  if (userKey.startsWith('email:')) {
    const email = userKey.slice('email:'.length).toLowerCase().trim();
    return User.findOne({ email });
  }
  return null;
}

export async function recordDailyStreakActivity(userKey: string): Promise<{
  streakDays: number;
  activeToday: boolean;
  awardedPoints: number;
  totalPoints?: number;
}> {
  const today = getTodayDateString();
  const yesterday = getYesterdayDateString();
  const key = (userKey || 'guest').trim();

  if (isDBConnected()) {
    const user = await resolveUserByKey(key);
    if (user) {
      let streakDays = user.streakDays || 0;
      if (user.lastActiveDate !== today) {
        streakDays = user.lastActiveDate === yesterday ? streakDays + 1 : 1;
        user.streakDays = streakDays;
        user.lastActiveDate = today;
      }
      let awardedPoints = 0;
      if (user.streakPointsAwardedDate !== today) {
        awardedPoints = 5;
        user.points = (user.points || 0) + 5;
        user.streakPointsAwardedDate = today;
      }
      await user.save();
      return {
        streakDays: user.streakDays || 1,
        activeToday: true,
        awardedPoints,
        totalPoints: user.points,
      };
    }
  }

  const prev = memoryStreaks.get(key) || {
    streakDays: 0,
    lastActiveDate: '',
    streakPointsAwardedDate: '',
    bonusPoints: 0,
  };
  if (prev.lastActiveDate !== today) {
    prev.streakDays = prev.lastActiveDate === yesterday ? prev.streakDays + 1 : 1;
    prev.lastActiveDate = today;
  }
  let awardedPoints = 0;
  if (prev.streakPointsAwardedDate !== today) {
    awardedPoints = 5;
    prev.bonusPoints += 5;
    prev.streakPointsAwardedDate = today;
  }
  memoryStreaks.set(key, prev);

  return {
    streakDays: prev.streakDays,
    activeToday: true,
    awardedPoints,
  };
}

/**
 * GET /api/streak
 * Returns current Daily Study Streak status + In-App Notifications
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const userKey = String(req.query.userKey || 'guest');
    const branch = String(req.query.branch || 'CSE');
    const semester = Number(req.query.semester || 3);
    const today = getTodayDateString();

    let streakDays = 0;
    let activeToday = false;
    let awardedToday = false;

    if (isDBConnected()) {
      const user = await resolveUserByKey(userKey);
      if (user) {
        streakDays = user.streakDays || 0;
        activeToday = user.lastActiveDate === today;
        awardedToday = user.streakPointsAwardedDate === today;
      } else {
        const mem = memoryStreaks.get(userKey);
        streakDays = mem?.streakDays || 0;
        activeToday = mem?.lastActiveDate === today;
        awardedToday = mem?.streakPointsAwardedDate === today;
      }
    } else {
      const mem = memoryStreaks.get(userKey);
      streakDays = mem?.streakDays || 0;
      activeToday = mem?.lastActiveDate === today;
      awardedToday = mem?.streakPointsAwardedDate === today;
    }

    const notifications: Array<{
      id: string;
      type: 'upload' | 'doubt' | 'exam';
      title: string;
      detail: string;
      timestamp: string;
      actionSection?: 'browse' | 'planner';
    }> = [];

    if (isDBConnected()) {
      const resourceFilter: Record<string, any> =
        branch && branch !== 'all' ? { branch } : {};
      const recentResources = await Resource.find(resourceFilter)
        .sort({ createdAt: -1 })
        .limit(3)
        .select('_id title branch semester subjectCode createdAt')
        .lean();

      recentResources.forEach((r: any) => {
        notifications.push({
          id: `res-${r._id}`,
          type: 'upload',
          title: `New ${r.branch} Paper Added`,
          detail: `${r.subjectCode ? `${r.subjectCode} • ` : ''}${r.title}`,
          timestamp: r.createdAt ? new Date(r.createdAt).toISOString() : new Date().toISOString(),
          actionSection: 'browse',
        });
      });

      const repliedThreads = await DoubtThread.find({ 'answers.0': { $exists: true } })
        .sort({ updatedAt: -1 })
        .limit(3)
        .lean();

      repliedThreads.forEach((t: any) => {
        const latestAns = t.answers?.[t.answers.length - 1];
        notifications.push({
          id: `doubt-${t._id}`,
          type: 'doubt',
          title: 'Peer Solution Posted',
          detail: `${latestAns?.authorName || 'Senior'} answered: "${t.question}"`,
          timestamp: t.updatedAt ? new Date(t.updatedAt).toISOString() : new Date().toISOString(),
          actionSection: 'browse',
        });
      });

      const planner = await PlannerProgress.findOne({ userKey, branch, semester }).lean();
      if (planner?.examDate) {
        const diffDays = Math.ceil(
          (new Date(planner.examDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
        );
        if (diffDays >= 0 && diffDays <= 21) {
          notifications.push({
            id: `exam-${planner._id}`,
            type: 'exam',
            title: `${planner.examType || 'Mid-Sem'} Exam in ${diffDays} day${diffDays === 1 ? '' : 's'}`,
            detail: `${branch} Sem ${semester} • ${planner.completedUnits?.length || 0}/5 units completed`,
            timestamp: new Date().toISOString(),
            actionSection: 'planner',
          });
        }
      }
    }

    notifications.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    res.status(200).json({
      success: true,
      data: {
        streakDays,
        activeToday,
        awardedToday,
        notifications: notifications.slice(0, 6),
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to load study streak and notifications',
      error: error.message,
    });
  }
});

/**
 * POST /api/streak/ping
 * Logs a daily study action (quiz, syllabus check, doubt answer, or pomodoro session)
 */
router.post('/ping', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userKey = 'guest' } = req.body;
    const result = await recordDailyStreakActivity(String(userKey));
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to update daily study streak',
      error: error.message,
    });
  }
});

export default router;
