import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { isDBConnected } from '../config/db.js';
import {
  ArenaGameType,
  BrainArenaAttempt,
  BrainArenaProgress,
} from '../models/BrainArenaAttempt.js';
import { User } from '../models/User.js';
import { Resource } from '../models/Resource.js';
import { recordDailyStreakActivity } from './streakRoutes.js';
import { generateBranchChallengeWithAI } from '../utils/branchChallengeAI.js';

const router = Router();

// In-memory fallback stores when MongoDB is disconnected
const memoryAttempts = new Map<string, any>();
const memoryProgress = new Map<string, any>();

const FALLBACK_QUIZ_BANK = [
  {
    id: 'fb-1',
    prompt: 'What is the time complexity of binary search on a sorted array of size n?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    answerIndex: 1,
  },
  {
    id: 'fb-2',
    prompt: 'Which data structure uses LIFO (Last In, First Out) ordering?',
    options: ['Queue', 'Stack', 'Min-Heap', 'Hash Table'],
    answerIndex: 1,
  },
  {
    id: 'fb-3',
    prompt: 'In relational databases, ACID stands for Atomicity, Consistency, Isolation, and ___?',
    options: ['Distribution', 'Durability', 'Determinism', 'Deduplication'],
    answerIndex: 1,
  },
  {
    id: 'fb-4',
    prompt: 'What is the decimal value of binary 10110?',
    options: ['20', '22', '24', '26'],
    answerIndex: 1,
  },
  {
    id: 'fb-5',
    prompt: 'Which OSI layer is responsible for IP routing across networks?',
    options: ['Data Link Layer', 'Network Layer', 'Transport Layer', 'Session Layer'],
    answerIndex: 1,
  },
  {
    id: 'fb-6',
    prompt: 'Which logic gate outputs 1 ONLY when both inputs are 1?',
    options: ['OR', 'XOR', 'AND', 'NOR'],
    answerIndex: 2,
  },
  {
    id: 'fb-7',
    prompt: 'In probability, if P(A) = 0.35, what is P(not A)?',
    options: ['0.35', '0.50', '0.65', '0.75'],
    answerIndex: 2,
  },
];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildFallbackQuiz() {
  const chosen = shuffleArray(FALLBACK_QUIZ_BANK).slice(0, 5);
  const questions = chosen.map((q) => {
    const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.answerIndex }));
    const shuffled = shuffleArray(indexed);
    return {
      id: q.id,
      prompt: q.prompt,
      options: shuffled.map((o) => o.text),
      correctIndex: shuffled.findIndex((o) => o.isCorrect),
    };
  });
  return {
    puzzle: {
      questions: questions.map(({ id, prompt, options }) => ({ id, prompt, options })),
      passMark: 3,
    },
    expected: {
      correctIndices: questions.map((q) => q.correctIndex),
      passMark: 3,
    },
  };
}

async function resolveLoggedInUser(userKey: string) {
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

async function getOrCreateProgress(userKey: string, resourceId: string) {
  const key = `${userKey}::${resourceId}`;
  if (isDBConnected()) {
    let doc = await BrainArenaProgress.findOne({ userKey, resourceId });
    if (!doc) {
      doc = await BrainArenaProgress.create({ userKey, resourceId });
    }
    return doc;
  }
  if (!memoryProgress.has(key)) {
    memoryProgress.set(key, {
      userKey,
      resourceId,
      failedAttempts: 0,
      cooldownUntil: null,
      pointsAwarded: false,
      unlocked: false,
    });
  }
  return memoryProgress.get(key);
}

function getCooldownSeconds(cooldownUntil: Date | string | null | undefined): number {
  if (!cooldownUntil) return 0;
  const diffMs = new Date(cooldownUntil).getTime() - Date.now();
  return diffMs > 0 ? Math.ceil(diffMs / 1000) : 0;
}

/**
 * GET /api/arena/status?userKey=...&resourceId=...
 */
router.get('/status', async (req: Request, res: Response): Promise<void> => {
  try {
    const userKey = String(req.query.userKey || 'guest').trim();
    const resourceId = String(req.query.resourceId || '').trim();
    if (!resourceId) {
      res.status(400).json({ success: false, message: 'resourceId is required.' });
      return;
    }

    const progress = await getOrCreateProgress(userKey, resourceId);
    const cooldownSecondsRemaining = getCooldownSeconds(progress.cooldownUntil);

    res.status(200).json({
      success: true,
      data: {
        failedAttempts: progress.failedAttempts || 0,
        cooldownSecondsRemaining,
        fallbackUnlocked: (progress.failedAttempts || 0) >= 3,
        pointsAwarded: Boolean(progress.pointsAwarded),
        unlocked: Boolean(progress.unlocked),
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to load arena status', error: error.message });
  }
});

/**
 * POST /api/arena/attempt
 * Creates a server-tracked attempt with puzzle, time limit, and hidden expected answers.
 */
router.post('/attempt', async (req: Request, res: Response): Promise<void> => {
  try {
    const userKey = String(req.body?.userKey || 'guest').trim();
    const resourceId = String(req.body?.resourceId || '').trim();
    const gameType = String(req.body?.gameType || '') as ArenaGameType;

    if (!resourceId || !['branch_challenge', 'fallback_quiz'].includes(gameType)) {
      res.status(400).json({ success: false, message: 'Valid resourceId and gameType are required.' });
      return;
    }

    const progress = await getOrCreateProgress(userKey, resourceId);
    const cooldownSecondsRemaining = getCooldownSeconds(progress.cooldownUntil);
    if (cooldownSecondsRemaining > 0) {
      res.status(429).json({
        success: false,
        cooldownSecondsRemaining,
        message: `Cooldown active. Please wait ${cooldownSecondsRemaining}s before starting a new attempt.`,
      });
      return;
    }

    if (gameType === 'fallback_quiz' && (progress.failedAttempts || 0) < 3) {
      res.status(403).json({
        success: false,
        message: 'Fallback quiz unlocks after 3 failed attempts on this resource.',
      });
      return;
    }

    // Use the target resource's branch & semester for Branch Challenge
    let resourceBranch = String(req.body?.branch || 'General');
    let resourceSemester: number | undefined = req.body?.semester ? Number(req.body.semester) : undefined;
    if (isDBConnected() && mongoose.Types.ObjectId.isValid(resourceId)) {
      const resDoc = await Resource.findById(resourceId).select('branch semester').lean();
      if (resDoc?.branch) resourceBranch = resDoc.branch;
      if (resDoc?.semester) resourceSemester = Number(resDoc.semester);
    }

    const attemptId = crypto.randomUUID();
    let timeLimitSeconds: number | null = null;
    let puzzlePayload: any = {};
    let expectedAnswers: any = {};

    if (gameType === 'fallback_quiz') {
      const built = buildFallbackQuiz();
      puzzlePayload = built.puzzle;
      expectedAnswers = built.expected;
      timeLimitSeconds = null;
    } else if (gameType === 'branch_challenge') {
      timeLimitSeconds = 60;
      const generated = await generateBranchChallengeWithAI(resourceBranch, resourceSemester);
      puzzlePayload = generated.puzzlePayload;
      expectedAnswers = generated.expectedAnswers;
    }

    const expiresAt = timeLimitSeconds
      ? new Date(Date.now() + timeLimitSeconds * 1000 + 2000) // +2s network grace
      : null;

    if (isDBConnected()) {
      await BrainArenaAttempt.create({
        attemptId,
        userKey,
        resourceId,
        gameType,
        puzzlePayload,
        expectedAnswers,
        expiresAt,
        used: false,
        passed: false,
      });
    } else {
      memoryAttempts.set(attemptId, {
        attemptId,
        userKey,
        resourceId,
        gameType,
        puzzlePayload,
        expectedAnswers,
        expiresAt,
        used: false,
        passed: false,
      });
    }

    res.status(201).json({
      success: true,
      data: {
        attemptId,
        gameType,
        timeLimitSeconds,
        puzzle: puzzlePayload,
        failedAttempts: progress.failedAttempts || 0,
        fallbackUnlocked: (progress.failedAttempts || 0) >= 3,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to create attempt', error: error.message });
  }
});

/**
 * POST /api/arena/submit
 * Single-use server-side verification of submitted moves/answers.
 */
router.post('/submit', async (req: Request, res: Response): Promise<void> => {
  try {
    const attemptId = String(req.body?.attemptId || '').trim();
    const userKey = String(req.body?.userKey || 'guest').trim();
    const submission = req.body?.submission || {};

    if (!attemptId) {
      res.status(400).json({ success: false, message: 'attemptId is required.' });
      return;
    }

    let attempt: any;
    if (isDBConnected()) {
      attempt = await BrainArenaAttempt.findOneAndUpdate(
        { attemptId, userKey, used: false },
        { $set: { used: true } },
        { new: false }
      );
      if (!attempt) {
        res.status(409).json({
          success: false,
          message: 'Attempt not found or already used.',
        });
        return;
      }
    } else {
      attempt = memoryAttempts.get(attemptId);
      if (!attempt || attempt.userKey !== userKey || attempt.used) {
        res.status(409).json({
          success: false,
          message: 'Attempt not found or already used.',
        });
        return;
      }
      attempt.used = true;
    }

    const progress = await getOrCreateProgress(userKey, attempt.resourceId);

    // Check expiration
    const expired = Boolean(attempt.expiresAt && Date.now() > new Date(attempt.expiresAt).getTime());
    let passed = false;
    let score = 0;
    let feedback = '';

    if (expired) {
      passed = false;
      feedback = 'Time expired before submission.';
    } else if (attempt.gameType === 'fallback_quiz') {
      const answers: number[] = Array.isArray(submission.answers) ? submission.answers : [];
      const expected: number[] = attempt.expectedAnswers?.correctIndices || [];
      score = expected.reduce((acc, correctIdx, i) => acc + (answers[i] === correctIdx ? 1 : 0), 0);
      passed = score >= (attempt.expectedAnswers?.passMark || 3);
      feedback = passed
        ? `Passed untimed quiz (${score}/${expected.length})! PDF unlocked.`
        : `Scored ${score}/${expected.length}. Need at least 3/5 to unlock.`;
    } else if (attempt.gameType === 'branch_challenge') {
      const expected = attempt.expectedAnswers as {
        passMark?: number;
        correctIndices?: number[];
      };
      const correctIndices = Array.isArray(expected?.correctIndices) ? expected.correctIndices : [];
      const passMark = Number(expected?.passMark ?? 4);
      const submitted = Array.isArray(submission?.answers) ? submission.answers : [];
      let correctCount = 0;
      correctIndices.forEach((ansIdx, i) => {
        if (Number(submitted[i]) === ansIdx) {
          correctCount += 1;
        }
      });
      score = correctCount;
      passed = correctIndices.length > 0 && correctCount >= passMark;
      feedback = passed
        ? `Branch Challenge cleared (${correctCount}/${correctIndices.length} correct).`
        : `Scored ${correctCount}/${correctIndices.length}. Need ${passMark} correct to unlock.`;
    } else {
      passed = false;
      feedback = 'Game validator not yet wired for this tab.';
    }

    if (isDBConnected()) {
      await BrainArenaAttempt.updateOne({ attemptId }, { $set: { passed } });
    } else {
      attempt.passed = passed;
    }

    if (!passed) {
      progress.failedAttempts = (progress.failedAttempts || 0) + 1;
      progress.cooldownUntil = new Date(Date.now() + 10000);
      if (isDBConnected() && typeof progress.save === 'function') await progress.save();

      res.status(200).json({
        success: true,
        data: {
          passed: false,
          score,
          message: feedback,
          failedAttempts: progress.failedAttempts,
          cooldownSecondsRemaining: 10,
          fallbackUnlocked: progress.failedAttempts >= 3,
          awardedPoints: 0,
        },
      });
      return;
    }

    // Passed! Reset failure count & unlock resource
    progress.failedAttempts = 0;
    progress.cooldownUntil = null;
    progress.unlocked = true;

    let awardedPoints = 0;
    let isGuest = true;
    let totalPoints = 0;
    let unlockedResourceIds: string[] = [];
    let brainGameWins = 0;

    const user = await resolveLoggedInUser(userKey);
    if (user) {
      isGuest = false;
      const existing = (user.unlockedResourceIds || []).map((id) => id.toString());
      if (mongoose.Types.ObjectId.isValid(attempt.resourceId) && !existing.includes(attempt.resourceId)) {
        user.unlockedResourceIds = [
          ...(user.unlockedResourceIds || []),
          new mongoose.Types.ObjectId(attempt.resourceId),
        ];
      }
      user.brainGameWins = (user.brainGameWins || 0) + 1;

      if (attempt.gameType !== 'fallback_quiz' && !progress.pointsAwarded) {
        user.points = (user.points || 0) + 25;
        awardedPoints = 25;
        progress.pointsAwarded = true;
      }

      await user.save();
      await recordDailyStreakActivity(userKey).catch(() => null);
      totalPoints = user.points || 0;
      unlockedResourceIds = (user.unlockedResourceIds || []).map((id) => id.toString());
      brainGameWins = user.brainGameWins || 0;
    }

    if (isDBConnected() && typeof progress.save === 'function') await progress.save();

    res.status(200).json({
      success: true,
      data: {
        passed: true,
        score,
        message: feedback,
        awardedPoints,
        isGuest,
        totalPoints,
        unlockedResourceIds,
        brainGameWins,
        resourceId: attempt.resourceId,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, message: 'Failed to submit attempt', error: error.message });
  }
});

export default router;
