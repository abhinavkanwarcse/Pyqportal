import fs from 'fs';
import path from 'path';
import { Router, Request, Response } from 'express';
import { GoogleGenAI, Type } from '@google/genai';
import { generateWithGeminiFallback } from '../utils/geminiClient.js';
import { PDFParse } from 'pdf-parse';
import { isDBConnected } from '../config/db.js';
import { Resource } from '../models/Resource.js';
import DailyQuizEntry from '../models/DailyQuizEntry.js';
import { recordDailyStreakActivity } from './streakRoutes.js';
import {
  getCurriculumCourses,
  normalizeCurriculumBranch,
  normalizeSemester,
} from '../data/iiitnrCurriculum.js';

const router = Router();

interface DailyQuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
  sourceResourceTitle: string;
}

interface CachedDailyQuiz {
  dateKey: string;
  branch: string;
  semester: number | null;
  source: 'pdf-gemini' | 'metadata-gemini' | 'offline-fallback';
  analyzedResourceCount: number;
  questions: DailyQuizQuestion[];
  generatedAt: string;
}

const dailyQuizCache = new Map<string, CachedDailyQuiz>();
const memoryDailyLeaderboard = new Map<string, any[]>();

/**
 * Current date key in IST (resets at 12:00 midnight IST every day)
 */
function getTodayISTDateKey(): string {
  const now = new Date();
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const ist = new Date(now.getTime() + istOffsetMs);
  return ist.toISOString().slice(0, 10);
}

function getSecondsUntilMidnightIST(): number {
  const now = new Date();
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const ist = new Date(now.getTime() + istOffsetMs);
  const nextMidnightIst = new Date(ist);
  nextMidnightIst.setUTCHours(24, 0, 0, 0);
  return Math.max(1, Math.floor((nextMidnightIst.getTime() - ist.getTime()) / 1000));
}

function buildDailyFallbackQuiz(
  resources: any[],
  branchLabel: string,
  semesterNum: number | null
): DailyQuizQuestion[] {
  const courses = getCurriculumCourses(branchLabel, semesterNum);
  const semTag = semesterNum ? `Sem ${semesterNum}` : 'Core';
  const fallbackTitles =
    courses.length > 0
      ? courses.map((c) => `${branchLabel} ${semTag} • ${c}`)
      : resources.length > 0
      ? resources.map((r) => r.title)
      : [
          'CS201 • Data Structures & Algorithms',
          'MA101 • Linear Algebra & Calculus',
          'EC101 • Digital Logic Design',
          'DS201 • Probability & Statistics',
          'CS301 • Operating Systems',
        ];

  const templates = [
    (title: string): DailyQuizQuestion => ({
      question: `In "${title}", which asymptotic bound best represents a divide-and-conquer recurrence T(n) = 2T(n/2) + O(n)?`,
      options: ['O(n)', 'O(n log n)', 'O(n^2)', 'O(log n)'],
      correctIndex: 1,
      explanation: 'By Master Theorem Case 2, a=2, b=2, f(n)=Θ(n)=Θ(n^log_b(a)), so T(n) = Θ(n log n).',
      topic: 'Algorithm Complexity',
      sourceResourceTitle: title,
    }),
    (title: string): DailyQuizQuestion => ({
      question: `Based on "${title}", what is the rank-nullity relationship for an m×n matrix A?`,
      options: [
        'rank(A) + nullity(A) = n',
        'rank(A) × nullity(A) = m',
        'rank(A) - nullity(A) = m',
        'rank(A) + nullity(A) = m + n',
      ],
      correctIndex: 0,
      explanation: 'The Rank-Nullity Theorem states that rank(A) + nullity(A) equals the number of columns n.',
      topic: 'Linear Algebra',
      sourceResourceTitle: title,
    }),
    (title: string): DailyQuizQuestion => ({
      question: `In "${title}", which logic gate is universal (can implement any Boolean function)?`,
      options: ['AND', 'XOR', 'NAND', 'OR'],
      correctIndex: 2,
      explanation: 'NAND (and NOR) are functionally complete universal gates.',
      topic: 'Digital Logic',
      sourceResourceTitle: title,
    }),
    (title: string): DailyQuizQuestion => ({
      question: `From "${title}", what happens to sample variance when every observation is shifted by a constant +c?`,
      options: ['Increases by c', 'Increases by c^2', 'Remains unchanged', 'Becomes zero'],
      correctIndex: 2,
      explanation: 'Variance measures spread around the mean; shifting all values by +c leaves spread unchanged.',
      topic: 'Probability & Stats',
      sourceResourceTitle: title,
    }),
    (title: string): DailyQuizQuestion => ({
      question: `In "${title}", which scheduling or synchronization issue occurs when a low-priority process holds a lock needed by a high-priority process?`,
      options: ['Thrashing', 'Priority Inversion', 'External Fragmentation', 'Spooling'],
      correctIndex: 1,
      explanation: 'Priority inversion happens when a high-priority task waits on a resource held by a lower-priority task.',
      topic: 'Core Systems',
      sourceResourceTitle: title,
    }),
  ];

  return templates.map((fn, idx) => fn(fallbackTitles[idx % fallbackTitles.length]));
}

/**
 * GET /api/daily-quiz/today
 * Analyzes uploaded PDFs/resources via Gemini and returns today's 5-question mixed quiz.
 */
router.get('/today', async (req: Request, res: Response): Promise<void> => {
  try {
    const dateKey = getTodayISTDateKey();
    const countdownSeconds = getSecondsUntilMidnightIST();
    const userKey = String(req.query.userKey || '').trim();
    const branchNorm = normalizeCurriculumBranch(String(req.query.branch || 'CSE'));
    const branchLabel = branchNorm === 'MIXED' ? 'All' : branchNorm;
    const semesterNum = normalizeSemester(req.query.semester as string | undefined);
    const cacheKey = `${dateKey}:${branchLabel}:${semesterNum ?? 'All'}`;

    let existingAttempt: any = null;
    if (userKey) {
      if (isDBConnected()) {
        existingAttempt = await DailyQuizEntry.findOne({ dateKey, userKey }).lean();
      } else {
        existingAttempt =
          (memoryDailyLeaderboard.get(dateKey) || []).find((e) => e.userKey === userKey) || null;
      }
    }

    const cached = dailyQuizCache.get(cacheKey);
    if (cached) {
      res.status(200).json({
        success: true,
        data: {
          ...cached,
          countdownSeconds,
          alreadyAttempted: Boolean(existingAttempt),
          existingAttempt,
        },
      });
      return;
    }

    const resourceFilter: Record<string, any> = {};
    if (branchNorm !== 'MIXED') resourceFilter.branch = branchNorm;
    if (semesterNum !== null) resourceFilter.semester = semesterNum;

    let resources = isDBConnected()
      ? await Resource.find(resourceFilter).sort({ upvotes: -1, createdAt: -1 }).limit(6).lean()
      : [];
    if (isDBConnected() && resources.length === 0) {
      resources = await Resource.find(branchNorm !== 'MIXED' ? { branch: branchNorm } : {})
        .sort({ upvotes: -1, createdAt: -1 })
        .limit(6)
        .lean();
    }

    const snippets: string[] = [];
    let usedPdf = false;
    const uploadsDir = path.join(process.cwd(), 'uploads');

    for (const r of resources.slice(0, 4)) {
      const rawUrl = String((r as any).fileUrl || '');
      let pdfExcerpt = '';

      if (rawUrl.startsWith('/uploads/') || rawUrl.startsWith('uploads/')) {
        const localFilePath = path.join(uploadsDir, path.basename(rawUrl));
        if (fs.existsSync(localFilePath) && path.extname(localFilePath).toLowerCase() === '.pdf') {
          try {
            const buffer = fs.readFileSync(localFilePath);
            const parser = new PDFParse({ data: buffer });
            try {
              const parsed = await parser.getText();
              pdfExcerpt = (parsed.text || '').replace(/\s+/g, ' ').trim().slice(0, 2200);
              if (pdfExcerpt.length > 40) usedPdf = true;
            } finally {
              await parser.destroy().catch(() => {});
            }
          } catch {
            // fallback to metadata for this PDF
          }
        }
      }

      snippets.push(
        `Resource: ${(r as any).title} (${(r as any).branch} Sem ${(r as any).semester}, Subject: ${(r as any).subjectCode || 'General'})${
          pdfExcerpt ? `\nExtracted PDF Text: ${pdfExcerpt}` : ''
        }`
      );
    }

    const curriculumCourses = getCurriculumCourses(branchLabel, semesterNum);
    const shuffledCourses = [...curriculumCourses].sort(() => Math.random() - 0.5);
    const semText = semesterNum ? `Semester ${semesterNum}` : 'All Semesters';

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && (snippets.length > 0 || shuffledCourses.length > 0)) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const prompt = `You are an engineering professor at IIIT Naya Raipur creating today's Daily Quiz (${dateKey}) specifically for:
- Branch: ${branchLabel === 'All' ? 'CSE / DSAI / ECE (Mixed)' : branchLabel}
- Semester: ${semText}
- Official IIIT-NR July 2025 Curriculum Subjects: ${shuffledCourses.slice(0, 6).join(', ')}

${snippets.length > 0 ? `Matching Uploaded Portal Resources:\n${snippets.join('\n\n---\n\n')}\n` : ''}
Requirements:
- Generate exactly 5 university exam-level MCQs randomly mixing concepts across the ${branchLabel} ${semText} curriculum subjects (and uploaded resources if relevant).
- Set "sourceResourceTitle" to the exact curriculum course name or matching resource title from which each question is derived.
- Each question must have 4 distinct options, integer "correctIndex" (0-3), concise "explanation", and short 2-4 word "topic".`;

        const { response } = await generateWithGeminiFallback(ai, {
          contents: prompt,
          config: {
            temperature: 0.75,
            responseMimeType: 'application/json',
            responseJsonSchema: {
              type: Type.OBJECT,
              properties: {
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      question: { type: Type.STRING },
                      options: { type: Type.ARRAY, items: { type: Type.STRING } },
                      correctIndex: { type: Type.INTEGER },
                      explanation: { type: Type.STRING },
                      topic: { type: Type.STRING },
                      sourceResourceTitle: { type: Type.STRING },
                    },
                    required: [
                      'question',
                      'options',
                      'correctIndex',
                      'explanation',
                      'topic',
                      'sourceResourceTitle',
                    ],
                  },
                },
              },
              required: ['questions'],
            },
          },
        });

        const parsedJson = JSON.parse(response.text || '{}');
        const valid = (Array.isArray(parsedJson.questions) ? parsedJson.questions : [])
          .filter(
            (q: any) =>
              typeof q?.question === 'string' &&
              Array.isArray(q?.options) &&
              q.options.length === 4 &&
              typeof q?.correctIndex === 'number' &&
              q.correctIndex >= 0 &&
              q.correctIndex <= 3 &&
              typeof q?.explanation === 'string'
          )
          .slice(0, 5);

        if (valid.length >= 3) {
          const cachedObj: CachedDailyQuiz = {
            dateKey,
            branch: branchLabel,
            semester: semesterNum,
            source: usedPdf ? 'pdf-gemini' : 'metadata-gemini',
            analyzedResourceCount: snippets.length || shuffledCourses.length,
            questions: valid,
            generatedAt: new Date().toISOString(),
          };
          dailyQuizCache.set(cacheKey, cachedObj);
          res.status(200).json({
            success: true,
            data: {
              ...cachedObj,
              countdownSeconds,
              alreadyAttempted: Boolean(existingAttempt),
              existingAttempt,
            },
          });
          return;
        }
      } catch (err: any) {
        console.warn('[DailyQuiz] Gemini generation failed, using fallback:', err?.message || err);
      }
    }

    const fallbackObj: CachedDailyQuiz = {
      dateKey,
      branch: branchLabel,
      semester: semesterNum,
      source: 'offline-fallback',
      analyzedResourceCount: snippets.length || shuffledCourses.length || 5,
      questions: buildDailyFallbackQuiz(resources, branchLabel, semesterNum),
      generatedAt: new Date().toISOString(),
    };
    dailyQuizCache.set(cacheKey, fallbackObj);

    res.status(200).json({
      success: true,
      data: {
        ...fallbackObj,
        countdownSeconds,
        alreadyAttempted: Boolean(existingAttempt),
        existingAttempt,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to load daily mixed quiz',
      error: error.message,
    });
  }
});

/**
 * GET /api/daily-quiz/leaderboard
 * Returns today's Daily Quiz Leaderboard (automatically resets at 12 midnight IST)
 */
router.get('/leaderboard', async (_req: Request, res: Response): Promise<void> => {
  try {
    const dateKey = getTodayISTDateKey();
    const countdownSeconds = getSecondsUntilMidnightIST();

    if (isDBConnected()) {
      const entries = await DailyQuizEntry.find({ dateKey })
        .sort({ score: -1, timeTakenSeconds: 1, createdAt: 1 })
        .limit(20)
        .lean();
      res.status(200).json({
        success: true,
        data: { dateKey, countdownSeconds, entries },
      });
      return;
    }

    const entries = [...(memoryDailyLeaderboard.get(dateKey) || [])].sort(
      (a, b) => b.score - a.score || a.timeTakenSeconds - b.timeTakenSeconds
    );
    res.status(200).json({
      success: true,
      data: { dateKey, countdownSeconds, entries },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch daily leaderboard',
      error: error.message,
    });
  }
});

/**
 * POST /api/daily-quiz/submit
 * Submits today's Daily Mixed Quiz score and updates the midnight-reset leaderboard.
 */
router.post('/submit', async (req: Request, res: Response): Promise<void> => {
  try {
    const dateKey = getTodayISTDateKey();
    const {
      userKey = 'guest',
      studentName = 'IIIT-NR Student',
      branch = 'CSE',
      semester,
      score = 0,
      totalQuestions = 5,
      timeTakenSeconds = 60,
    } = req.body;
    const cleanSemester = normalizeSemester(semester);

    const cleanScore = Math.max(0, Number(score));
    const cleanTotal = Math.max(1, Number(totalQuestions));
    const accuracy = Math.round((cleanScore / cleanTotal) * 100);
    const cleanTime = Math.max(1, Number(timeTakenSeconds));
    const key = String(userKey).trim();

    await recordDailyStreakActivity(key).catch(() => null);

    if (isDBConnected()) {
      const existing = await DailyQuizEntry.findOne({ dateKey, userKey: key }).lean();
      if (existing) {
        res.status(409).json({
          success: false,
          alreadyAttempted: true,
          message: "You have already completed today's Daily Quiz! Come back after 12:00 midnight.",
          data: existing,
        });
        return;
      }

      const entry = (
        await DailyQuizEntry.create({
          dateKey,
          userKey: key,
          studentName: String(studentName).trim() || 'IIIT-NR Student',
          branch: String(branch).toUpperCase(),
          semester: cleanSemester ?? undefined,
          score: cleanScore,
          totalQuestions: cleanTotal,
          accuracy,
          timeTakenSeconds: cleanTime,
        })
      ).toObject();

      res.status(200).json({ success: true, data: entry });
      return;
    }

    const list = memoryDailyLeaderboard.get(dateKey) || [];
    const existingMem = list.find((e) => e.userKey === key);
    if (existingMem) {
      res.status(409).json({
        success: false,
        alreadyAttempted: true,
        message: "You have already completed today's Daily Quiz! Come back after 12:00 midnight.",
        data: existingMem,
      });
      return;
    }

    const record = {
      _id: `dq-${Date.now()}`,
      dateKey,
      userKey: key,
      studentName: String(studentName).trim() || 'IIIT-NR Student',
      branch: String(branch).toUpperCase(),
      semester: cleanSemester ?? undefined,
      score: cleanScore,
      totalQuestions: cleanTotal,
      accuracy,
      timeTakenSeconds: cleanTime,
      createdAt: new Date().toISOString(),
    };
    list.push(record);
    memoryDailyLeaderboard.set(dateKey, list);

    res.status(200).json({ success: true, data: record });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to submit daily quiz score',
      error: error.message,
    });
  }
});

export default router;
