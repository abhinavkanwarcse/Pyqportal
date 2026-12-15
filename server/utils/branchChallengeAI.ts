import { GoogleGenAI, Type } from '@google/genai';
import crypto from 'crypto';
import { generateWithGeminiFallback } from './geminiClient.js';
import {
  BranchQuestionItem,
  CSE_QUESTIONS,
} from '../data/branchQuestionsCSE.js';
import { DSAI_QUESTIONS } from '../data/branchQuestionsDSAI.js';
import { ECE_QUESTIONS } from '../data/branchQuestionsECE.js';
import { getCurriculumCourses, normalizeSemester } from '../data/iiitnrCurriculum.js';

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function finalizeQuestions(
  selected: BranchQuestionItem[],
  displayBranch: string,
  source: 'ai' | 'bank',
  semester?: number | null
) {
  const questions = shuffleArray(selected).map((q, idx) => {
    const indexed = q.options.map((text, optIdx) => ({
      text,
      isCorrect: optIdx === q.answerIndex,
    }));
    const shuffledOptions = shuffleArray(indexed);
    const correctIndex = shuffledOptions.findIndex((o) => o.isCorrect);
    return {
      id: q.id || `${source}-${idx + 1}`,
      branch: q.branch,
      prompt: q.prompt,
      code: q.code || undefined,
      options: shuffledOptions.map((o) => o.text),
      explanation: q.explanation,
      correctIndex,
    };
  });

  return {
    puzzlePayload: {
      passMark: 5,
      totalQuestions: questions.length,
      timeLimitSeconds: 60,
      branch: displayBranch,
      semester: semester ?? undefined,
      source,
      questions: questions.map((q) => ({
        id: q.id,
        branch: q.branch,
        prompt: q.prompt,
        code: q.code,
        options: q.options,
        explanation: q.explanation || '',
      })),
    },
    expectedAnswers: {
      passMark: 5,
      correctIndices: questions.map((q) => q.correctIndex),
    },
  };
}

function buildBankFallback(resourceBranch: string, semester?: number | null) {
  const normalized = (resourceBranch || '').trim().toUpperCase();
  let pool: BranchQuestionItem[];
  let displayBranch = 'Mixed (CSE/DSAI/ECE)';

  if (normalized === 'CSE') {
    pool = CSE_QUESTIONS;
    displayBranch = 'CSE';
  } else if (normalized === 'DSAI') {
    pool = DSAI_QUESTIONS;
    displayBranch = 'DSAI';
  } else if (normalized === 'ECE') {
    pool = ECE_QUESTIONS;
    displayBranch = 'ECE';
  } else {
    pool = [...CSE_QUESTIONS, ...DSAI_QUESTIONS, ...ECE_QUESTIONS];
  }

  return finalizeQuestions(shuffleArray(pool).slice(0, 5), displayBranch, 'bank', semester);
}

const BRANCH_TOPICS: Record<'CSE' | 'DSAI' | 'ECE' | 'MIXED', string[]> = {
  CSE: [
    'C pointer arithmetic, arrays & strings output prediction',
    'Python list slicing, mutability & recursion output prediction',
    'Data structures: stack, queue, BST traversals & hashing',
    'Time/space complexity, recursion trees & bit manipulation',
    'OS scheduling, paging & DBMS normalization / SQL edge cases',
  ],
  DSAI: [
    'Conditional probability, Bayes theorem & random variable expectation',
    'Linear algebra: eigenvalues, rank, trace & matrix orthogonality',
    'Gradient descent, regularization (L1/L2) & bias-variance tradeoff',
    'Classification metrics (precision, recall, ROC-AUC) & cross-validation',
    'PCA, clustering (k-means) & neural network activation/backprop basics',
  ],
  ECE: [
    'Signals & systems: Nyquist sampling, convolution & LTI impulse response',
    'Number systems: two’s complement, Gray code & IEEE-754 / BCD',
    'Digital logic: K-map simplification, flip-flops & synchronous counters',
    'Analog circuits: BJT/MOSFET biasing, op-amp gain & RC/RL time constants',
    'Communication & Laplace/Fourier transforms: bandwidth, SNR & modulation',
  ],
  MIXED: [
    '2 CSE code-output questions, 2 DSAI math/ML questions, and 1 ECE signals/circuits question',
    '1 CSE code-output question, 2 DSAI probability/algebra questions, and 2 ECE digital/analog questions',
  ],
};

function normalizeBranch(resourceBranch: string): {
  mode: 'CSE' | 'DSAI' | 'ECE' | 'MIXED';
  displayBranch: string;
} {
  const upper = (resourceBranch || '').trim().toUpperCase();
  if (upper === 'CSE') return { mode: 'CSE', displayBranch: 'CSE' };
  if (upper === 'DSAI') return { mode: 'DSAI', displayBranch: 'DSAI' };
  if (upper === 'ECE') return { mode: 'ECE', displayBranch: 'ECE' };
  return { mode: 'MIXED', displayBranch: 'Mixed (CSE/DSAI/ECE)' };
}

export async function generateBranchChallengeWithAI(
  resourceBranch: string,
  resourceSemester?: number | string | null
) {
  const cleanSem = normalizeSemester(resourceSemester);
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return buildBankFallback(resourceBranch, cleanSem);
  }

  const { mode, displayBranch } = normalizeBranch(resourceBranch);
  const curriculumCourses = getCurriculumCourses(resourceBranch, cleanSem);
  const sampledCourses = shuffleArray(curriculumCourses).slice(0, 5).join(', ');
  const topicSet = shuffleArray(BRANCH_TOPICS[mode]).slice(0, 3).join('; ');
  const variationSeed = crypto.randomBytes(4).toString('hex');

  const branchGuide =
    mode === 'CSE'
      ? 'Each question must be CSE-focused, preferring short C or Python code-output prediction snippets (include the snippet in "code") or crisp CS theory.'
      : mode === 'DSAI'
      ? 'Each question must test DSAI concepts (probability, linear algebra, statistics, or ML/AI fundamentals) with concrete numbers or crisp conceptual reasoning.'
      : mode === 'ECE'
      ? 'Each question must test ECE concepts (signals & systems, digital/analog circuits, or number systems) with concrete values or crisp circuit analysis.'
      : 'Mix questions across CSE (short C/Python code output), DSAI (probability/linear algebra/ML), and ECE (signals/circuits/number systems).';

  const semLabel = cleanSem ? `Semester ${cleanSem}` : 'All Semesters';
  const prompt = `Generate 5 fresh, CHALLENGING (GATE / End-Sem exam difficulty) undergraduate B.Tech (IIIT Naya Raipur, July 2025 Curriculum) multiple-choice quiz questions for "${displayBranch}" (${semLabel}).
Variation seed: ${variationSeed}.
Official IIIT-NR Curriculum Courses for this target: ${sampledCourses || topicSet}.
Additional focus areas: ${topicSet}.
Requirements:
- Make them genuinely tricky, multi-step analytical or code-tracing questions (avoid trivial definitions) while keeping prompts concise (1-3 sentences) so students must think fast to solve 5 in 60 seconds.
- Align the questions randomly across the listed ${semLabel} curriculum courses so they feel authentic to an IIIT-NR ${displayBranch} ${semLabel} student.
- ${branchGuide}
- For code questions, put ONLY the code in "code" and the question in "prompt"; for non-code questions set "code" to "".
- Provide exactly 4 distinct, plausible options per question (with realistic distractors, no "All of the above") and set "answerIndex" (0, 1, 2, or 3) to the single unambiguously correct option.
- Double-check all math, code outputs, and circuit calculations before returning.`;

  try {
    const ai = new GoogleGenAI({ apiKey });

    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Gemini Branch Challenge timeout (8s)')), 8000)
    );

    const { response } = await Promise.race([
      generateWithGeminiFallback(ai, {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        config: {
          temperature: 0.9,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                branch: {
                  type: Type.STRING,
                  description: 'Must be CSE, DSAI, or ECE',
                },
                prompt: {
                  type: Type.STRING,
                  description: 'Concise question text',
                },
                code: {
                  type: Type.STRING,
                  description: 'Optional short C/Python code snippet, or empty string',
                },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Exactly 4 distinct answer choices',
                },
                answerIndex: {
                  type: Type.INTEGER,
                  description: '0-based index (0..3) of the correct option',
                },
                explanation: {
                  type: Type.STRING,
                  description: '1-line concept explanation of why the correct option is right',
                },
              },
              required: ['branch', 'prompt', 'options', 'answerIndex'],
            },
          },
        },
      }),
      timeoutPromise,
    ]);

    const rawText = response.text?.trim();
    if (!rawText) {
      throw new Error('Empty Gemini response');
    }

    const parsed = JSON.parse(rawText);
    if (!Array.isArray(parsed) || parsed.length < 5) {
      throw new Error(`Expected 5 questions, got ${Array.isArray(parsed) ? parsed.length : 'non-array'}`);
    }

    const validated: BranchQuestionItem[] = [];
    for (let i = 0; i < 5; i++) {
      const item = parsed[i];
      const qBranch =
        item?.branch === 'CSE' || item?.branch === 'DSAI' || item?.branch === 'ECE'
          ? item.branch
          : mode === 'MIXED'
          ? 'CSE'
          : mode;
      const qPrompt = typeof item?.prompt === 'string' ? item.prompt.trim() : '';
      const qCode = typeof item?.code === 'string' && item.code.trim() ? item.code.trim() : undefined;
      const qOptions = Array.isArray(item?.options)
        ? item.options.map((o: unknown) => String(o ?? '').trim()).filter(Boolean)
        : [];
      const uniqueOptions = new Set(qOptions);
      const ansIdx = Number(item?.answerIndex);

      if (
        !qPrompt ||
        qOptions.length !== 4 ||
        uniqueOptions.size !== 4 ||
        !Number.isInteger(ansIdx) ||
        ansIdx < 0 ||
        ansIdx > 3
      ) {
        throw new Error(`Invalid AI question shape at index ${i}`);
      }

      validated.push({
        id: `ai-${variationSeed}-${i + 1}`,
        branch: qBranch,
        prompt: qPrompt,
        code: qCode,
        options: [qOptions[0], qOptions[1], qOptions[2], qOptions[3]],
        answerIndex: ansIdx,
        explanation: typeof item?.explanation === 'string' ? item.explanation.trim() : undefined,
      });
    }

    return finalizeQuestions(validated, displayBranch, 'ai', cleanSem);
  } catch (err: any) {
    console.warn(
      `[BrainArena] AI Branch Challenge generation failed (${err?.message || 'error'}), using curated bank fallback.`
    );
    return buildBankFallback(resourceBranch, cleanSem);
  }
}
