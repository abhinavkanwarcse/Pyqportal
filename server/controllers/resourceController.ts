import { Request, Response } from 'express';
import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';
import jwt from 'jsonwebtoken';
import { GoogleGenAI, Type } from '@google/genai';
import { generateWithGeminiFallback } from '../utils/geminiClient.js';
import { PDFParse } from 'pdf-parse';
import {
  Resource,
  RESOURCE_CATEGORIES,
  ResourceCategory,
  AcademicBranch,
  ACADEMIC_BRANCHES,
} from '../models/Resource.js';
import { User } from '../models/User.js';
import { isDBConnected } from '../config/db.js';
import {
  ensureSeedDocumentsExist,
  generateAcademicDocumentHtml,
} from '../utils/documentGenerator.js';
import {
  awardUploadPoints,
  awardUpvotePoints,
} from '../utils/gamification.js';

// Pre-populate sample documents in uploads directory
ensureSeedDocumentsExist();

/**
 * Demonstration sample data used as fallback when an external MongoDB instance
 * is not yet connected in the current runtime environment.
 */
interface FallbackResource {
  _id: string;
  title: string;
  subjectCode?: string;
  semester: number;
  branch: AcademicBranch;
  category: ResourceCategory;
  courseType?: string;
  year?: number;
  fileUrl: string;
  uploadedBy: {
    _id: string;
    name: string;
    email: string;
    role: 'student' | 'admin';
    department: string;
    semester: number;
  };
  upvotes: number;
  upvotedBy?: string[];
  accessTier?: 'free' | 'milestone' | 'pro';
  milestoneRequirement?: string;
  createdAt: Date;
  updatedAt: Date;
}

const JWT_SECRET = process.env.JWT_SECRET || 'academiapyq-jwt-secret-2026';

function extractVoterKey(req: Request): string {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { id?: string; email?: string };
      if (decoded?.id) return `user:${decoded.id}`;
      if (decoded?.email) return `email:${decoded.email.toLowerCase()}`;
    } catch {
      // ignore invalid token and fall back
    }
  }
  const bodyVoter = typeof req.body?.voterId === 'string' ? req.body.voterId.trim() : '';
  if (bodyVoter) return `voter:${bodyVoter}`;
  return `ip:${req.ip || 'anonymous'}`;
}

const INITIAL_SEED_RESOURCES: FallbackResource[] = [
  // --- CSE (Computer Science & Engineering) Resources ---
  {
    _id: 'res-seed-1',
    title: 'Operating Systems End-Sem Solved PYQ 2024 (Paging, LRU, Deadlocks & Synchronization)',
    subjectCode: 'CS301',
    semester: 5,
    branch: 'CSE',
    category: 'PYQ',
    courseType: 'Core Theory',
    year: 2024,
    fileUrl: '/uploads/OS-EndSem-2024-Solved-PYQ.html',
    uploadedBy: {
      _id: 'usr-prof-1',
      name: 'Dr. Aris Thorne',
      email: 'thorne@university.edu',
      role: 'admin',
      department: 'Computer Science & Engineering',
      semester: 5,
    },
    upvotes: 42,
    createdAt: new Date(Date.now() - 86400000 * 3),
    updatedAt: new Date(Date.now() - 86400000 * 3),
  },
  {
    _id: 'res-seed-2',
    title: 'Master Theorem, Recurrence Relations & Asymptotic Complexity Cheat-Sheet',
    subjectCode: 'CS201',
    semester: 3,
    branch: 'CSE',
    category: 'Lecture Notes',
    courseType: 'Core Theory',
    year: 2024,
    fileUrl: '/uploads/Master-Theorem-Algorithms-Notes.html',
    uploadedBy: {
      _id: 'usr-stud-1',
      name: 'Rohan Sharma',
      email: 'rohan.s@student.edu',
      role: 'student',
      department: 'Computer Science',
      semester: 3,
    },
    upvotes: 38,
    createdAt: new Date(Date.now() - 86400000 * 5),
    updatedAt: new Date(Date.now() - 86400000 * 5),
  },
  {
    _id: 'res-seed-3',
    title: 'Graph Algorithms Mid-Sem PYQ 2023 (Dijkstra, Bellman-Ford, Kruskal & Prim Minimum Spanning Tree)',
    subjectCode: 'CS201',
    semester: 3,
    branch: 'CSE',
    category: 'PYQ',
    courseType: 'Core Theory',
    year: 2023,
    fileUrl: '/uploads/Graph-Algorithms-MidSem-PYQ.html',
    uploadedBy: {
      _id: 'usr-stud-2',
      name: 'Ananya Verma',
      email: 'ananya.v@student.edu',
      role: 'student',
      department: 'Information Technology',
      semester: 3,
    },
    upvotes: 29,
    createdAt: new Date(Date.now() - 86400000 * 10),
    updatedAt: new Date(Date.now() - 86400000 * 10),
  },
  {
    _id: 'res-seed-4',
    title: 'DBMS End-Term Solved PYQ 2024 (ACID Transactions, 3NF/BCNF Normalization & B+ Trees)',
    subjectCode: 'CS302',
    semester: 4,
    branch: 'CSE',
    category: 'PYQ',
    courseType: 'Core Theory',
    year: 2024,
    fileUrl: '/uploads/DBMS-EndTerm-Solved-PYQ-2024.html',
    uploadedBy: {
      _id: 'usr-prof-2',
      name: 'Prof. Sarah Jenkins',
      email: 'jenkins@university.edu',
      role: 'admin',
      department: 'Computer Science & Engineering',
      semester: 4,
    },
    upvotes: 51,
    createdAt: new Date(Date.now() - 86400000 * 2),
    updatedAt: new Date(Date.now() - 86400000 * 2),
  },
  {
    _id: 'res-seed-5',
    title: 'Computer Networks Comprehensive PYQ & Viva Questions (TCP vs UDP, Subnetting, OSI Model)',
    subjectCode: 'CS401',
    semester: 6,
    branch: 'CSE',
    category: 'PYQ',
    courseType: 'Core Theory',
    year: 2024,
    fileUrl: '/uploads/Computer-Networks-PYQ-ExamGuide.html',
    uploadedBy: {
      _id: 'usr-stud-3',
      name: 'Vikram Patel',
      email: 'vikram.p@student.edu',
      role: 'student',
      department: 'Computer Science',
      semester: 6,
    },
    upvotes: 35,
    createdAt: new Date(Date.now() - 86400000 * 7),
    updatedAt: new Date(Date.now() - 86400000 * 7),
  },
  {
    _id: 'res-seed-6',
    title: 'Unix Shell Scripting, Semaphore IPC & Threads Lab Manual',
    subjectCode: 'CS301',
    semester: 5,
    branch: 'CSE',
    category: 'Lab Manual',
    courseType: 'Practical / Lab',
    year: 2024,
    fileUrl: '/uploads/OS-Lab-Manual-Unix-Shell.html',
    uploadedBy: {
      _id: 'usr-prof-1',
      name: 'Dr. Aris Thorne',
      email: 'thorne@university.edu',
      role: 'admin',
      department: 'Computer Science & Engineering',
      semester: 5,
    },
    upvotes: 21,
    createdAt: new Date(Date.now() - 86400000 * 12),
    updatedAt: new Date(Date.now() - 86400000 * 12),
  },

  // --- DSAI (Data Science & Artificial Intelligence) Resources ---
  {
    _id: 'res-seed-dsai-1',
    title: 'Deep Learning & Neural Architectures End-Sem Solved PYQ 2024 (Backprop, CNNs, Attention & Transformers)',
    subjectCode: 'AI301',
    semester: 6,
    branch: 'DSAI',
    category: 'PYQ',
    courseType: 'Core Theory',
    year: 2024,
    fileUrl: '/uploads/Deep-Learning-Neural-Nets-PYQ.html',
    uploadedBy: {
      _id: 'usr-prof-2',
      name: 'Prof. Sarah Jenkins',
      email: 'jenkins@university.edu',
      role: 'admin',
      department: 'Data Science & AI',
      semester: 6,
    },
    upvotes: 46,
    createdAt: new Date(Date.now() - 86400000 * 1),
    updatedAt: new Date(Date.now() - 86400000 * 1),
  },
  {
    _id: 'res-seed-dsai-2',
    title: 'Probability, Statistics & Bayesian Inference Lecture Notes for Data Science & AI',
    subjectCode: 'DS201',
    semester: 4,
    branch: 'DSAI',
    category: 'Lecture Notes',
    courseType: 'Core Theory',
    year: 2024,
    fileUrl: '/uploads/Probability-Stats-ML-Notes.html',
    uploadedBy: {
      _id: 'usr-stud-1',
      name: 'Rohan Sharma',
      email: 'rohan.s@student.edu',
      role: 'student',
      department: 'Data Science & AI',
      semester: 4,
    },
    upvotes: 39,
    createdAt: new Date(Date.now() - 86400000 * 4),
    updatedAt: new Date(Date.now() - 86400000 * 4),
  },
  {
    _id: 'res-seed-dsai-3',
    title: 'Machine Learning & Data Science with PyTorch Lab Manual (PCA, Regression, Gradient Descent)',
    subjectCode: 'DS301',
    semester: 5,
    branch: 'DSAI',
    category: 'Lab Manual',
    courseType: 'Practical / Lab',
    year: 2024,
    fileUrl: '/uploads/PyTorch-DataScience-Lab-Manual.html',
    uploadedBy: {
      _id: 'usr-stud-2',
      name: 'Ananya Verma',
      email: 'ananya.v@student.edu',
      role: 'student',
      department: 'Data Science & AI',
      semester: 5,
    },
    upvotes: 31,
    createdAt: new Date(Date.now() - 86400000 * 6),
    updatedAt: new Date(Date.now() - 86400000 * 6),
  },

  // --- ECE (Electronics & Communication Engineering) Resources ---
  {
    _id: 'res-seed-ece-1',
    title: 'Digital Signal Processing (DSP) & Filter Design Solved End-Sem PYQ 2024 (Z-Transform, FFT & IIR/FIR)',
    subjectCode: 'EC302',
    semester: 5,
    branch: 'ECE',
    category: 'PYQ',
    courseType: 'Core Theory',
    year: 2024,
    fileUrl: '/uploads/DSP-Filter-Design-Solved-PYQ.html',
    uploadedBy: {
      _id: 'usr-prof-1',
      name: 'Dr. Aris Thorne',
      email: 'thorne@university.edu',
      role: 'admin',
      department: 'Electronics & Communication',
      semester: 5,
    },
    upvotes: 44,
    createdAt: new Date(Date.now() - 86400000 * 2),
    updatedAt: new Date(Date.now() - 86400000 * 2),
  },
  {
    _id: 'res-seed-ece-2',
    title: 'Signals & Systems Comprehensive Lecture Notes (Continuous & Discrete Fourier Transforms, LTI Systems)',
    subjectCode: 'EC201',
    semester: 3,
    branch: 'ECE',
    category: 'Lecture Notes',
    courseType: 'Core Theory',
    year: 2024,
    fileUrl: '/uploads/Signals-and-Systems-Notes.html',
    uploadedBy: {
      _id: 'usr-stud-4',
      name: 'Pooja Iyer',
      email: 'pooja.i@student.edu',
      role: 'student',
      department: 'Electronics & Communication',
      semester: 3,
    },
    upvotes: 37,
    createdAt: new Date(Date.now() - 86400000 * 5),
    updatedAt: new Date(Date.now() - 86400000 * 5),
  },
  {
    _id: 'res-seed-ece-3',
    title: 'Microprocessors 8086 & Embedded ARM Microcontroller Architecture Lab Manual',
    subjectCode: 'EC301',
    semester: 5,
    branch: 'ECE',
    category: 'Lab Manual',
    courseType: 'Practical / Lab',
    year: 2024,
    fileUrl: '/uploads/Microprocessors-8086-Lab-Manual.html',
    uploadedBy: {
      _id: 'usr-stud-3',
      name: 'Vikram Patel',
      email: 'vikram.p@student.edu',
      role: 'student',
      department: 'Electronics & Communication',
      semester: 5,
    },
    upvotes: 26,
    createdAt: new Date(Date.now() - 86400000 * 9),
    updatedAt: new Date(Date.now() - 86400000 * 9),
  },

  // --- General / First-Year Engineering Resources ---
  {
    _id: 'res-seed-7',
    title: 'Engineering Mathematics III (Fourier Series, Laplace Transforms & Differential Equations Notes)',
    subjectCode: 'MA201',
    semester: 3,
    branch: 'General',
    category: 'Lecture Notes',
    courseType: 'Core Theory',
    year: 2024,
    fileUrl: '/uploads/Engg-Math-Fourier-Laplace-Notes.html',
    uploadedBy: {
      _id: 'usr-stud-4',
      name: 'Pooja Iyer',
      email: 'pooja.i@student.edu',
      role: 'student',
      department: 'Electrical & Electronics',
      semester: 3,
    },
    upvotes: 19,
    createdAt: new Date(Date.now() - 86400000 * 8),
    updatedAt: new Date(Date.now() - 86400000 * 8),
  },

  // --- 10 Game-Locked Dummy Vault Resources ---
  {
    _id: 'res-vault-1',
    title: 'CS401 • Compiler Design & Parsing Topper Vault (LL/LR Tables)',
    subjectCode: 'CS401',
    semester: 6,
    branch: 'CSE',
    category: 'PYQ',
    courseType: 'Systems Core',
    year: 2025,
    fileUrl: '/uploads/CS401-Compiler-Design-Challenge-Pack.html',
    uploadedBy: {
      _id: 'usr-prof-1',
      name: 'Dr. Aris Thorne',
      email: 'thorne@university.edu',
      role: 'admin',
      department: 'Computer Science & Engineering',
      semester: 6,
    },
    upvotes: 29,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
    createdAt: new Date(Date.now() - 86400000 * 7),
    updatedAt: new Date(Date.now() - 86400000 * 7),
  },
  {
    _id: 'res-vault-2',
    title: 'CS304 • DBMS Query Optimization & B+ Trees Solved PYQ',
    subjectCode: 'CS304',
    semester: 5,
    branch: 'CSE',
    category: 'PYQ',
    courseType: 'Core Computer Science',
    year: 2025,
    fileUrl: '/uploads/CS304-DBMS-Normalization-Solved-Vault.html',
    uploadedBy: {
      _id: 'usr-stud-1',
      name: 'Rohan Sharma',
      email: 'rohan.s@student.edu',
      role: 'student',
      department: 'Computer Science & Engineering',
      semester: 5,
    },
    upvotes: 44,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
    createdAt: new Date(Date.now() - 86400000 * 6),
    updatedAt: new Date(Date.now() - 86400000 * 6),
  },
  {
    _id: 'res-vault-3',
    title: 'CS402 • Distributed Systems, Raft & Paxos Cheat-Sheet',
    subjectCode: 'CS402',
    semester: 7,
    branch: 'CSE',
    category: 'Lecture Notes',
    courseType: 'Systems Core',
    year: 2025,
    fileUrl: '/uploads/CS402-Distributed-Systems-Notes-Vault.html',
    uploadedBy: {
      _id: 'usr-prof-1',
      name: 'Dr. Aris Thorne',
      email: 'thorne@university.edu',
      role: 'admin',
      department: 'Computer Science & Engineering',
      semester: 7,
    },
    upvotes: 33,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
    createdAt: new Date(Date.now() - 86400000 * 5),
    updatedAt: new Date(Date.now() - 86400000 * 5),
  },
  {
    _id: 'res-vault-4',
    title: 'DS305 • Natural Language Processing & Attention Solved PYQ',
    subjectCode: 'DS305',
    semester: 6,
    branch: 'DSAI',
    category: 'PYQ',
    courseType: 'AI Specialization',
    year: 2025,
    fileUrl: '/uploads/DS305-NLP-Transformers-Solved-Vault.html',
    uploadedBy: {
      _id: 'usr-stud-2',
      name: 'Ananya Verma',
      email: 'ananya.v@student.edu',
      role: 'student',
      department: 'Data Science & AI',
      semester: 6,
    },
    upvotes: 38,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
    createdAt: new Date(Date.now() - 86400000 * 4),
    updatedAt: new Date(Date.now() - 86400000 * 4),
  },
  {
    _id: 'res-vault-5',
    title: 'DS401 • Reinforcement Learning & MDP Lab Manual',
    subjectCode: 'DS401',
    semester: 7,
    branch: 'DSAI',
    category: 'Lab Manual',
    courseType: 'Practical / Lab',
    year: 2024,
    fileUrl: '/uploads/DS401-Reinforcement-Learning-Lab-Vault.html',
    uploadedBy: {
      _id: 'usr-prof-2',
      name: 'Prof. Sarah Jenkins',
      email: 'jenkins@university.edu',
      role: 'admin',
      department: 'Data Science & AI',
      semester: 7,
    },
    upvotes: 24,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
    createdAt: new Date(Date.now() - 86400000 * 4),
    updatedAt: new Date(Date.now() - 86400000 * 4),
  },
  {
    _id: 'res-vault-6',
    title: 'DS204 • Data Mining, Clustering & Apriori Exam Bank',
    subjectCode: 'DS204',
    semester: 4,
    branch: 'DSAI',
    category: 'Lecture Notes',
    courseType: 'Data Science Core',
    year: 2025,
    fileUrl: '/uploads/DS204-Data-Mining-Warehousing-Vault.html',
    uploadedBy: {
      _id: 'usr-stud-2',
      name: 'Ananya Verma',
      email: 'ananya.v@student.edu',
      role: 'student',
      department: 'Data Science & AI',
      semester: 4,
    },
    upvotes: 27,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
    createdAt: new Date(Date.now() - 86400000 * 3),
    updatedAt: new Date(Date.now() - 86400000 * 3),
  },
  {
    _id: 'res-vault-7',
    title: 'EC302 • CMOS VLSI Design & Timing Analysis Solved PYQ',
    subjectCode: 'EC302',
    semester: 6,
    branch: 'ECE',
    category: 'PYQ',
    courseType: 'Core Electronics',
    year: 2025,
    fileUrl: '/uploads/EC302-VLSI-CMOS-Design-Vault.html',
    uploadedBy: {
      _id: 'usr-stud-3',
      name: 'Kabir Malhotra',
      email: 'kabir.m@student.edu',
      role: 'student',
      department: 'Electronics & Communication',
      semester: 6,
    },
    upvotes: 31,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
    createdAt: new Date(Date.now() - 86400000 * 3),
    updatedAt: new Date(Date.now() - 86400000 * 3),
  },
  {
    _id: 'res-vault-8',
    title: 'EC305 • Electromagnetic Waves & Antenna Array Formula Pack',
    subjectCode: 'EC305',
    semester: 5,
    branch: 'ECE',
    category: 'Lecture Notes',
    courseType: 'RF & Microwave',
    year: 2024,
    fileUrl: '/uploads/EC305-Antenna-Wave-Propagation-Vault.html',
    uploadedBy: {
      _id: 'usr-stud-3',
      name: 'Kabir Malhotra',
      email: 'kabir.m@student.edu',
      role: 'student',
      department: 'Electronics & Communication',
      semester: 5,
    },
    upvotes: 22,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
    createdAt: new Date(Date.now() - 86400000 * 2),
    updatedAt: new Date(Date.now() - 86400000 * 2),
  },
  {
    _id: 'res-vault-9',
    title: 'EC206 • Control Systems Root Locus & Nyquist Lab Guide',
    subjectCode: 'EC206',
    semester: 4,
    branch: 'ECE',
    category: 'Lab Manual',
    courseType: 'Practical / Lab',
    year: 2025,
    fileUrl: '/uploads/EC206-Control-Systems-Bode-Nyquist-Vault.html',
    uploadedBy: {
      _id: 'usr-stud-4',
      name: 'Pooja Iyer',
      email: 'pooja.i@student.edu',
      role: 'student',
      department: 'Electrical & Electronics',
      semester: 4,
    },
    upvotes: 19,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
    createdAt: new Date(Date.now() - 86400000 * 2),
    updatedAt: new Date(Date.now() - 86400000 * 2),
  },
  {
    _id: 'res-vault-10',
    title: 'MA202 • Discrete Mathematics & Graph Theory Bonus PYQ Set',
    subjectCode: 'MA202',
    semester: 3,
    branch: 'General',
    category: 'PYQ',
    courseType: 'Core Engineering Mathematics',
    year: 2025,
    fileUrl: '/uploads/MA202-Discrete-Math-Graph-Theory-Vault.html',
    uploadedBy: {
      _id: 'usr-stud-4',
      name: 'Pooja Iyer',
      email: 'pooja.i@student.edu',
      role: 'student',
      department: 'Electrical & Electronics',
      semester: 3,
    },
    upvotes: 41,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
    createdAt: new Date(Date.now() - 86400000),
    updatedAt: new Date(Date.now() - 86400000),
  }
];

let inMemoryResources: FallbackResource[] = [...INITIAL_SEED_RESOURCES];

export function getInMemoryResourcesList(): FallbackResource[] {
  return inMemoryResources;
}

export function deleteInMemoryResourceById(id: string): boolean {
  const initialLength = inMemoryResources.length;
  inMemoryResources = inMemoryResources.filter((r) => r._id !== id);
  return inMemoryResources.length < initialLength;
}

export function updateInMemoryResourceAccessTier(
  id: string,
  accessTier: 'free' | 'milestone' | 'pro'
) {
  const target = inMemoryResources.find((r) => r._id === id);
  if (!target) return null;
  target.accessTier = accessTier;
  return target;
}

export function resetInMemoryResourcesList(): void {
  inMemoryResources = [...INITIAL_SEED_RESOURCES];
}

/**
 * Intelligent helper to find matching resources based on student doubt / query keywords.
 */
export async function findRelevantResources(options: {
  query: string;
  semester?: number;
  category?: string;
  branch?: string;
  limit?: number;
}): Promise<any[]> {
  const { query, semester, category, branch, limit = 4 } = options;

  const stopWords = new Set([
    'what', 'is', 'are', 'the', 'explain', 'how', 'to', 'for', 'a', 'an',
    'in', 'of', 'and', 'with', 'please', 'me', 'give', 'about', 'need',
    'questions', 'question', 'exam', 'paper', 'university', 'college', 'help',
    'find', 'show', 'provide', 'solve', 'solution', 'i', 'my', 'study', 'studying',
  ]);

  const rawTokens = query
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stopWords.has(w));

  // If live MongoDB is active
  if (isDBConnected()) {
    try {
      const orConditions: any[] = [];
      for (const token of rawTokens) {
        orConditions.push({ title: { $regex: token, $options: 'i' } });
        orConditions.push({ courseType: { $regex: token, $options: 'i' } });
        orConditions.push({ category: { $regex: token, $options: 'i' } });
        orConditions.push({ subjectCode: { $regex: token, $options: 'i' } });
      }

      const filter: any = {};
      if (orConditions.length > 0) {
        filter.$or = orConditions;
      }
      if (semester) {
        filter.semester = Number(semester);
      }
      if (category) {
        filter.category = category;
      }
      if (branch && branch.toLowerCase() !== 'all') {
        filter.branch = branch.toUpperCase();
      }

      const docs = await Resource.find(filter)
        .populate('uploadedBy', 'name email department role semester')
        .sort({ upvotes: -1, createdAt: -1 })
        .limit(limit)
        .lean();

      if (docs.length > 0) return docs;

      // Fallback: top upvoted in MongoDB
      const fallbackFilter: any = {};
      if (branch && branch.toLowerCase() !== 'all') {
        fallbackFilter.branch = branch.toUpperCase();
      }
      return await Resource.find(fallbackFilter)
        .populate('uploadedBy', 'name email department role semester')
        .sort({ upvotes: -1 })
        .limit(limit)
        .lean();
    } catch (dbErr) {
      console.warn('Error querying MongoDB for AI resources:', dbErr);
    }
  }

  // Fallback in-memory search
  let pool = [...inMemoryResources];

  if (branch && branch.toLowerCase() !== 'all') {
    pool = pool.filter((r) => r.branch === branch.toUpperCase());
  }
  if (semester) {
    const semNum = Number(semester);
    if (!isNaN(semNum)) pool = pool.filter((r) => r.semester === semNum);
  }
  if (category) {
    pool = pool.filter((r) => r.category.toLowerCase() === category.toLowerCase());
  }

  if (rawTokens.length === 0) {
    return pool.sort((a, b) => b.upvotes - a.upvotes).slice(0, limit);
  }

  const scored = pool.map((r) => {
    let score = 0;
    const titleLower = r.title.toLowerCase();
    const catLower = r.category.toLowerCase();
    const typeLower = (r.courseType || '').toLowerCase();
    const codeLower = (r.subjectCode || '').toLowerCase();

    for (const token of rawTokens) {
      if (titleLower.includes(token)) score += 6;
      if (typeLower.includes(token)) score += 3;
      if (catLower.includes(token)) score += 2;
      if (codeLower.includes(token)) score += 5;
    }

    // Boost with upvotes
    score += (r.upvotes || 0) * 0.05;

    return { resource: r, score };
  });

  const matching = scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((s) => s.resource);

  if (matching.length > 0) {
    return matching.slice(0, limit);
  }

  // If no direct token match, return the highest-rated resources as recommendations
  return pool.sort((a, b) => b.upvotes - a.upvotes).slice(0, limit);
}

/**
 * @desc    Upload resource metadata link
 * @route   POST /api/resources
 * @access  Public (or Authenticated User)
 */
export async function uploadResource(req: Request, res: Response): Promise<void> {
  try {
    const {
      title,
      subjectCode,
      semester,
      branch,
      category,
      uploadedBy,
      courseType,
      year,
      contributorName,
      contributorEmail,
      contributorDepartment,
    } = req.body;

    // Resolve fileUrl from uploaded file (via multer) or direct link body
    let targetFileUrl = req.body.fileUrl ? String(req.body.fileUrl).trim() : '';
    if (req.file) {
      targetFileUrl = `/uploads/${req.file.filename}`;
    }

    // 1. Basic validation (subjectCode is now optional)
    if (!title || semester === undefined || !category || !targetFileUrl) {
      res.status(400).json({
        success: false,
        message: 'Missing required fields: title, semester, category, and file or fileUrl are mandatory.',
      });
      return;
    }

    // 2. Validate category enum
    if (!RESOURCE_CATEGORIES.includes(category)) {
      res.status(400).json({
        success: false,
        message: `Invalid category: '${category}'. Allowed values are: ${RESOURCE_CATEGORIES.join(', ')}`,
      });
      return;
    }

    const parsedSemester = Number(semester);
    if (isNaN(parsedSemester) || parsedSemester < 1 || parsedSemester > 8) {
      res.status(400).json({
        success: false,
        message: 'Semester must be a valid number between 1 and 8.',
      });
      return;
    }

    // Validate branch enum (e.g. CSE, DSAI, ECE, General)
    const normalizedBranch: AcademicBranch = (branch && ACADEMIC_BRANCHES.includes(branch.trim().toUpperCase() as AcademicBranch))
      ? (branch.trim().toUpperCase() as AcademicBranch)
      : 'CSE';

    const formattedSubjectCode = subjectCode ? String(subjectCode).trim().toUpperCase() : '';
    const parsedYear = year ? Number(year) : new Date().getFullYear();
    const validatedCourseType = courseType ? String(courseType).trim() : 'Core Course';

    // 3. Execution via Live MongoDB if connected
    if (isDBConnected()) {
      // Resolve authenticated user from Bearer JWT if present
      let jwtUser: { id?: string; email?: string; name?: string } | null = null;
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        try {
          const token = authHeader.slice(7).trim();
          jwtUser = jwt.verify(
            token,
            process.env.JWT_SECRET || 'academiapyq-jwt-secret-2026'
          ) as { id?: string; email?: string; name?: string };
        } catch {
          jwtUser = null;
        }
      }

      // Validate ObjectId for uploadedBy if provided (or from JWT)
      let validUploadedBy = uploadedBy || (jwtUser?.id && mongoose.Types.ObjectId.isValid(jwtUser.id) ? jwtUser.id : undefined);
      if (validUploadedBy && !mongoose.Types.ObjectId.isValid(validUploadedBy)) {
        res.status(400).json({
          success: false,
          message: 'Invalid uploadedBy ID format. Must be a 24-character hex ObjectId.',
        });
        return;
      }

      // If valid ObjectId provided, verify User exists in database
      let resolvedUserName = '';
      if (validUploadedBy) {
        const userExists = await User.findById(validUploadedBy).select('name');
        if (!userExists) {
          validUploadedBy = undefined;
        } else {
          resolvedUserName = userExists.name || '';
        }
      }

      // If no valid uploadedBy yet, try matching by contributorEmail or JWT email
      const lookupEmail = contributorEmail || jwtUser?.email;
      if (!validUploadedBy && lookupEmail) {
        const byEmail = await User.findOne({ email: String(lookupEmail).trim().toLowerCase() }).select('name');
        if (byEmail) {
          validUploadedBy = byEmail._id;
          resolvedUserName = byEmail.name || '';
        }
      }

      // If still no valid uploadedBy, fallback to first user in database only if no contributorName/jwtUser was given
      if (!validUploadedBy && !contributorName && !jwtUser?.name) {
        const firstUser = await User.findOne().select('name');
        if (firstUser) {
          validUploadedBy = firstUser._id;
          resolvedUserName = firstUser.name || '';
        }
      }

      const finalUploaderName =
        resolvedUserName ||
        (contributorName && String(contributorName).trim()) ||
        (jwtUser?.name && String(jwtUser.name).trim()) ||
        '';

      // Persist file binary in MongoDB (<= 12MB) so Render redeploys never lose uploaded PDFs
      let fileDataBuffer: Buffer | undefined;
      let fileMimeType: string | undefined;
      if (req.file && req.file.size <= 12 * 1024 * 1024) {
        try {
          fileDataBuffer = fs.readFileSync(req.file.path);
          fileMimeType = req.file.mimetype;
        } catch {
          // ignore read error; file remains on disk
        }
      }

      // Create Mongoose document
      const newResource = await Resource.create({
        title: title.trim(),
        subjectCode: formattedSubjectCode,
        semester: parsedSemester,
        branch: normalizedBranch,
        category,
        courseType: validatedCourseType,
        year: parsedYear,
        fileUrl: targetFileUrl,
        ...(fileDataBuffer ? { fileData: fileDataBuffer, fileMimeType } : {}),
        uploadedBy: validUploadedBy,
        uploaderName: finalUploaderName,
        upvotes: 0,
      });

      // Populate user info for immediate response
      const populated = await newResource.populate('uploadedBy', 'name email department role semester');

      // Award +50 points to uploader
      if (validUploadedBy) {
        await awardUploadPoints(String(validUploadedBy));
      }

      res.status(201).json({
        success: true,
        message: 'Resource metadata link successfully uploaded',
        storage: 'mongodb',
        data: populated,
      });
      return;
    }

    // 4. In-Memory Store Execution (Development/Preview without active MongoDB daemon)
    const resolvedUploaderId = typeof uploadedBy === 'string' && uploadedBy.trim()
      ? uploadedBy.trim()
      : 'usr-stud-1';

    const newDoc: FallbackResource = {
      _id: new mongoose.Types.ObjectId().toString(),
      title: title.trim(),
      subjectCode: formattedSubjectCode,
      semester: parsedSemester,
      branch: normalizedBranch,
      category,
      courseType: validatedCourseType,
      year: parsedYear,
      fileUrl: targetFileUrl,
      uploadedBy: {
        _id: resolvedUploaderId,
        name: contributorName?.trim() || (typeof uploadedBy === 'object' && uploadedBy?.name) || 'Student Contributor',
        email: contributorEmail?.trim() || (typeof uploadedBy === 'object' && uploadedBy?.email) || 'student@university.edu',
        role: 'student',
        department: contributorDepartment?.trim() || `${normalizedBranch} Engineering`,
        semester: parsedSemester,
      },
      upvotes: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    inMemoryResources.unshift(newDoc);
    await awardUploadPoints(resolvedUploaderId);

    res.status(201).json({
      success: true,
      message: 'Resource metadata link successfully uploaded',
      storage: 'in-memory-preview',
      data: newDoc,
    });
  } catch (error: any) {
    console.error('Error uploading resource:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upload resource metadata link',
      error: error.message,
    });
  }
}

/**
 * @desc    Fetch resources with query filters (branch, semester, subjectCode, category)
 * @route   GET /api/resources
 * @query   ?branch=CSE&semester=3&subjectCode=CS201&category=PYQ&sort=upvotes
 */
export async function getResources(req: Request, res: Response): Promise<void> {
  try {
    const { semester, subjectCode, category, branch, sort, search, q } = req.query;
    const searchString = (typeof search === 'string' && search.trim() !== '')
      ? search.trim()
      : (typeof q === 'string' && q.trim() !== '' ? q.trim() : '');

    // Construct filter object for MongoDB
    const filter: Record<string, any> = {};

    if (branch && typeof branch === 'string' && branch.trim() !== '' && branch.toLowerCase() !== 'all') {
      filter.branch = branch.trim().toUpperCase();
    }

    if (semester !== undefined && semester !== '') {
      const semNum = Number(semester);
      if (!isNaN(semNum)) {
        filter.semester = semNum;
      }
    }

    if (subjectCode && typeof subjectCode === 'string' && subjectCode.trim() !== '') {
      // Regex for flexible case-insensitive search or exact subjectCode matching
      filter.subjectCode = subjectCode.trim().toUpperCase();
    }

    if (category && typeof category === 'string' && category.trim() !== '') {
      filter.category = category.trim();
    }

    if (searchString) {
      const searchRegex = new RegExp(searchString, 'i');
      filter.$or = [
        { title: searchRegex },
        { subjectCode: searchRegex },
        { courseType: searchRegex },
      ];
    }

    // Determine sort order
    let sortOptions: any = { createdAt: -1 };
    if (sort === 'upvotes') {
      sortOptions = { upvotes: -1, createdAt: -1 };
    } else if (sort === 'oldest') {
      sortOptions = { createdAt: 1 };
    }

    // 1. Live MongoDB Query Execution
    if (isDBConnected()) {
      const resources = await Resource.find(filter)
        .populate('uploadedBy', 'name email department role semester')
        .sort(sortOptions)
        .lean();

      res.status(200).json({
        success: true,
        count: resources.length,
        filters: filter,
        storage: 'mongodb',
        data: resources,
      });
      return;
    }

    // 2. Fallback in-memory filter execution
    let filtered = [...inMemoryResources];

    if (filter.branch) {
      filtered = filtered.filter((r) => r.branch === filter.branch);
    }
    if (filter.semester !== undefined) {
      filtered = filtered.filter((r) => r.semester === filter.semester);
    }
    if (filter.subjectCode) {
      filtered = filtered.filter((r) => (r.subjectCode || '').toUpperCase() === filter.subjectCode);
    }
    if (filter.category) {
      filtered = filtered.filter((r) => r.category === filter.category);
    }
    if (searchString) {
      const s = searchString.toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.title.toLowerCase().includes(s) ||
          (r.subjectCode && r.subjectCode.toLowerCase().includes(s)) ||
          (r.courseType && r.courseType.toLowerCase().includes(s)) ||
          (r.branch && r.branch.toLowerCase().includes(s))
      );
    }

    if (sort === 'upvotes') {
      filtered.sort((a, b) => b.upvotes - a.upvotes);
    } else {
      filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    res.status(200).json({
      success: true,
      count: filtered.length,
      filters: filter,
      storage: 'in-memory-preview',
      data: filtered,
    });
  } catch (error: any) {
    console.error('Error fetching resources:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to retrieve academic resources',
      error: error.message,
    });
  }
}

/**
 * @desc    Upvote a resource by ID
 * @route   PATCH /api/resources/:id/upvote (or POST /api/resources/:id/upvote)
 * @param   id - Resource ObjectId
 */
export async function upvoteResource(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const voterKey = extractVoterKey(req);

    if (!id) {
      res.status(400).json({
        success: false,
        message: 'Resource ID parameter is required',
      });
      return;
    }

    // 1. Live MongoDB Atomic 1-Per-User Upvote
    if (isDBConnected()) {
      if (!mongoose.Types.ObjectId.isValid(id)) {
        res.status(400).json({
          success: false,
          message: 'Invalid Resource ID format',
        });
        return;
      }

      // Atomically increment upvotes by 1 only if voterKey is not already in upvotedBy
      const updatedResource = await Resource.findOneAndUpdate(
        { _id: id, upvotedBy: { $ne: voterKey } },
        { $inc: { upvotes: 1 }, $addToSet: { upvotedBy: voterKey } },
        { new: true, runValidators: true }
      ).populate('uploadedBy', 'name email department role');

      if (!updatedResource) {
        const existing = await Resource.findById(id).populate('uploadedBy', 'name email department role');
        if (!existing) {
          res.status(404).json({
            success: false,
            message: `Resource with ID ${id} not found`,
          });
          return;
        }
        res.status(409).json({
          success: false,
          alreadyUpvoted: true,
          message: 'You have already upvoted this resource',
          storage: 'mongodb',
          data: existing,
        });
        return;
      }

      // Award +2 points to the resource's uploader
      const uploaderRef = updatedResource.uploadedBy as any;
      const uploaderId = uploaderRef?._id ? String(uploaderRef._id) : (uploaderRef ? String(uploaderRef) : undefined);
      if (uploaderId) {
        await awardUpvotePoints(uploaderId);
      }

      res.status(200).json({
        success: true,
        message: 'Resource upvoted successfully',
        storage: 'mongodb',
        data: updatedResource,
      });
      return;
    }

    // 2. In-Memory Store Execution (1-Per-User)
    const item = inMemoryResources.find((r) => r._id === id);
    if (!item) {
      res.status(404).json({
        success: false,
        message: `Resource with ID ${id} not found`,
      });
      return;
    }

    if (!item.upvotedBy) {
      item.upvotedBy = [];
    }
    if (item.upvotedBy.includes(voterKey)) {
      res.status(409).json({
        success: false,
        alreadyUpvoted: true,
        message: 'You have already upvoted this resource',
        storage: 'in-memory-preview',
        data: item,
      });
      return;
    }

    item.upvotes += 1;
    item.upvotedBy.push(voterKey);
    item.updatedAt = new Date();
    await awardUpvotePoints(item.uploadedBy?._id);

    res.status(200).json({
      success: true,
      message: 'Resource upvoted successfully',
      storage: 'in-memory-preview',
      data: item,
    });
  } catch (error: any) {
    console.error('Error upvoting resource:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to upvote resource',
      error: error.message,
    });
  }
}

/**
 * Internal helper to stream or redirect academic resource file
 */
async function streamOrRedirectResource(
  req: Request,
  res: Response,
  action: 'download' | 'view'
): Promise<void> {
  try {
    const { id } = req.params;
    if (!id) {
      res.status(400).json({ success: false, message: 'Resource ID parameter is required' });
      return;
    }

    let resource: any = null;

    if (isDBConnected() && mongoose.Types.ObjectId.isValid(id)) {
      resource = await Resource.findById(id)
        .select('+fileData +fileMimeType')
        .populate('uploadedBy', 'name email department role semester')
        .lean();
    }

    if (!resource) {
      resource = inMemoryResources.find((r) => r._id === id);
    }

    if (!resource) {
      res.status(404).json({ success: false, message: `Resource with ID '${id}' not found` });
      return;
    }

    const rawUrl: string = resource.fileUrl || '';
    const uploadsDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // 1. If it's a local uploads path (/uploads/... or relative uploads/... or mock internal domain)
    if (
      rawUrl.startsWith('/uploads/') ||
      rawUrl.startsWith('uploads/') ||
      rawUrl.includes('academic-vault.internal/uploads/')
    ) {
      const filename = path.basename(rawUrl);
      const localFilePath = path.join(uploadsDir, filename);
      const ext = path.extname(filename).toLowerCase();

      // Verify a .pdf file on disk is actually a valid PDF (not previously overwritten with HTML fallback)
      const isValidDiskFile = (() => {
        if (!fs.existsSync(localFilePath)) return false;
        if (ext !== '.pdf') return true;
        try {
          const fd = fs.openSync(localFilePath, 'r');
          const header = Buffer.alloc(4);
          fs.readSync(fd, header, 0, 4, 0);
          fs.closeSync(fd);
          return header.toString('ascii') === '%PDF';
        } catch {
          return false;
        }
      })();

      if (isValidDiskFile) {
        if (action === 'download') {
          const cleanTitle = (resource.title || 'academic_document').replace(/[^a-zA-Z0-9.-]/g, '_');
          const finalDownloadName = cleanTitle.toLowerCase().endsWith(ext)
            ? cleanTitle
            : `${cleanTitle}${ext}`;
          res.download(localFilePath, finalDownloadName);
        } else {
          if (ext === '.pdf') {
            res.setHeader('Content-Type', 'application/pdf');
            res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(filename)}"`);
          } else if (ext === '.html' || ext === '.htm') {
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
          } else if (ext === '.txt') {
            res.setHeader('Content-Type', 'text/plain; charset=utf-8');
          }
          res.sendFile(localFilePath);
        }
        return;
      }

      // Restore binary from MongoDB if saved on upload (survives Render ephemeral disk wipes)
      if (resource.fileData) {
        const rawBuf = Buffer.isBuffer(resource.fileData)
          ? resource.fileData
          : Buffer.from(resource.fileData.buffer || resource.fileData);
        try {
          fs.writeFileSync(localFilePath, rawBuf);
        } catch {
          // ignore disk cache error
        }
        const mime =
          resource.fileMimeType ||
          (ext === '.pdf' ? 'application/pdf' : 'application/octet-stream');
        const cleanTitle = (resource.title || 'academic_document').replace(/[^a-zA-Z0-9.-]/g, '_');
        const finalName = cleanTitle.toLowerCase().endsWith(ext) ? cleanTitle : `${cleanTitle}${ext}`;
        res.setHeader('Content-Type', mime);
        res.setHeader(
          'Content-Disposition',
          `${action === 'download' ? 'attachment' : 'inline'}; filename="${encodeURIComponent(finalName)}"`
        );
        res.send(rawBuf);
        return;
      }

      // Older upload whose file was wiped from ephemeral disk: serve HTML summary with text/html (never as application/pdf!)
      const uploaderName =
        typeof resource.uploadedBy === 'object' && resource.uploadedBy !== null
          ? (resource.uploadedBy as any).name
          : 'Verified Academic Contributor';

      const generatedHtml = generateAcademicDocumentHtml({
        title: resource.title,
        category: resource.category,
        semester: resource.semester,
        year: resource.year,
        courseType: resource.courseType,
        uploadedByName: uploaderName,
      });

      const safeTitle = (resource.title || 'academic_document').replace(/[^a-zA-Z0-9.-]/g, '_');
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      if (action === 'download') {
        res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(safeTitle)}.html"`);
      } else {
        res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(safeTitle)}.html"`);
      }
      res.send(generatedHtml);
      return;
    }

    // 2. If it's an external URL (Google Drive, Dropbox, arXiv, etc.)
    if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
      res.redirect(rawUrl);
      return;
    }

    // 3. Fallback: check if local file by basename exists
    const candidatePath = path.join(uploadsDir, path.basename(rawUrl));
    if (fs.existsSync(candidatePath)) {
      if (action === 'download') {
        res.download(candidatePath);
      } else {
        res.sendFile(candidatePath);
      }
      return;
    }

    // 4. Default fallback: generate and send document directly
    const uploaderName =
      typeof resource.uploadedBy === 'object' && resource.uploadedBy !== null
        ? (resource.uploadedBy as any).name
        : 'Verified Academic Contributor';

    const fallbackHtml = generateAcademicDocumentHtml({
      title: resource.title,
      category: resource.category,
      semester: resource.semester,
      year: resource.year,
      courseType: resource.courseType,
      uploadedByName: uploaderName,
    });
    res.type('html').send(fallbackHtml);
  } catch (err: any) {
    console.error(`Error in resource ${action}:`, err);
    res.status(500).json({
      success: false,
      message: `Failed to ${action} resource file`,
      error: err.message,
    });
  }
}

/**
 * @desc    Download resource file
 * @route   GET /api/resources/:id/download
 */
export async function downloadResource(req: Request, res: Response): Promise<void> {
  return streamOrRedirectResource(req, res, 'download');
}

/**
 * @desc    View resource file inline
 * @route   GET /api/resources/:id/view
 */
export async function viewResource(req: Request, res: Response): Promise<void> {
  return streamOrRedirectResource(req, res, 'view');
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic?: string;
}

export interface CachedQuiz {
  resourceId: string;
  title: string;
  subjectCode?: string;
  questions: QuizQuestion[];
  source: 'pdf-gemini' | 'metadata-gemini' | 'offline-fallback';
  generatedAt: string;
}

const quizCache = new Map<string, CachedQuiz>();

function buildFallbackQuiz(resource: any, focusTopic?: string): QuizQuestion[] {
  const title = resource.title || 'Academic Topic';
  const subject = resource.subjectCode || resource.branch || 'Core Engineering';
  const category = resource.category || 'PYQ';
  const topicLabel = focusTopic || title.split(' ').slice(0, 3).join(' ');

  return [
    {
      topic: focusTopic || 'Core Fundamentals',
      question: `Which core aspect is most emphasized in "${title}" (${subject})?`,
      options: [
        'Fundamental principles, edge-case analysis, and exam-level problem solving',
        'Unrelated administrative university policies',
        'Hardware assembly without theoretical context',
        'Memorizing deprecated syntax without understanding complexity',
      ],
      correctIndex: 0,
      explanation: `University ${category} assessments for ${subject} focus on conceptual clarity, edge cases, and structured problem solving.`,
    },
    {
      question: `When answering a 10-mark university exam question from ${subject}, what typically earns up to 40% of the marks?`,
      options: [
        'Writing only the final numeric value',
        'A clear state/architecture diagram, step-by-step derivation, and boundary conditions',
        'Repeating the question statement verbatim',
        'Skipping time/space complexity analysis',
      ],
      correctIndex: 1,
      explanation: 'Examiners award substantial partial and structural credit for clear diagrams, derivations, and explicit boundary conditions.',
    },
    {
      question: `In Semester ${resource.semester || 4} ${resource.branch || 'CSE'} evaluations, how should you verify a solution under time pressure?`,
      options: [
        'Skip base cases and assume all inputs are valid',
        'Test with a small boundary input (dry run) and check invariants',
        'Avoid writing intermediate steps',
        'Use random guesses for recurrence/formula constants',
      ],
      correctIndex: 1,
      explanation: 'A quick dry run on a small or edge-case input catches off-by-one errors and verifies correctness before moving on.',
    },
    {
      question: `Why are Previous Year Questions (PYQs) for ${subject} especially effective for exam prep?`,
      options: [
        'They reveal recurring syllabus weightage, question phrasing, and expected depth',
        'They replace the need to understand core definitions',
        'They are never related to the current semester syllabus',
        'They only test multiple-choice trivia',
      ],
      correctIndex: 0,
      explanation: 'Analyzing PYQs highlights high-yield topics, recurring numerical patterns, and the exact depth examiners expect.',
    },
    {
      question: `What is the best final check before submitting an answer on "${title.slice(0, 60)}"?`,
      options: [
        'Leave units, assumptions, and complexity unstated',
        'Confirm all sub-parts are answered, units/notations are consistent, and key steps are highlighted',
        'Erase your rough dry-run tables even if they support your answer',
        'Use ambiguous variable names without defining them',
      ],
      correctIndex: 1,
      explanation: 'Clear notation, stated assumptions, and complete sub-parts ensure examiners can award full marks without ambiguity.',
    },
  ];
}

/**
 * @desc    Generate (or return cached) 5-question AI MCQ quiz from resource PDF or metadata
 * @route   POST /api/resources/:id/quiz
 */
export async function generateResourceQuiz(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const focusTopic =
      typeof req.body?.focusTopic === 'string' && req.body.focusTopic.trim()
        ? req.body.focusTopic.trim()
        : undefined;

    if (!id) {
      res.status(400).json({ success: false, message: 'Resource ID is required' });
      return;
    }

    const cacheKey = focusTopic ? `${id}::${focusTopic.toLowerCase()}` : id;

    // 1. Return cached quiz immediately if available
    const cached = quizCache.get(cacheKey);
    if (cached) {
      res.status(200).json({
        success: true,
        cached: true,
        data: cached,
      });
      return;
    }

    // 2. Locate resource in MongoDB or in-memory store
    let resource: any = null;
    if (isDBConnected() && mongoose.Types.ObjectId.isValid(id)) {
      resource = await Resource.findById(id).lean();
    }
    if (!resource) {
      resource = inMemoryResources.find((r) => r._id === id);
    }

    if (!resource) {
      res.status(404).json({ success: false, message: `Resource with ID '${id}' not found` });
      return;
    }

    // 3. Extract text from local PDF (or HTML) in /uploads, capped to ~12,000 chars
    let extractedText = '';
    let usedPdf = false;
    const rawUrl: string = resource.fileUrl || '';

    if (rawUrl.startsWith('/uploads/') || rawUrl.startsWith('uploads/')) {
      const uploadsDir = path.join(process.cwd(), 'uploads');
      const localFilePath = path.join(uploadsDir, path.basename(rawUrl));

      if (fs.existsSync(localFilePath)) {
        const ext = path.extname(localFilePath).toLowerCase();
        if (ext === '.pdf') {
          try {
            const buffer = fs.readFileSync(localFilePath);
            const parser = new PDFParse({ data: buffer });
            try {
              const parsed = await parser.getText();
              extractedText = (parsed.text || '').replace(/\s+/g, ' ').trim().slice(0, 12000);
              if (extractedText.length > 50) {
                usedPdf = true;
              }
            } finally {
              await parser.destroy().catch(() => {});
            }
          } catch (pdfErr) {
            console.warn('[Quiz] pdf-parse failed, falling back to metadata:', pdfErr);
          }
        } else if (ext === '.html' || ext === '.htm' || ext === '.txt') {
          try {
            const rawHtml = fs.readFileSync(localFilePath, 'utf-8');
            extractedText = rawHtml
              .replace(/<style[\s\S]*?<\/style>/gi, ' ')
              .replace(/<script[\s\S]*?<\/script>/gi, ' ')
              .replace(/<[^>]+>/g, ' ')
              .replace(/\s+/g, ' ')
              .trim()
              .slice(0, 12000);
          } catch {
            // ignore read error, fallback to metadata
          }
        }
      }
    }

    // 4. Call Gemini 2.5 Flash with structured JSON output
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const focusDirective = focusTopic
          ? `\nIMPORTANT FOCUS: Every single question MUST specifically drill and test the weak topic "${focusTopic}".\n`
          : '';
        const prompt = extractedText
          ? `Generate exactly 5 challenging, university exam-style multiple-choice questions (MCQs) based on the following academic resource.${focusDirective}

Resource Title: ${resource.title}
Subject Code: ${resource.subjectCode || 'N/A'}
Branch: ${resource.branch || 'CSE'}
Semester: ${resource.semester}
Category: ${resource.category}

Extracted Document Content:
${extractedText}

Requirements:
- Each question must have exactly 4 distinct options.
- correctIndex must be an integer 0, 1, 2, or 3 corresponding to the right option.
- explanation must concisely explain why the answer is correct for exam revision.
- topic must be a short 2-4 word sub-topic label for that question.`
          : `Generate exactly 5 challenging, university exam-style multiple-choice questions (MCQs) for the following academic topic:${focusDirective}

Resource Title: ${resource.title}
Subject Code: ${resource.subjectCode || 'N/A'}
Branch: ${resource.branch || 'CSE'}
Semester: ${resource.semester}
Category: ${resource.category}
Course Type: ${resource.courseType || 'Core Theory'}

Requirements:
- Test core concepts, formulas, algorithms, or derivations implied by the title and subject.
- Each question must have exactly 4 distinct options.
- correctIndex must be an integer 0, 1, 2, or 3 corresponding to the right option.
- explanation must concisely explain why the answer is correct for exam revision.
- topic must be a short 2-4 word sub-topic label for that question.`;

        const { response } = await generateWithGeminiFallback(ai, {
          contents: prompt,
          config: {
            temperature: 0.4,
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
                      options: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      correctIndex: { type: Type.INTEGER },
                      explanation: { type: Type.STRING },
                      topic: { type: Type.STRING },
                    },
                    required: ['question', 'options', 'correctIndex', 'explanation', 'topic'],
                  },
                },
              },
              required: ['questions'],
            },
          },
        });

        const parsedJson = JSON.parse(response.text || '{}');
        const rawQuestions: any[] = Array.isArray(parsedJson.questions) ? parsedJson.questions : [];
        const validQuestions: QuizQuestion[] = rawQuestions
          .filter(
            (q) =>
              typeof q?.question === 'string' &&
              Array.isArray(q?.options) &&
              q.options.length === 4 &&
              typeof q?.correctIndex === 'number' &&
              q.correctIndex >= 0 &&
              q.correctIndex <= 3 &&
              typeof q?.explanation === 'string'
          )
          .slice(0, 5);

        if (validQuestions.length >= 3) {
          const result: CachedQuiz = {
            resourceId: id,
            title: resource.title,
            subjectCode: resource.subjectCode,
            questions: validQuestions,
            source: usedPdf ? 'pdf-gemini' : 'metadata-gemini',
            generatedAt: new Date().toISOString(),
          };
          quizCache.set(cacheKey, result);
          res.status(200).json({
            success: true,
            cached: false,
            data: result,
          });
          return;
        }
      } catch (aiErr: any) {
        console.warn('[Quiz] Gemini generation failed, using fallback:', aiErr?.message || aiErr);
      }
    }

    // 5. Offline / Quota Fallback
    const fallbackResult: CachedQuiz = {
      resourceId: id,
      title: resource.title,
      subjectCode: resource.subjectCode,
      questions: buildFallbackQuiz(resource, focusTopic),
      source: 'offline-fallback',
      generatedAt: new Date().toISOString(),
    };
    quizCache.set(cacheKey, fallbackResult);

    res.status(200).json({
      success: true,
      cached: false,
      data: fallbackResult,
    });
  } catch (error: any) {
    console.error('Error generating resource quiz:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate AI quiz',
      error: error.message,
    });
  }
}

