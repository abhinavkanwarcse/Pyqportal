import { Router, Request, Response } from 'express';
import mongoose from 'mongoose';
import { isDBConnected } from '../config/db.js';
import DoubtThread from '../models/DoubtThread.js';
import { MentorProfile } from '../models/Mentorship.js';
import { User } from '../models/User.js';
import { recordDailyStreakActivity } from './streakRoutes.js';

const router = Router();

const memoryThreads: any[] = [];

/**
 * GET /api/doubts/:resourceId
 */
router.get('/:resourceId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { resourceId } = req.params;
    if (isDBConnected()) {
      const threads = await DoubtThread.find({ resourceId })
        .sort({ status: 1, upvotes: -1, createdAt: -1 })
        .lean();
      res.status(200).json({ success: true, data: threads });
      return;
    }

    const threads = memoryThreads
      .filter((t) => t.resourceId === resourceId)
      .sort((a, b) => (b.upvotes || 0) - (a.upvotes || 0));
    res.status(200).json({ success: true, data: threads });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to load doubt threads',
      error: error.message,
    });
  }
});

/**
 * POST /api/doubts/:resourceId
 */
router.post('/:resourceId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { resourceId } = req.params;
    const {
      resourceTitle = '',
      courseCode = '',
      authorId = '',
      authorName = 'Student',
      authorEmail = '',
      authorBranch = 'CSE',
      authorRole = 'student',
      question,
      codeSnippet = '',
    } = req.body;

    if (!question || typeof question !== 'string' || question.trim().length < 3) {
      res.status(400).json({
        success: false,
        message: 'Please enter a clear question (at least 3 characters).',
      });
      return;
    }

    const payload = {
      resourceId,
      resourceTitle: String(resourceTitle).trim(),
      courseCode: String(courseCode).trim(),
      authorId: String(authorId).trim(),
      authorName: String(authorName).trim() || 'Student',
      authorEmail: String(authorEmail).trim(),
      authorBranch: String(authorBranch).trim() || 'CSE',
      authorRole: authorRole === 'admin' || authorRole === 'senior' ? authorRole : 'student',
      question: question.trim(),
      codeSnippet: String(codeSnippet || '').trim(),
      answers: [],
      upvotes: 0,
      upvotedBy: [],
      status: 'open' as const,
    };

    if (isDBConnected()) {
      const created = await DoubtThread.create(payload);
      res.status(201).json({ success: true, data: created });
      return;
    }

    const fallback = {
      _id: `doubt-${Date.now()}`,
      ...payload,
      createdAt: new Date().toISOString(),
    };
    memoryThreads.unshift(fallback);
    res.status(201).json({ success: true, data: fallback });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to post doubt',
      error: error.message,
    });
  }
});

/**
 * POST /api/doubts/thread/:threadId/answers
 * Post a peer or verified senior solution and award +10 Leaderboard Points.
 */
router.post('/thread/:threadId/answers', async (req: Request, res: Response): Promise<void> => {
  try {
    const { threadId } = req.params;
    const {
      responderId = '',
      authorName = 'Peer Contributor',
      authorEmail = '',
      authorRole = 'student',
      body,
      codeSnippet = '',
    } = req.body;

    if (!body || typeof body !== 'string' || body.trim().length < 3) {
      res.status(400).json({
        success: false,
        message: 'Solution cannot be empty.',
      });
      return;
    }

    let isVerifiedSenior = authorRole === 'admin' || authorRole === 'senior';
    let awardedPoints = 0;

    if (isDBConnected()) {
      if (authorEmail) {
        const cleanEmail = String(authorEmail).toLowerCase().trim();
        const user = await User.findOne({ email: cleanEmail });
        const mentor = await MentorProfile.findOne({ email: cleanEmail });
        if (mentor?.isVerifiedMentor) {
          isVerifiedSenior = true;
          mentor.verifiedAnswersCount = (mentor.verifiedAnswersCount || 0) + 1;
          await mentor.save();
        }
        if (user) {
          if (user.role === 'admin' || (user.points || 0) >= 100 || (user.uploadsCount || 0) >= 2) {
            isVerifiedSenior = true;
          }
          user.points = (user.points || 0) + 10;
          await user.save();
          awardedPoints = 10;
          await recordDailyStreakActivity(`email:${cleanEmail}`).catch(() => null);
        }
      }

      if (!mongoose.Types.ObjectId.isValid(threadId)) {
        res.status(404).json({ success: false, message: 'Doubt thread not found' });
        return;
      }

      const updated = await DoubtThread.findByIdAndUpdate(
        threadId,
        {
          $push: {
            answers: {
              responderId: String(responderId || authorEmail || '').trim(),
              authorName: String(authorName).trim() || 'Peer Contributor',
              authorEmail: String(authorEmail).trim(),
              authorRole: isVerifiedSenior ? (authorRole === 'admin' ? 'admin' : 'senior') : 'student',
              isVerifiedSenior,
              body: body.trim(),
              codeSnippet: String(codeSnippet || '').trim(),
              upvotes: 0,
              upvotedBy: [],
              isAcceptedSolution: false,
              createdAt: new Date(),
            },
          },
        },
        { new: true }
      ).lean();

      if (!updated) {
        res.status(404).json({ success: false, message: 'Doubt thread not found' });
        return;
      }

      res.status(201).json({ success: true, data: updated, awardedPoints });
      return;
    }

    const memThread = memoryThreads.find((t) => t._id === threadId);
    if (!memThread) {
      res.status(404).json({ success: false, message: 'Doubt thread not found' });
      return;
    }
    memThread.answers.push({
      _id: `ans-${Date.now()}`,
      responderId: String(responderId || '').trim(),
      authorName: String(authorName).trim() || 'Peer Contributor',
      authorEmail: String(authorEmail).trim(),
      authorRole: isVerifiedSenior ? 'senior' : 'student',
      isVerifiedSenior,
      body: body.trim(),
      codeSnippet: String(codeSnippet || '').trim(),
      upvotes: 0,
      upvotedBy: [],
      isAcceptedSolution: false,
      createdAt: new Date().toISOString(),
    });
    res.status(201).json({ success: true, data: memThread, awardedPoints: 10 });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to post solution',
      error: error.message,
    });
  }
});

/**
 * PATCH /api/doubts/thread/:threadId/upvote
 */
router.patch('/thread/:threadId/upvote', async (req: Request, res: Response): Promise<void> => {
  try {
    const { threadId } = req.params;
    const voterKey = String(req.body?.voterKey || req.ip || 'anonymous').trim();

    if (isDBConnected() && mongoose.Types.ObjectId.isValid(threadId)) {
      const updated = await DoubtThread.findOneAndUpdate(
        { _id: threadId, upvotedBy: { $ne: voterKey } },
        { $inc: { upvotes: 1 }, $addToSet: { upvotedBy: voterKey } },
        { new: true }
      ).lean();

      if (!updated) {
        const existing = await DoubtThread.findById(threadId).lean();
        if (!existing) {
          res.status(404).json({ success: false, message: 'Doubt thread not found' });
          return;
        }
        res.status(409).json({
          success: false,
          alreadyUpvoted: true,
          message: 'You have already upvoted this doubt.',
          data: existing,
        });
        return;
      }

      res.status(200).json({ success: true, data: updated });
      return;
    }

    const memThread = memoryThreads.find((t) => t._id === threadId);
    if (!memThread) {
      res.status(404).json({ success: false, message: 'Doubt thread not found' });
      return;
    }
    if (memThread.upvotedBy.includes(voterKey)) {
      res.status(409).json({ success: false, alreadyUpvoted: true, data: memThread });
      return;
    }
    memThread.upvotedBy.push(voterKey);
    memThread.upvotes += 1;
    res.status(200).json({ success: true, data: memThread });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to upvote doubt',
      error: error.message,
    });
  }
});

/**
 * PATCH /api/doubts/thread/:threadId/answers/:answerId/upvote
 */
router.patch(
  '/thread/:threadId/answers/:answerId/upvote',
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { threadId, answerId } = req.params;
      const voterKey = String(req.body?.voterKey || req.ip || 'anonymous').trim();

      if (isDBConnected() && mongoose.Types.ObjectId.isValid(threadId)) {
        const thread = await DoubtThread.findById(threadId);
        if (!thread) {
          res.status(404).json({ success: false, message: 'Doubt thread not found' });
          return;
        }
        const ans = thread.answers.find((a: any) => String(a._id) === answerId);
        if (!ans) {
          res.status(404).json({ success: false, message: 'Answer not found' });
          return;
        }
        if ((ans.upvotedBy || []).includes(voterKey)) {
          res.status(409).json({
            success: false,
            alreadyUpvoted: true,
            message: 'Already upvoted this answer.',
            data: thread,
          });
          return;
        }
        ans.upvotedBy = [...(ans.upvotedBy || []), voterKey];
        ans.upvotes = (ans.upvotes || 0) + 1;
        await thread.save();
        res.status(200).json({ success: true, data: thread });
        return;
      }

      const memThread = memoryThreads.find((t) => t._id === threadId);
      if (!memThread) {
        res.status(404).json({ success: false, message: 'Doubt thread not found' });
        return;
      }
      const ans = memThread.answers.find((a: any) => String(a._id) === answerId);
      if (!ans) {
        res.status(404).json({ success: false, message: 'Answer not found' });
        return;
      }
      if ((ans.upvotedBy || []).includes(voterKey)) {
        res.status(409).json({ success: false, alreadyUpvoted: true, data: memThread });
        return;
      }
      ans.upvotedBy = [...(ans.upvotedBy || []), voterKey];
      ans.upvotes = (ans.upvotes || 0) + 1;
      res.status(200).json({ success: true, data: memThread });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Failed to upvote answer',
        error: error.message,
      });
    }
  }
);

/**
 * PATCH /api/doubts/thread/:threadId/answers/:answerId/accept
 * Marks an answer as Accepted Solution ✓, sets thread status to resolved, and awards +25 pts.
 */
router.patch(
  '/thread/:threadId/answers/:answerId/accept',
  async (req: Request, res: Response): Promise<void> => {
    try {
      const { threadId, answerId } = req.params;
      let awardedPoints = 0;

      if (isDBConnected() && mongoose.Types.ObjectId.isValid(threadId)) {
        const thread = await DoubtThread.findById(threadId);
        if (!thread) {
          res.status(404).json({ success: false, message: 'Doubt thread not found' });
          return;
        }
        let targetAnswer: any = null;
        thread.answers.forEach((a: any) => {
          const match = String(a._id) === answerId;
          if (match) targetAnswer = a;
          a.isAcceptedSolution = match;
        });
        if (!targetAnswer) {
          res.status(404).json({ success: false, message: 'Answer not found' });
          return;
        }
        thread.status = 'resolved';
        await thread.save();

        if (targetAnswer.authorEmail) {
          const responder = await User.findOne({
            email: String(targetAnswer.authorEmail).toLowerCase().trim(),
          });
          if (responder) {
            responder.points = (responder.points || 0) + 25;
            await responder.save();
            awardedPoints = 25;
          }
        }
        res.status(200).json({ success: true, data: thread, awardedPoints });
        return;
      }

      const memThread = memoryThreads.find((t) => t._id === threadId);
      if (!memThread) {
        res.status(404).json({ success: false, message: 'Doubt thread not found' });
        return;
      }
      memThread.answers.forEach((a: any) => {
        a.isAcceptedSolution = String(a._id) === answerId;
      });
      memThread.status = 'resolved';
      res.status(200).json({ success: true, data: memThread, awardedPoints: 25 });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Failed to mark accepted solution',
        error: error.message,
      });
    }
  }
);

export default router;
