import { Request, Response } from 'express';
import { User } from '../models/User.js';
import { isDBConnected } from '../config/db.js';
import {
  getInMemoryUsers,
  inferBranch,
  recordQuizScoreAndAwardPoints,
} from '../utils/gamification.js';

function maskStudentEmail(email?: string): string {
  const clean = String(email || '').trim().toLowerCase();
  const atIdx = clean.indexOf('@');
  if (atIdx <= 0) return '';
  const local = clean.slice(0, atIdx);
  const domain = clean.slice(atIdx);
  const visible = local.slice(0, Math.min(7, Math.max(2, Math.ceil(local.length / 2))));
  return `${visible}***${domain}`;
}

function getYearFromSemester(sem?: number): number {
  const s = Number(sem || 1);
  if (s <= 2) return 1;
  if (s <= 4) return 2;
  if (s <= 6) return 3;
  return 4;
}

/**
 * @desc    Get top 15 students sorted by points descending
 * @route   GET /api/leaderboard
 * @query   ?branch=CSE|DSAI|ECE|All&year=1|2|3|4|All
 */
export async function getLeaderboard(req: Request, res: Response): Promise<void> {
  try {
    const branchFilter = typeof req.query.branch === 'string' ? req.query.branch.trim().toUpperCase() : '';
    const yearFilterRaw = typeof req.query.year === 'string' ? req.query.year.trim() : '';
    const yearFilterNum = ['1', '2', '3', '4'].includes(yearFilterRaw) ? Number(yearFilterRaw) : null;

    if (isDBConnected()) {
      const students = await User.find({ role: 'student' })
        .sort({ points: -1, uploadsCount: -1, quizzesCompleted: -1 })
        .lean();

      const mapped = students
        .map((u: any) => ({
          _id: String(u._id),
          name: u.name,
          email: maskStudentEmail(u.email),
          branch: inferBranch(u.department, u.branch),
          department: u.department,
          semester: u.semester,
          points: u.points || 0,
          uploadsCount: u.uploadsCount || 0,
          quizzesCompleted: u.quizzesCompleted || 0,
          badges: Array.isArray(u.badges) ? u.badges : [],
        }))
        .filter((u) => !branchFilter || branchFilter === 'ALL' || u.branch.toUpperCase() === branchFilter)
        .filter((u) => !yearFilterNum || getYearFromSemester(u.semester) === yearFilterNum)
        .slice(0, 15);

      res.status(200).json({
        success: true,
        count: mapped.length,
        storage: 'mongodb',
        data: mapped,
      });
      return;
    }

    // In-memory fallback
    const mapped = getInMemoryUsers()
      .filter((u) => u.role === 'student')
      .map((u) => ({
        _id: u._id,
        name: u.name,
        email: maskStudentEmail(u.email),
        branch: u.branch || inferBranch(u.department),
        department: u.department,
        semester: u.semester,
        points: u.points || 0,
        uploadsCount: u.uploadsCount || 0,
        quizzesCompleted: u.quizzesCompleted || 0,
        badges: u.badges || [],
      }))
      .filter((u) => !branchFilter || branchFilter === 'ALL' || u.branch.toUpperCase() === branchFilter)
      .filter((u) => !yearFilterNum || getYearFromSemester(u.semester) === yearFilterNum)
      .sort((a, b) => b.points - a.points || b.uploadsCount - a.uploadsCount)
      .slice(0, 15);

    res.status(200).json({
      success: true,
      count: mapped.length,
      storage: 'in-memory-preview',
      data: mapped,
    });
  } catch (error: any) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch leaderboard',
      error: error.message,
    });
  }
}

/**
 * @desc    Record a completed quiz score and award +10 points if score >= 4/5
 * @route   POST /api/leaderboard/quiz-score
 */
export async function submitQuizScore(req: Request, res: Response): Promise<void> {
  try {
    const { userId, resourceId, score, totalQuestions = 5 } = req.body;

    if (!resourceId || score === undefined) {
      res.status(400).json({
        success: false,
        message: 'resourceId and score are required.',
      });
      return;
    }

    const numericScore = Number(score);
    const numericTotal = Number(totalQuestions) || 5;

    if (isNaN(numericScore) || numericScore < 0 || numericScore > numericTotal) {
      res.status(400).json({
        success: false,
        message: 'Invalid score value.',
      });
      return;
    }

    const result = await recordQuizScoreAndAwardPoints({
      userId: typeof userId === 'string' ? userId : undefined,
      resourceId: String(resourceId),
      score: numericScore,
      totalQuestions: numericTotal,
    });

    res.status(200).json({
      success: true,
      message:
        result.pointsAwarded > 0
          ? `Awesome! +${result.pointsAwarded} points awarded to ${result.userName}.`
          : result.alreadyAwarded
          ? 'Quiz completed! Points were already awarded for this resource earlier.'
          : 'Quiz completed! Score 80% or higher (4/5) to earn +10 points.',
      data: result,
    });
  } catch (error: any) {
    console.error('Error submitting quiz score:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to record quiz score',
      error: error.message,
    });
  }
}
