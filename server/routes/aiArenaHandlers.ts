import { Response } from 'express';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { GoogleGenAI, Type } from '@google/genai';
import { isDBConnected } from '../config/db.js';
import { QuizRun, QuizRunExplanation } from '../models/QuizRun.js';
import { CachedQuestionBatch } from '../models/CachedQuestionBatch.js';
import { User } from '../models/User.js';
import { AuthedRequest } from '../middleware/authAndRateLimit.js';
import {
  PRIMARY_GEMINI_MODEL,
  FALLBACK_GEMINI_MODEL,
} from '../utils/geminiClient.js';
import { pickFallbackGauntlet } from '../data/scenarioGauntletBank.js';
import { verifyNumberSeriesMath, FormulaType, FormulaParams } from '../utils/numberSeriesVerifier.js';
import { CSE_QUESTIONS, BranchQuestionItem } from '../data/branchQuestionsCSE.js';
import { DSAI_QUESTIONS } from '../data/branchQuestionsDSAI.js';
import { ECE_QUESTIONS } from '../data/branchQuestionsECE.js';
import { getCurriculumCourses } from '../data/iiitnrCurriculum.js';
import { recordDailyStreakActivity } from './streakRoutes.js';

interface MemoryRunRecord {
  runId: string;
  mode: 'scenario_gauntlet' | 'branch_quiz';
  userId: string;
  resourceId?: string;
  branch?: string;
  correctIndices: number[];
  explanations: QuizRunExplanation[];
  issuedAt: Date;
  expiresAt: Date;
  used: boolean;
  gradedResult?: Record<string, any>;
}

const memoryQuizRuns = new Map<string, MemoryRunRecord>();
const memoryGuestUnlocks = new Map<string, Set<string>>();
const memoryGuestBadges = new Map<string, Set<string>>();
const memoryGuestPoints = new Map<string, number>();

function getISTDateString(d: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function persistQuizRun(record: MemoryRunRecord): Promise<void> {
  if (isDBConnected()) {
    await QuizRun.create(record);
  } else {
    memoryQuizRuns.set(record.runId, record);
  }
}

async function callGeminiStructured(
  apiKey: string,
  prompt: string,
  responseSchema: any,
  timeoutMs: number = 15000
): Promise<{ rawText: string; modelUsed: string }> {
  const ai = new GoogleGenAI({ apiKey });
  const primaryModel = process.env.GEMINI_MODEL || PRIMARY_GEMINI_MODEL;
  const fallbackModel = FALLBACK_GEMINI_MODEL;

  const invoke = async (model: string) => {
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`Gemini timeout (${model})`)), timeoutMs)
    );
    return Promise.race([
      ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          temperature: 0.85,
          responseMimeType: 'application/json',
          responseSchema,
        },
      }),
      timeoutPromise,
    ]);
  };

  try {
    const res = await invoke(primaryModel);
    return { rawText: res.text?.trim() || '', modelUsed: primaryModel };
  } catch (err: any) {
    console.warn(`[AI] ${primaryModel} failed (${err?.message}), trying ${fallbackModel}`);
    const res = await invoke(fallbackModel);
    return { rawText: res.text?.trim() || '', modelUsed: fallbackModel };
  }
}

/**
 * POST /api/ai/scenario-gauntlet
 * Generates 3-in-1 Scenario & IQ Gauntlet with server-side QuizRun storage and zero answer leaks.
 */
export async function handleScenarioGauntlet(req: AuthedRequest, res: Response): Promise<void> {
  const actor = req.authUser!;
  const resourceId = typeof req.body?.resourceId === 'string' ? req.body.resourceId.trim() : undefined;
  const excludeIds: string[] = Array.isArray(req.body?.excludeIds)
    ? req.body.excludeIds.map((id: unknown) => String(id))
    : [];

  const runId = crypto.randomUUID();
  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt.getTime() + 15 * 60 * 1000);

  let clientQuestions: any[] = [];
  let correctIndices: number[] = [];
  let explanations: QuizRunExplanation[] = [];
  let source: 'ai' | 'pool' | 'bank' = 'bank';
  let modelUsed = 'local-fallback-bank';

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    const variationSeed = crypto.randomBytes(4).toString('hex');
    const prompt = `Generate a fresh 3-question "3-in-1 Scenario & IQ Gauntlet" in STRICT JSON (seed: ${variationSeed}).
Zero SVG/shape puzzles. Return EXACTLY 3 items in "questions" in this order:
1. type: "detective" — A 3-4 line campus/crime alibi scenario with 3 distinct witness clue strings in "clues" (each 1 sentence) where ONE subtle factual/scientific/logical contradiction exposes the liar among 4 suspect options.
2. type: "number_series" — A hard non-linear sequence with 6 string tokens in "sequence" where ONE token is "?" (missing term) and 4 close numerical options. You MUST provide "formulaType" ("polynomial" | "alternating" | "prime_jump") and numeric "formulaParams" matching the exact arithmetic:
   - polynomial: { a, b, c, d } for a*n^3 + b*n^2 + c*n + d (n=1..6)
   - alternating: { startEven, stepEven, startOdd, stepOdd }
   - prime_jump: { start, primeOffset, sign } (sign is 1 or -1)
3. type: "paheli_paradox" — A hard lateral-thinking "Bujho Toh Jaane" riddle or logic paradox (Knights & Knaves, uneven burn-rate fuse, 2-weighing counterfeit coins) with 4 options.

For EVERY question include: title, promptEn, storyHinglish, options (4 strings), optionsHinglish (4 strings), answerIndex (0..3), hint, hintHinglish, explanation, explanationHinglish.`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        questions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              type: { type: Type.STRING },
              title: { type: Type.STRING },
              promptEn: { type: Type.STRING },
              storyHinglish: { type: Type.STRING },
              clues: { type: Type.ARRAY, items: { type: Type.STRING } },
              sequence: { type: Type.ARRAY, items: { type: Type.STRING } },
              formulaType: { type: Type.STRING },
              formulaParams: {
                type: Type.OBJECT,
                properties: {
                  a: { type: Type.NUMBER },
                  b: { type: Type.NUMBER },
                  c: { type: Type.NUMBER },
                  d: { type: Type.NUMBER },
                  startEven: { type: Type.NUMBER },
                  stepEven: { type: Type.NUMBER },
                  startOdd: { type: Type.NUMBER },
                  stepOdd: { type: Type.NUMBER },
                  start: { type: Type.NUMBER },
                  primeOffset: { type: Type.NUMBER },
                  sign: { type: Type.NUMBER },
                },
              },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              optionsHinglish: { type: Type.ARRAY, items: { type: Type.STRING } },
              answerIndex: { type: Type.INTEGER },
              hint: { type: Type.STRING },
              hintHinglish: { type: Type.STRING },
              explanation: { type: Type.STRING },
              explanationHinglish: { type: Type.STRING },
            },
            required: [
              'type',
              'title',
              'promptEn',
              'storyHinglish',
              'options',
              'optionsHinglish',
              'answerIndex',
              'hint',
              'hintHinglish',
              'explanation',
              'explanationHinglish',
            ],
          },
        },
      },
      required: ['questions'],
    };

    try {
      const { rawText, modelUsed: usedM } = await callGeminiStructured(apiKey, prompt, schema, 15000);
      const parsed = JSON.parse(rawText);
      const items = Array.isArray(parsed?.questions) ? parsed.questions : [];
      const order = ['detective', 'number_series', 'paheli_paradox'] as const;
      if (items.length < 3) throw new Error('Less than 3 questions returned');

      const validatedClient: any[] = [];
      const validatedAns: number[] = [];
      const validatedExp: QuizRunExplanation[] = [];

      for (let i = 0; i < 3; i++) {
        const q = items[i] || {};
        const expectedType = order[i];
        const opts = Array.isArray(q.options) ? q.options.map((o: unknown) => String(o).trim()) : [];
        const optsHi = Array.isArray(q.optionsHinglish)
          ? q.optionsHinglish.map((o: unknown) => String(o).trim())
          : opts;
        const ansIdx = Number(q.answerIndex);

        if (
          opts.length !== 4 ||
          new Set(opts).size !== 4 ||
          !Number.isInteger(ansIdx) ||
          ansIdx < 0 ||
          ansIdx > 3 ||
          !q.promptEn ||
          !q.explanation
        ) {
          throw new Error(`Invalid question shape at ${i}`);
        }

        if (expectedType === 'detective') {
          if (!Array.isArray(q.clues) || q.clues.length < 3) {
            throw new Error('Detective missing 3 clues');
          }
        }

        if (expectedType === 'number_series') {
          const seq = Array.isArray(q.sequence) ? q.sequence.map((s: unknown) => String(s)) : [];
          const mathOk = verifyNumberSeriesMath({
            sequence: seq,
            options: opts,
            answerIndex: ansIdx,
            formulaType: q.formulaType as FormulaType,
            formulaParams: q.formulaParams as FormulaParams,
          });
          if (!mathOk) {
            throw new Error('Server math verifier rejected Gemini number_series');
          }
        }

        validatedAns.push(ansIdx);
        validatedExp.push({
          en: String(q.explanation).trim(),
          hinglish: String(q.explanationHinglish || q.explanation).trim(),
        });

        validatedClient.push({
          id: `ai-${variationSeed}-${i + 1}`,
          type: expectedType,
          title: String(q.title || expectedType).trim(),
          promptEn: String(q.promptEn).trim(),
          storyHinglish: String(q.storyHinglish || q.promptEn).trim(),
          ...(expectedType === 'detective' ? { clues: q.clues.slice(0, 3).map(String) } : {}),
          ...(expectedType === 'number_series' ? { sequence: q.sequence.map(String) } : {}),
          options: opts,
          optionsHinglish: optsHi.length === 4 ? optsHi : opts,
          hint: String(q.hint || 'Look closely at the pattern or contradiction.').trim(),
          hintHinglish: String(q.hintHinglish || q.hint || '').trim(),
        });
      }

      clientQuestions = validatedClient;
      correctIndices = validatedAns;
      explanations = validatedExp;
      source = 'ai';
      modelUsed = usedM;

      // Save verified batch to shared MongoDB pool for peak exam-night traffic
      if (isDBConnected()) {
        await CachedQuestionBatch.create({
          batchId: `batch-${variationSeed}`,
          mode: 'scenario_gauntlet',
          payload: clientQuestions,
          correctIndices,
          explanations,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        }).catch(() => null);
      }
    } catch (err: any) {
      console.warn(`[ScenarioGauntlet] AI error (${err?.message}), checking shared pool / fallback`);
    }
  }

  // Fallback 1: Shared Server AI Pool (CachedQuestionBatch)
  if (clientQuestions.length === 0 && isDBConnected()) {
    const cached = await CachedQuestionBatch.find({ mode: 'scenario_gauntlet' })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();
    const unseen = cached.filter((b: any) =>
      Array.isArray(b.payload) && !b.payload.some((q: any) => excludeIds.includes(q.id))
    );
    const chosen = (unseen.length > 0 ? unseen : cached)[
      Math.floor(Math.random() * Math.max(1, (unseen.length > 0 ? unseen : cached).length))
    ];
    if (chosen) {
      clientQuestions = chosen.payload;
      correctIndices = chosen.correctIndices;
      explanations = chosen.explanations;
      source = 'pool';
      modelUsed = 'cached-ai-pool';
    }
  }

  // Fallback 2: Server-wrapped bank (still backed by real QuizRun token!)
  if (clientQuestions.length === 0) {
    const picked = pickFallbackGauntlet(excludeIds);
    clientQuestions = picked.map((q) => ({
      id: q.id,
      type: q.type,
      title: q.title,
      promptEn: q.promptEn,
      storyHinglish: q.promptHi,
      ...(q.clues ? { clues: q.clues } : {}),
      ...(q.sequence ? { sequence: q.sequence } : {}),
      options: q.options,
      optionsHinglish: q.options,
      hint: q.hint,
      hintHinglish: q.hint,
    }));
    correctIndices = picked.map((q) => q.answerIndex);
    explanations = picked.map((q) => ({ en: q.explanation, hinglish: q.explanation }));
    source = 'bank';
    modelUsed = 'server-verified-bank';
  }

  await persistQuizRun({
    runId,
    mode: 'scenario_gauntlet',
    userId: actor.id,
    resourceId,
    correctIndices,
    explanations,
    issuedAt,
    expiresAt,
    used: false,
  });

  // Check if user already unlocked this resource (Practice Mode guard)
  let alreadyUnlocked = false;
  if (resourceId && !actor.isGuest && isDBConnected() && mongoose.Types.ObjectId.isValid(actor.id)) {
    const u = await User.findById(actor.id).select('unlockedResourceIds').lean();
    alreadyUnlocked = Boolean(
      u?.unlockedResourceIds?.some((id) => id.toString() === resourceId)
    );
  } else if (resourceId && actor.isGuest) {
    alreadyUnlocked = Boolean(memoryGuestUnlocks.get(actor.id)?.has(resourceId));
  }

  res.status(200).json({
    success: true,
    runId,
    mode: 'scenario_gauntlet',
    timeLimitSec: 60,
    source,
    model: modelUsed,
    alreadyUnlocked,
    questions: clientQuestions,
  });
}

/**
 * POST /api/ai/branch-quiz
 * Generates 10 engineering MCQs (4 easy, 4 medium, 2 hard) with server-only answers in QuizRun.
 */
export async function handleBranchQuiz(req: AuthedRequest, res: Response): Promise<void> {
  const actor = req.authUser!;
  const rawBranch = String(req.body?.branch || 'CSE').trim().toUpperCase();
  const branch: 'CSE' | 'DSAI' | 'ECE' =
    rawBranch === 'DSAI' ? 'DSAI' : rawBranch === 'ECE' ? 'ECE' : 'CSE';
  const semester = req.body?.semester ? Number(req.body.semester) : undefined;

  const runId = crypto.randomUUID();
  const issuedAt = new Date();
  const expiresAt = new Date(issuedAt.getTime() + 15 * 60 * 1000);

  let clientQuestions: any[] = [];
  let correctIndices: number[] = [];
  let explanations: QuizRunExplanation[] = [];
  let source: 'ai' | 'pool' | 'bank' = 'bank';

  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    const variationSeed = crypto.randomBytes(4).toString('hex');
    const courses = shuffle(getCurriculumCourses(branch, semester)).slice(0, 6).join(', ');
    const prompt = `Generate EXACTLY 10 B.Tech engineering MCQs for IIIT-NR branch "${branch}"${semester ? ` (Sem ${semester})` : ''} (seed: ${variationSeed}).
Courses context: ${courses}.
Exact difficulty distribution:
- 4 questions with difficulty: "easy"
- 4 questions with difficulty: "medium"
- 2 questions with difficulty: "hard"
For code questions (C/C++, Python, Verilog, SQL), put ONLY code in "codeSnippet" (else empty string).
Include "topic", "prompt", 4 distinct "options", "answerIndex" (0..3), and a crisp 1-line "explanation".`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        questions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              difficulty: { type: Type.STRING },
              topic: { type: Type.STRING },
              prompt: { type: Type.STRING },
              codeSnippet: { type: Type.STRING },
              options: { type: Type.ARRAY, items: { type: Type.STRING } },
              answerIndex: { type: Type.INTEGER },
              explanation: { type: Type.STRING },
            },
            required: ['difficulty', 'topic', 'prompt', 'options', 'answerIndex', 'explanation'],
          },
        },
      },
      required: ['questions'],
    };

    try {
      const { rawText } = await callGeminiStructured(apiKey, prompt, schema, 16000);
      const parsed = JSON.parse(rawText);
      const items = Array.isArray(parsed?.questions) ? parsed.questions : [];
      if (items.length < 10) throw new Error('Expected 10 questions');

      const cQs: any[] = [];
      const ans: number[] = [];
      const exps: QuizRunExplanation[] = [];

      for (let i = 0; i < 10; i++) {
        const q = items[i] || {};
        const opts = Array.isArray(q.options) ? q.options.map((o: unknown) => String(o).trim()) : [];
        const ansIdx = Number(q.answerIndex);
        if (
          opts.length !== 4 ||
          new Set(opts).size !== 4 ||
          !Number.isInteger(ansIdx) ||
          ansIdx < 0 ||
          ansIdx > 3 ||
          !q.prompt ||
          !q.explanation
        ) {
          throw new Error(`Invalid branch question at ${i}`);
        }
        const diff = q.difficulty === 'hard' ? 'hard' : q.difficulty === 'medium' ? 'medium' : 'easy';
        cQs.push({
          id: `bq-${variationSeed}-${i + 1}`,
          difficulty: diff,
          topic: String(q.topic || branch).trim(),
          prompt: String(q.prompt).trim(),
          ...(q.codeSnippet && String(q.codeSnippet).trim()
            ? { codeSnippet: String(q.codeSnippet).trim() }
            : {}),
          options: opts,
        });
        ans.push(ansIdx);
        exps.push({ en: String(q.explanation).trim() });
      }

      clientQuestions = cQs;
      correctIndices = ans;
      explanations = exps;
      source = 'ai';

      if (isDBConnected()) {
        await CachedQuestionBatch.create({
          batchId: `bpool-${variationSeed}`,
          mode: 'branch_quiz',
          branch,
          payload: clientQuestions,
          correctIndices,
          explanations,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        }).catch(() => null);
      }
    } catch (err: any) {
      console.warn(`[BranchQuiz] AI error (${err?.message}), checking shared pool / bank`);
    }
  }

  if (clientQuestions.length === 0 && isDBConnected()) {
    const cached = await CachedQuestionBatch.find({ mode: 'branch_quiz', branch })
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();
    if (cached.length > 0) {
      const chosen = cached[Math.floor(Math.random() * cached.length)];
      clientQuestions = chosen.payload;
      correctIndices = chosen.correctIndices;
      explanations = chosen.explanations;
      source = 'pool';
    }
  }

  if (clientQuestions.length === 0) {
    const bank: BranchQuestionItem[] =
      branch === 'DSAI' ? DSAI_QUESTIONS : branch === 'ECE' ? ECE_QUESTIONS : CSE_QUESTIONS;
    const easy = shuffle(bank.filter((q) => (q.difficulty || 'medium') === 'easy')).slice(0, 4);
    const med = shuffle(bank.filter((q) => (q.difficulty || 'medium') === 'medium')).slice(0, 4);
    const hard = shuffle(bank.filter((q) => (q.difficulty || 'medium') === 'hard')).slice(0, 2);
    const combined = shuffle([...easy, ...med, ...hard]);
    const filled =
      combined.length >= 10
        ? combined.slice(0, 10)
        : [...combined, ...shuffle(bank.filter((b) => !combined.includes(b)))].slice(0, 10);

    clientQuestions = filled.map((q) => ({
      id: q.id,
      difficulty: q.difficulty || 'medium',
      topic: q.topic || branch,
      prompt: q.prompt,
      ...(q.code ? { codeSnippet: q.code } : {}),
      options: q.options,
    }));
    correctIndices = filled.map((q) => q.answerIndex);
    explanations = filled.map((q) => ({
      en: q.explanation || 'Review core branch fundamentals for this topic.',
    }));
    source = 'bank';
  }

  await persistQuizRun({
    runId,
    mode: 'branch_quiz',
    userId: actor.id,
    branch,
    correctIndices,
    explanations,
    issuedAt,
    expiresAt,
    used: false,
  });

  // Check daily IST scored cap (2 scored runs/day for authenticated @iiitnr.edu.in users)
  const todayIST = getISTDateString();
  let dailyRunsUsed = 0;
  let isPracticeMode = actor.isGuest;
  if (!actor.isGuest && isDBConnected() && mongoose.Types.ObjectId.isValid(actor.id)) {
    const u = await User.findById(actor.id).select('dailyBranchQuizCount lastBranchQuizDate').lean();
    if (u?.lastBranchQuizDate === todayIST) {
      dailyRunsUsed = u.dailyBranchQuizCount || 0;
    }
    if (dailyRunsUsed >= 2) isPracticeMode = true;
  }

  res.status(200).json({
    success: true,
    runId,
    mode: 'branch_quiz',
    branch,
    timeLimitSec: 180,
    source,
    isPracticeMode,
    dailyRunsUsed,
    dailyRunsCap: 2,
    questions: clientQuestions,
  });
}

/**
 * POST /api/ai/grade-run
 * Single-use atomic idempotent grading for both scenario_gauntlet and branch_quiz.
 */
export async function handleGradeRun(req: AuthedRequest, res: Response): Promise<void> {
  const actor = req.authUser!;
  const runId = String(req.body?.runId || '').trim();
  const answers: number[] = Array.isArray(req.body?.answers)
    ? req.body.answers.map((a: unknown) => (Number.isInteger(Number(a)) ? Number(a) : -1))
    : [];

  if (!runId) {
    res.status(400).json({ success: false, message: 'runId is required.' });
    return;
  }

  let runDoc: MemoryRunRecord | null = null;

  if (isDBConnected()) {
    const existing = await QuizRun.findOne({ runId, userId: actor.id }).lean();
    if (!existing) {
      res.status(404).json({ success: false, message: 'Quiz run not found or expired.' });
      return;
    }
    if (existing.used && existing.gradedResult) {
      res.status(200).json({ success: true, idempotentReplay: true, ...existing.gradedResult });
      return;
    }
    const locked = await QuizRun.findOneAndUpdate(
      { runId, userId: actor.id, used: false },
      { $set: { used: true } },
      { new: true }
    ).lean();

    if (!locked) {
      const refetch = await QuizRun.findOne({ runId, userId: actor.id }).lean();
      if (refetch?.gradedResult) {
        res.status(200).json({ success: true, idempotentReplay: true, ...refetch.gradedResult });
        return;
      }
      res.status(409).json({ success: false, message: 'Run already graded.' });
      return;
    }
    runDoc = locked as unknown as MemoryRunRecord;
  } else {
    const mem = memoryQuizRuns.get(runId);
    if (!mem || mem.userId !== actor.id) {
      res.status(404).json({ success: false, message: 'Quiz run not found or expired.' });
      return;
    }
    if (mem.used && mem.gradedResult) {
      res.status(200).json({ success: true, idempotentReplay: true, ...mem.gradedResult });
      return;
    }
    mem.used = true;
    runDoc = mem;
  }

  const submittedAt = Date.now();
  const elapsedSec = (submittedAt - new Date(runDoc.issuedAt).getTime()) / 1000;
  const maxAllowedSec = runDoc.mode === 'scenario_gauntlet' ? 63 : 183;
  const timedOutServer = elapsedSec > maxAllowedSec;

  const total = runDoc.correctIndices.length;
  const perQuestionResults = runDoc.correctIndices.map((correctIdx, i) => {
    const picked = answers[i] ?? -1;
    const isCorrect = !timedOutServer && picked === correctIdx;
    return {
      index: i,
      correctIndex: correctIdx,
      selectedIndex: picked,
      isCorrect,
      explanation: runDoc!.explanations[i]?.en || '',
      explanationHinglish: runDoc!.explanations[i]?.hinglish || runDoc!.explanations[i]?.en || '',
    };
  });

  const score = perQuestionResults.filter((r) => r.isCorrect).length;
  let awardedPoints = 0;
  let unlocked = false;
  let perfectSweep = false;
  let isPracticeMode = false;
  let dailyCapReached = false;
  let badges: string[] = [];
  let unlockedResourceIds: string[] = [];
  let totalPoints = 0;

  if (runDoc.mode === 'scenario_gauntlet') {
    const passed = score >= 2;
    perfectSweep = score === 3;
    const targetResourceId = runDoc.resourceId;

    if (!actor.isGuest && isDBConnected() && mongoose.Types.ObjectId.isValid(actor.id)) {
      const user = await User.findById(actor.id);
      if (user) {
        const existingIds = (user.unlockedResourceIds || []).map((id) => id.toString());
        const alreadyUnlocked = Boolean(targetResourceId && existingIds.includes(targetResourceId));

        if (alreadyUnlocked) {
          isPracticeMode = true;
          unlocked = true;
        } else if (passed && targetResourceId) {
          unlocked = true;
          awardedPoints = perfectSweep ? 30 : 15;
          if (mongoose.Types.ObjectId.isValid(targetResourceId)) {
            user.unlockedResourceIds = [
              ...(user.unlockedResourceIds || []),
              new mongoose.Types.ObjectId(targetResourceId),
            ];
          }
          user.brainGameWins = (user.brainGameWins || 0) + 1;
          user.points = (user.points || 0) + awardedPoints;
          if (perfectSweep && !user.badges.includes('perfect_sweep')) {
            user.badges = [...user.badges, 'perfect_sweep'];
          }
          await user.save();
          await recordDailyStreakActivity(`user:${actor.id}`).catch(() => null);
        }
        badges = user.badges || [];
        unlockedResourceIds = (user.unlockedResourceIds || []).map((id) => id.toString());
        totalPoints = user.points || 0;
      }
    } else {
      // Guest Student Pass session
      const gUnlocks = memoryGuestUnlocks.get(actor.id) || new Set<string>();
      const gBadges = memoryGuestBadges.get(actor.id) || new Set<string>();
      const alreadyUnlocked = Boolean(targetResourceId && gUnlocks.has(targetResourceId));
      if (alreadyUnlocked) {
        isPracticeMode = true;
        unlocked = true;
      } else if (passed && targetResourceId) {
        unlocked = true;
        awardedPoints = perfectSweep ? 30 : 15;
        gUnlocks.add(targetResourceId);
        memoryGuestUnlocks.set(actor.id, gUnlocks);
        if (perfectSweep) {
          gBadges.add('perfect_sweep');
          memoryGuestBadges.set(actor.id, gBadges);
        }
        const prevPts = memoryGuestPoints.get(actor.id) || 0;
        memoryGuestPoints.set(actor.id, prevPts + awardedPoints);
      }
      badges = Array.from(gBadges);
      unlockedResourceIds = Array.from(gUnlocks);
      totalPoints = memoryGuestPoints.get(actor.id) || 0;
    }
  } else {
    // branch_quiz grading (+2 PTS/correct up to +20 PTS, capped at 2 scored runs per IST day)
    const todayIST = getISTDateString();
    if (actor.isGuest) {
      isPracticeMode = true;
    } else if (isDBConnected() && mongoose.Types.ObjectId.isValid(actor.id)) {
      const user = await User.findById(actor.id);
      if (user) {
        const sameDay = user.lastBranchQuizDate === todayIST;
        const countToday = sameDay ? user.dailyBranchQuizCount || 0 : 0;
        if (countToday >= 2) {
          isPracticeMode = true;
          dailyCapReached = true;
        } else {
          awardedPoints = Math.min(20, score * 2);
          user.dailyBranchQuizCount = countToday + 1;
          user.lastBranchQuizDate = todayIST;
          user.quizzesCompleted = (user.quizzesCompleted || 0) + 1;
          user.points = (user.points || 0) + awardedPoints;
          await user.save();
          await recordDailyStreakActivity(`user:${actor.id}`).catch(() => null);
        }
        badges = user.badges || [];
        totalPoints = user.points || 0;
      }
    }
  }

  const gradedResult = {
    runId,
    mode: runDoc.mode,
    score,
    total,
    passed: runDoc.mode === 'scenario_gauntlet' ? score >= 2 : score >= Math.ceil(total * 0.5),
    timedOutServer,
    awardedPoints,
    unlocked,
    perfectSweep,
    isPracticeMode,
    dailyCapReached,
    cooldownSeconds: runDoc.mode === 'scenario_gauntlet' && score < 2 ? 5 : 0,
    badges,
    unlockedResourceIds,
    totalPoints,
    results: perQuestionResults,
  };

  if (isDBConnected()) {
    await QuizRun.updateOne({ runId }, { $set: { gradedResult } }).catch(() => null);
  } else {
    runDoc.gradedResult = gradedResult;
  }

  res.status(200).json({ success: true, ...gradedResult });
}
