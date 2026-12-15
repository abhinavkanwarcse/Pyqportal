import { Router, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import { GoogleGenAI, Type } from '@google/genai';
import crypto from 'crypto';
import * as pdfParseModule from 'pdf-parse';
import {
  generateWithGeminiFallback,
} from '../utils/geminiClient.js';
import { findRelevantResources } from '../controllers/resourceController.js';
import { Resource } from '../models/Resource.js';
import { isDBConnected } from '../config/db.js';
import {
  requireAuthOrGuest,
  aiGenerationLimiter,
  gradingAndAuthLimiter,
} from '../middleware/authAndRateLimit.js';
import {
  handleScenarioGauntlet,
  handleBranchQuiz,
  handleGradeRun,
} from './aiArenaHandlers.js';

const pdfParse = (pdfParseModule as any).default || pdfParseModule;

const router = Router();
const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY environment variable is not configured');
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

async function extractTextFromBuffer(buffer: Buffer, fileNameOrUrl: string): Promise<string> {
  const lower = fileNameOrUrl.toLowerCase();
  try {
    if (lower.endsWith('.pdf')) {
      const parsed = await pdfParse(buffer);
      return (parsed?.text || '').replace(/\s+/g, ' ').trim().slice(0, 9000);
    }
    const raw = buffer.toString('utf-8');
    if (lower.endsWith('.html') || lower.endsWith('.htm')) {
      return raw.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 9000);
    }
    return raw.trim().slice(0, 9000);
  } catch {
    return '';
  }
}

async function extractResourceTextById(resourceId: string): Promise<{ title: string; text: string } | null> {
  if (!resourceId || !isDBConnected()) return null;
  try {
    const doc = await Resource.findById(resourceId).lean();
    if (!doc) return null;
    const fileUrl = doc.fileUrl || '';
    if (fileUrl.startsWith('/uploads/')) {
      const rel = fileUrl.replace(/^\/uploads\//, '');
      const fullPath = path.join(process.cwd(), 'uploads', rel);
      if (fs.existsSync(fullPath)) {
        const buf = fs.readFileSync(fullPath);
        const text = await extractTextFromBuffer(buf, fullPath);
        return { title: doc.title, text };
      }
    }
    return {
      title: doc.title,
      text: `Title: ${doc.title}\nSubject Code: ${doc.subjectCode || 'N/A'}\nBranch: ${doc.branch}\nSemester: ${doc.semester}\nCategory: ${doc.category}`,
    };
  } catch {
    return null;
  }
}

function getSuggestedFollowUps(query: string): string[] {
  const q = query.toLowerCase();
  if (q.includes('dijkstra') || q.includes('graph') || q.includes('algorithm')) {
    return [
      'Show step-by-step trace table with dry run',
      'Compare time complexity: Adjacency Matrix vs List',
      'Give likely 10-mark exam question on this',
    ];
  }
  if (q.includes('paging') || q.includes('lru') || q.includes('memory') || q.includes('os')) {
    return [
      'Solve LRU page replacement for 4 frames',
      'Explain TLB hit ratio and Effective Memory Access Time',
      'Predict 5-mark PYQ on internal vs external fragmentation',
    ];
  }
  if (q.includes('acid') || q.includes('dbms') || q.includes('normalization') || q.includes('sql')) {
    return [
      'Explain 2-Phase Locking (2PL) protocol',
      'Show BCNF decomposition step-by-step example',
      'Difference between Conflict and View Serializability',
    ];
  }
  return [
    'Explain this step-by-step with an example',
    'Generate 3 practice questions with solutions',
    'Summarize into quick revision bullet points',
  ];
}

function buildSystemInstruction(hasDocumentContext: boolean, isGeneralChat: boolean): string {
  if (isGeneralChat && !hasDocumentContext) {
    return `You are Gemini, a helpful, intelligent, and friendly AI assistant.
Respond naturally and conversationally, just like Google Gemini:
- Give direct, well-structured, accurate answers for any question: coding, debugging, math, science, writing, brainstorming, or general knowledge.
- Remember and build on earlier turns in the conversation naturally.
- Use clean Markdown formatting (headings, bullet points, tables, and fenced code blocks with language tags) and standard LaTeX math ($...$ / $$...$$) where helpful.`;
  }
  return `You are Gemini inside AcademiaPYQ, a helpful AI study assistant and Resource Analyzer.
- Explain concepts clearly, solve problems step-by-step, and analyze attached documents/PYQs accurately.
- Use clean Markdown formatting (headings, bullet points, tables, and fenced code blocks) and standard LaTeX math ($...$ / $$...$$).
${hasDocumentContext ? '- Ground your analysis directly in the attached document content.' : ''}`;
}

/**
 * @route   POST /api/ai/ask
 * @desc    General ChatGPT/Gemini-style Assistant + Repository Resource Analyzer
 */
router.post('/ask', async (req: Request, res: Response) => {
  try {
    const {
      question,
      subjectCode,
      topic,
      semester,
      branch,
      mode = 'explain',
      history = [],
      resourceId = '',
    } = req.body;

    if (!question || !question.trim()) {
      res.status(400).json({
        success: false,
        message: 'Question or study topic is required',
      });
      return;
    }

    const cleanQuestion = question.trim();
    const isGeneralChat = mode === 'general';
    const searchQuery = `${cleanQuestion} ${topic || ''} ${subjectCode || ''}`;
    const matchingResources = isGeneralChat
      ? []
      : await findRelevantResources({
          query: searchQuery,
          semester: semester ? Number(semester) : undefined,
          branch: branch || undefined,
          limit: 3,
        });

    const analyzedResource = resourceId ? await extractResourceTextById(String(resourceId)) : null;

    const resourcesContext =
      matchingResources.length > 0
        ? matchingResources
            .map(
              (r, idx) =>
                `[Resource ${idx + 1}] "${r.title}" (Category: ${r.category}, Semester: ${r.semester}${
                  r.year ? `, Year: ${r.year}` : ''
                })`
            )
            .join('\n')
        : 'No exact database match.';

    const historyTurns = Array.isArray(history)
      ? history
          .slice(-12)
          .filter((m: any) => m && typeof m.text === 'string' && m.text.trim())
          .map((m: any) => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.text.trim().slice(0, 2000) }],
          }))
      : [];

    let currentTurnText = '';
    if (analyzedResource) {
      currentTurnText += `Attached Resource ("${analyzedResource.title}"):\n"""\n${analyzedResource.text}\n"""\n\n`;
    }
    currentTurnText += cleanQuestion;
    if (!isGeneralChat) {
      if (subjectCode) currentTurnText += `\n[Subject: ${subjectCode}]`;
      if (topic) currentTurnText += `\n[Topic: ${topic}]`;
      if (matchingResources.length > 0 && mode === 'explain') {
        currentTurnText += `\n\nMatching Portal Resources:\n${resourcesContext}`;
      }
      if (mode === 'analyze') {
        currentTurnText += `\n\n(Mode: Resource Analyzer — summarize key concepts, extract formulas/questions, and answer based on the attached resource.)`;
      } else if (mode === 'pyq_predictor') {
        currentTurnText += `\n\n(Mode: PYQ Predictor — provide predicted university exam questions with marking scheme and model solution points.)`;
      } else if (mode === 'quick_revision') {
        currentTurnText += `\n\n(Mode: Quick Revision — provide an ultra-dense 5-minute revision sheet.)`;
      }
    }

    const contents = [
      ...historyTurns,
      { role: 'user', parts: [{ text: currentTurnText }] },
    ];

    const followUps = getSuggestedFollowUps(cleanQuestion);

    try {
      const ai = getAiClient();
      const { response, modelUsed } = await generateWithGeminiFallback(ai, {
        contents,
        config: {
          systemInstruction: buildSystemInstruction(Boolean(analyzedResource), isGeneralChat),
          temperature: isGeneralChat ? 0.65 : 0.45,
        },
      });

      res.status(200).json({
        success: true,
        answer: response.text || 'No response generated.',
        model: modelUsed,
        matchingResources,
        suggestedFollowUps: followUps,
      });
    } catch (apiError: any) {
      console.warn('[Gemini API Fallback]', apiError.message);
      const fallbackAnswer = `### AI Study Response (Offline Fallback)\n\n**Prompt:** ${cleanQuestion}\n\n- Configure \`GEMINI_API_KEY\` in \`.env\` for live Gemini 3.5 / 2.5 responses.\n- Meanwhile, check the attached portal resources below for direct PYQs and notes.`;

      res.status(200).json({
        success: true,
        answer: fallbackAnswer,
        model: 'offline-fallback',
        matchingResources,
        suggestedFollowUps: followUps,
      });
    }
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to process AI request',
      error: error.message,
    });
  }
});

/**
 * @route   POST /api/ai/analyze-file
 * @desc    Upload any PDF, TXT, MD, or Code file and analyze/solve it with Gemini
 */
router.post('/analyze-file', memoryUpload.single('file'), async (req: Request, res: Response) => {
  try {
    const file = req.file;
    const question = String(req.body?.question || 'Analyze this file, summarize key topics, and solve any questions inside it.').trim();
    const historyRaw = req.body?.history;
    let history: any[] = [];
    if (typeof historyRaw === 'string') {
      try {
        history = JSON.parse(historyRaw);
      } catch {
        history = [];
      }
    }

    if (!file) {
      res.status(400).json({ success: false, message: 'Please attach a file to analyze.' });
      return;
    }

    const extractedText = await extractTextFromBuffer(file.buffer, file.originalname);
    const recentHistory = Array.isArray(history)
      ? history
          .slice(-6)
          .filter((m: any) => m && typeof m.text === 'string')
          .map((m: any) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text.slice(0, 600)}`)
          .join('\n')
      : '';

    const prompt = `${recentHistory ? `Conversation History:\n${recentHistory}\n\n` : ''}Uploaded File ("${file.originalname}"):\n"""\n${extractedText || '(No readable text extracted from file)'}\n"""\n\nUser Request: ${question}`;

    try {
      const ai = getAiClient();
      const { response, modelUsed } = await generateWithGeminiFallback(ai, {
        contents: prompt,
        config: {
          systemInstruction: buildSystemInstruction(true, false),
          temperature: 0.4,
        },
      });

      res.status(200).json({
        success: true,
        answer: response.text || 'No analysis generated.',
        model: modelUsed,
        fileName: file.originalname,
        suggestedFollowUps: [
          'Generate 5 practice MCQs from this file',
          'Extract all key formulas and definitions',
          'Solve the hardest question in this document step-by-step',
        ],
      });
    } catch (apiError: any) {
      console.warn('[Gemini File Analyze Fallback]', apiError.message);
      res.status(200).json({
        success: true,
        answer: `### Extracted Preview from \`${file.originalname}\`\n\n${extractedText.slice(0, 1200) || 'No text extracted.'}\n\n*(Add \`GEMINI_API_KEY\` in \`.env\` for full Gemini AI analysis.)*`,
        model: 'offline-fallback',
        fileName: file.originalname,
        suggestedFollowUps: ['Summarize key points', 'Explain main concepts'],
      });
    }
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to analyze uploaded file',
      error: error.message,
    });
  }
});

/**
 * @route   POST /api/ai/scenario-gauntlet
 * @route   POST /api/ai/branch-quiz
 * @route   POST /api/ai/grade-run
 */
router.post('/scenario-gauntlet', requireAuthOrGuest, aiGenerationLimiter, handleScenarioGauntlet);
router.post('/branch-quiz', requireAuthOrGuest, aiGenerationLimiter, handleBranchQuiz);
router.post('/grade-run', requireAuthOrGuest, gradingAndAuthLimiter, handleGradeRun);

export default router;
