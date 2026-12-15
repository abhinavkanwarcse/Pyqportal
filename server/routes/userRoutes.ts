import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { createUser, getUsers } from '../controllers/userController.js';
import { isDBConnected } from '../config/db.js';
import { User } from '../models/User.js';
import DailyQuizEntry from '../models/DailyQuizEntry.js';
import PaymentTransaction from '../models/PaymentTransaction.js';
import { recordDailyStreakActivity } from './streakRoutes.js';
import { clearMemoryProStatus } from './payments.js';

const router = Router();

interface MemoryAccessState {
  unlockedResourceIds: string[];
  brainGameWins: number;
  isProSubscriber: boolean;
  proExpiryDate?: string;
}

const memoryAccessMap = new Map<string, MemoryAccessState>();

function isProActiveNow(isPro?: boolean, expiry?: Date | string | null): boolean {
  if (!isPro || !expiry) return false;
  const ts = new Date(expiry).getTime();
  return Number.isFinite(ts) && ts > Date.now();
}

async function expireUserProIfNeeded(user: any): Promise<boolean> {
  if (!user) return false;
  if (isProActiveNow(user.isProSubscriber, user.proExpiryDate)) return true;
  if (user.isProSubscriber || user.proExpiryDate || user.proPlan) {
    user.isProSubscriber = false;
    user.proPlan = undefined;
    user.proExpiryDate = undefined;
    await user.save().catch(() => null);
  }
  return false;
}

async function resolveUserByKey(userKey: string) {
  if (!userKey || !isDBConnected()) return null;
  if (userKey.startsWith('user:')) {
    const id = userKey.slice('user:'.length);
    if (mongoose.Types.ObjectId.isValid(id)) return User.findById(id);
  }
  if (userKey.startsWith('email:')) {
    const email = userKey.slice('email:'.length).toLowerCase().trim();
    return User.findOne({ email });
  }
  return null;
}

/**
 * @route   GET /api/users - Fetch all users
 * @route   POST /api/users - Register new user (student or admin)
 */
router.route('/')
  .get(getUsers)
  .post(createUser);

const memoryProfiles = new Map<string, any>();

/**
 * GET /api/users/profile?userKey=...
 */
router.get('/profile', async (req: Request, res: Response): Promise<void> => {
  try {
    const userKey = String(req.query.userKey || 'guest').trim();
    const user = await resolveUserByKey(userKey);
    if (user) {
      const proActive = await expireUserProIfNeeded(user);
      res.status(200).json({
        success: true,
        data: {
          name: user.name,
          email: user.email,
          branch: user.branch || 'CSE',
          department: user.department,
          semester: user.semester,
          points: user.points || 0,
          streakDays: user.streakDays || 0,
          brainGameWins: user.brainGameWins || 0,
          isProSubscriber: proActive,
          proPlan: proActive ? user.proPlan || null : null,
          proExpiryDate: proActive && user.proExpiryDate ? user.proExpiryDate.toISOString() : null,
          badges: user.badges || [],
        },
      });
      return;
    }

    const mem = memoryProfiles.get(userKey) || {
      name: 'IIIT-NR Student',
      email: 'student@iiitnr.edu.in',
      branch: 'CSE',
      department: 'Computer Science & Engineering',
      semester: 3,
      points: 0,
      streakDays: 0,
      brainGameWins: 0,
      isProSubscriber: false,
      proPlan: null,
      proExpiryDate: null,
      badges: [],
    };
    res.status(200).json({ success: true, data: mem });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to load profile',
      error: error.message,
    });
  }
});

/**
 * PUT /api/users/profile
 */
router.put('/profile', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      userKey = 'guest',
      name = 'IIIT-NR Student',
      email = 'student@iiitnr.edu.in',
      branch = 'CSE',
      semester = 3,
    } = req.body;

    const key = String(userKey).trim();
    const cleanBranch = ['CSE', 'DSAI', 'ECE', 'General'].includes(String(branch).toUpperCase())
      ? (String(branch).toUpperCase() as 'CSE' | 'DSAI' | 'ECE' | 'General')
      : 'CSE';
    const cleanSem = Math.min(8, Math.max(1, Number(semester) || 3));
    const deptMap: Record<string, string> = {
      CSE: 'Computer Science & Engineering',
      DSAI: 'Data Science & Artificial Intelligence',
      ECE: 'Electronics & Communication Engineering',
      General: 'Engineering Core',
    };

    const user = await resolveUserByKey(key);
    if (user) {
      if (String(name).trim().length >= 2) user.name = String(name).trim();
      user.branch = cleanBranch;
      user.department = deptMap[cleanBranch];
      user.semester = cleanSem;
      await user.save();

      if (String(name).trim().length >= 2) {
        await DailyQuizEntry.updateMany(
          { userKey: key },
          { $set: { studentName: String(name).trim() } }
        ).catch(() => null);
      }

      const proActive = await expireUserProIfNeeded(user);
      res.status(200).json({
        success: true,
        data: {
          name: user.name,
          email: user.email,
          branch: user.branch,
          department: user.department,
          semester: user.semester,
          points: user.points || 0,
          streakDays: user.streakDays || 0,
          brainGameWins: user.brainGameWins || 0,
          isProSubscriber: proActive,
          proPlan: proActive ? user.proPlan || null : null,
          proExpiryDate: proActive && user.proExpiryDate ? user.proExpiryDate.toISOString() : null,
          badges: user.badges || [],
        },
      });
      return;
    }

    const prev = memoryProfiles.get(key) || {};
    const updated = {
      ...prev,
      name: String(name).trim() || 'IIIT-NR Student',
      email: String(email).trim() || 'student@iiitnr.edu.in',
      branch: cleanBranch,
      department: deptMap[cleanBranch],
      semester: cleanSem,
      points: prev.points || 0,
      streakDays: prev.streakDays || 0,
      brainGameWins: prev.brainGameWins || 0,
      isProSubscriber: Boolean(prev.isProSubscriber),
      badges: prev.badges || [],
    };
    memoryProfiles.set(key, updated);
    res.status(200).json({ success: true, data: updated });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to update profile',
      error: error.message,
    });
  }
});

/**
 * GET /api/users/access-status?userKey=...
 */
router.get('/access-status', async (req: Request, res: Response): Promise<void> => {
  try {
    const userKey = String(req.query.userKey || 'guest').trim();
    const user = await resolveUserByKey(userKey);
    if (user) {
      const proActive = await expireUserProIfNeeded(user);
      res.status(200).json({
        success: true,
        data: {
          unlockedResourceIds: (user.unlockedResourceIds || []).map((id) => id.toString()),
          brainGameWins: user.brainGameWins || 0,
          isProSubscriber: proActive,
          proPlan: proActive ? user.proPlan || null : null,
          proExpiryDate:
            proActive && user.proExpiryDate ? new Date(user.proExpiryDate).toISOString() : null,
        },
      });
      return;
    }

    const mem = memoryAccessMap.get(userKey) || {
      unlockedResourceIds: [],
      brainGameWins: 0,
      isProSubscriber: false,
    };
    const memProActive = isProActiveNow(mem.isProSubscriber, mem.proExpiryDate);
    if (mem.isProSubscriber && !memProActive) {
      mem.isProSubscriber = false;
      mem.proExpiryDate = undefined;
      memoryAccessMap.set(userKey, mem);
    }
    res.status(200).json({
      success: true,
      data: {
        ...mem,
        isProSubscriber: memProActive,
        proExpiryDate: memProActive ? mem.proExpiryDate || null : null,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to load access status',
      error: error.message,
    });
  }
});

/**
 * POST /api/users/unlock-resource
 * Unlocks a milestone resource upon winning a Brain Game and awards +15 Leaderboard Points.
 */
router.post('/unlock-resource', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userKey = 'guest', resourceId, gameName, awardPoints } = req.body;
    if (!resourceId) {
      res.status(400).json({ success: false, message: 'resourceId is required.' });
      return;
    }
    const requestedPts = Number(awardPoints);
    const pts = requestedPts === 30 ? 30 : requestedPts === 25 ? 25 : 15;
    const key = String(userKey).trim();
    const resIdStr = String(resourceId);

    const user = await resolveUserByKey(key);
    if (user) {
      const existing = (user.unlockedResourceIds || []).map((id) => id.toString());
      if (mongoose.Types.ObjectId.isValid(resIdStr) && !existing.includes(resIdStr)) {
        user.unlockedResourceIds = [
          ...(user.unlockedResourceIds || []),
          new mongoose.Types.ObjectId(resIdStr),
        ];
      }
      user.brainGameWins = (user.brainGameWins || 0) + 1;
      user.points = (user.points || 0) + pts;
      if (pts === 30 && Array.isArray(user.badges) && !user.badges.includes('Perfect Sweep')) {
        user.badges = [...user.badges, 'Perfect Sweep'];
      }
      await user.save();
      await recordDailyStreakActivity(key).catch(() => null);

      res.status(200).json({
        success: true,
        data: {
          unlockedResourceIds: (user.unlockedResourceIds || []).map((id) => id.toString()),
          brainGameWins: user.brainGameWins,
          points: user.points,
          awardedPoints: pts,
        },
      });
      return;
    }

    const mem = memoryAccessMap.get(key) || {
      unlockedResourceIds: [],
      brainGameWins: 0,
      isProSubscriber: false,
    };
    if (!mem.unlockedResourceIds.includes(resIdStr)) {
      mem.unlockedResourceIds.push(resIdStr);
    }
    mem.brainGameWins += 1;
    memoryAccessMap.set(key, mem);
    await recordDailyStreakActivity(key).catch(() => null);

    res.status(200).json({
      success: true,
      data: {
        unlockedResourceIds: mem.unlockedResourceIds,
        brainGameWins: mem.brainGameWins,
        awardedPoints: 15,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to unlock resource',
      error: error.message,
    });
  }
});

/**
 * POST /api/users/subscribe
 * Activates AcademiaPYQ Pro Pass (monthly ₹49 or semester ₹149) for test/demo checkout.
 */
router.post('/subscribe', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userKey = 'guest', plan = 'monthly' } = req.body;
    const key = String(userKey).trim();
    const durationDays = plan === 'semester' ? 180 : 30;
    const expiry = new Date(Date.now() + durationDays * 86400000);

    const user = await resolveUserByKey(key);
    if (user) {
      user.isProSubscriber = true;
      user.proExpiryDate = expiry;
      await user.save();

      res.status(200).json({
        success: true,
        data: {
          isProSubscriber: true,
          proExpiryDate: expiry.toISOString(),
          plan,
        },
      });
      return;
    }

    const mem = memoryAccessMap.get(key) || {
      unlockedResourceIds: [],
      brainGameWins: 0,
      isProSubscriber: false,
    };
    mem.isProSubscriber = true;
    mem.proExpiryDate = expiry.toISOString();
    memoryAccessMap.set(key, mem);

    res.status(200).json({
      success: true,
      data: {
        isProSubscriber: true,
        proExpiryDate: expiry.toISOString(),
        plan,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to activate Pro subscription',
      error: error.message,
    });
  }
});

/**
 * POST /api/users/unsubscribe
 * Deactivates Pro Pass for testing/demo resets.
 */
router.post('/unsubscribe', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userKey = 'guest' } = req.body;
    const key = String(userKey).trim();

    const user = await resolveUserByKey(key);
    if (user) {
      user.isProSubscriber = false;
      user.proPlan = undefined;
      user.proExpiryDate = undefined;
      await user.save();
    }

    const mem = memoryAccessMap.get(key);
    if (mem) {
      mem.isProSubscriber = false;
      mem.proExpiryDate = undefined;
      memoryAccessMap.set(key, mem);
    }

    clearMemoryProStatus(key);
    if (isDBConnected()) {
      await PaymentTransaction.updateMany(
        { userKey: key, status: 'verified' },
        { $set: { status: 'rejected', adminNote: 'Deactivated by user reset' } }
      );
    }

    res.status(200).json({
      success: true,
      data: {
        isProSubscriber: false,
        proPlan: null,
        proExpiryDate: null,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to deactivate Pro subscription',
      error: error.message,
    });
  }
});

export default router;
