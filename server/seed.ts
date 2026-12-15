import 'dotenv/config';
import mongoose from 'mongoose';
import { User } from './models/User.js';
import { Resource } from './models/Resource.js';
import PlannerProgress from './models/PlannerProgress.js';
import DoubtThread from './models/DoubtThread.js';
import { Friendship, CustomGroup } from './models/SocialGraph.js';
import { MentorProfile, MentorshipSession } from './models/Mentorship.js';

const SEED_USERS = [
  { name: 'Aarav Sharma', email: 'aarav.sharma@iiitnr.edu.in', branch: 'CSE', department: 'Computer Science & Engineering', semester: 5, points: 420, uploadsCount: 7, quizzesCompleted: 11, badges: ['Top Contributor', 'PYQ Pioneer', 'Quiz Master', 'Streak Legend'], streakDays: 14 },
  { name: 'Ananya Verma', email: 'ananya.verma@iiitnr.edu.in', branch: 'DSAI', department: 'Data Science & Artificial Intelligence', semester: 5, points: 385, uploadsCount: 6, quizzesCompleted: 9, badges: ['PYQ Pioneer', 'Quiz Master', 'Verified Senior'], streakDays: 11 },
  { name: 'Rohan Kulkarni', email: 'rohan.kulkarni@iiitnr.edu.in', branch: 'ECE', department: 'Electronics & Communication Engineering', semester: 6, points: 340, uploadsCount: 5, quizzesCompleted: 8, badges: ['PYQ Pioneer', 'Verified Senior'], streakDays: 9 },
  { name: 'Ishita Patel', email: 'ishita.patel@iiitnr.edu.in', branch: 'CSE', department: 'Computer Science & Engineering', semester: 3, points: 310, uploadsCount: 5, quizzesCompleted: 7, badges: ['PYQ Pioneer', 'Quiz Master'], streakDays: 8 },
  { name: 'Vikramaditya Nair', email: 'vikram.nair@iiitnr.edu.in', branch: 'DSAI', department: 'Data Science & Artificial Intelligence', semester: 4, points: 285, uploadsCount: 4, quizzesCompleted: 7, badges: ['PYQ Pioneer', 'Quiz Master'], streakDays: 7 },
  { name: 'Priya Deshmukh', email: 'priya.deshmukh@iiitnr.edu.in', branch: 'ECE', department: 'Electronics & Communication Engineering', semester: 4, points: 260, uploadsCount: 4, quizzesCompleted: 6, badges: ['PYQ Pioneer'], streakDays: 6 },
  { name: 'Siddharth Joshi', email: 'siddharth.joshi@iiitnr.edu.in', branch: 'CSE', department: 'Computer Science & Engineering', semester: 7, points: 245, uploadsCount: 4, quizzesCompleted: 5, badges: ['Verified Senior', 'Mentor'], streakDays: 6 },
  { name: 'Meera Krishnan', email: 'meera.krishnan@iiitnr.edu.in', branch: 'DSAI', department: 'Data Science & Artificial Intelligence', semester: 6, points: 220, uploadsCount: 3, quizzesCompleted: 5, badges: ['PYQ Pioneer'], streakDays: 5 },
  { name: 'Kabir Malhotra', email: 'kabir.malhotra@iiitnr.edu.in', branch: 'ECE', department: 'Electronics & Communication Engineering', semester: 5, points: 195, uploadsCount: 3, quizzesCompleted: 4, badges: ['PYQ Pioneer'], streakDays: 4 },
  { name: 'Neha Agrawal', email: 'neha.agrawal@iiitnr.edu.in', branch: 'CSE', department: 'Computer Science & Engineering', semester: 3, points: 175, uploadsCount: 2, quizzesCompleted: 5, badges: ['Quiz Master'], streakDays: 4 },
  { name: 'Aditya Tiwari', email: 'aditya.tiwari@iiitnr.edu.in', branch: 'DSAI', department: 'Data Science & Artificial Intelligence', semester: 3, points: 155, uploadsCount: 2, quizzesCompleted: 4, badges: ['PYQ Pioneer'], streakDays: 3 },
  { name: 'Tanvi Saxena', email: 'tanvi.saxena@iiitnr.edu.in', branch: 'ECE', department: 'Electronics & Communication Engineering', semester: 2, points: 140, uploadsCount: 2, quizzesCompleted: 3, badges: ['PYQ Pioneer'], streakDays: 3 },
  { name: 'Karanveer Singh', email: 'karanveer.singh@iiitnr.edu.in', branch: 'CSE', department: 'Computer Science & Engineering', semester: 1, points: 120, uploadsCount: 1, quizzesCompleted: 4, badges: ['Rising Star'], streakDays: 2 },
  { name: 'Sudeeshna Rao', email: 'sudeeshna.rao@iiitnr.edu.in', branch: 'DSAI', department: 'Data Science & Artificial Intelligence', semester: 2, points: 105, uploadsCount: 1, quizzesCompleted: 3, badges: ['Rising Star'], streakDays: 2 },
  { name: 'Devansh Mishra', email: 'devansh.mishra@iiitnr.edu.in', branch: 'ECE', department: 'Electronics & Communication Engineering', semester: 1, points: 90, uploadsCount: 1, quizzesCompleted: 2, badges: ['Rising Star'], streakDays: 1 },
];

const SEED_RESOURCES = [
  {
    title: 'MA101 • Linear Algebra & Calculus (End-Sem PYQ)',
    subjectCode: 'MA101',
    semester: 1,
    branch: 'CSE',
    category: 'PYQ',
    courseType: 'Core Engineering Mathematics',
    year: 2024,
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    upvotes: 48,
    accessTier: 'free',
    milestoneRequirement: '',
  },
  {
    title: 'CS102 • ICP (Introduction to Computer Programming) Mid & End-Sem',
    subjectCode: 'CS102',
    semester: 1,
    branch: 'CSE',
    category: 'PYQ',
    courseType: 'Core Programming',
    year: 2024,
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    upvotes: 54,
    accessTier: 'free',
    milestoneRequirement: '',
  },
  {
    title: 'EC101 • Digital Logic Design (Complete Solved Reference E-Book)',
    subjectCode: 'EC101',
    semester: 2,
    branch: 'ECE',
    category: 'PYQ',
    courseType: 'Core Electronics',
    year: 2024,
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    upvotes: 42,
    accessTier: 'pro',
    milestoneRequirement: '',
  },
  {
    title: 'CS201 • Data Structures & Algorithms (End-Sem PYQ + Solutions)',
    subjectCode: 'CS201',
    semester: 3,
    branch: 'CSE',
    category: 'PYQ',
    courseType: 'Core Computer Science',
    year: 2025,
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    upvotes: 67,
    accessTier: 'free',
    milestoneRequirement: '',
  },
  {
    title: 'DS201 • Probability, Statistics & Random Processes PYQ',
    subjectCode: 'DS201',
    semester: 3,
    branch: 'DSAI',
    category: 'PYQ',
    courseType: 'Data Science Core',
    year: 2025,
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    upvotes: 39,
    accessTier: 'free',
    milestoneRequirement: '',
  },
  {
    title: 'DS302 • Machine Learning Solved PYQ Solution Book & Formula Guide',
    subjectCode: 'DS302',
    semester: 5,
    branch: 'DSAI',
    category: 'Lecture Notes',
    courseType: 'AI Specialization',
    year: 2025,
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    upvotes: 51,
    accessTier: 'pro',
    milestoneRequirement: '',
  },
  {
    title: 'EC204 • Signals, Systems & VLSI Topper Viva Bank',
    subjectCode: 'EC204',
    semester: 4,
    branch: 'ECE',
    category: 'Lab Manual',
    courseType: 'Core Electronics',
    year: 2024,
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    upvotes: 31,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
  },
  {
    title: 'CS301 • Operating Systems Topper Cheat-Sheet & Viva Bank',
    subjectCode: 'CS301',
    semester: 5,
    branch: 'CSE',
    category: 'Lecture Notes',
    courseType: 'Systems Core',
    year: 2025,
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
    upvotes: 36,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
  },
  // 10 Game-Locked Dummy Vault Resources
  {
    title: 'CS401 • Compiler Design & Parsing Topper Vault (LL/LR Tables)',
    subjectCode: 'CS401',
    semester: 6,
    branch: 'CSE',
    category: 'PYQ',
    courseType: 'Systems Core',
    year: 2025,
    fileUrl: '/uploads/CS401-Compiler-Design-Challenge-Pack.html',
    upvotes: 29,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
  },
  {
    title: 'CS304 • DBMS Query Optimization & B+ Trees Solved PYQ',
    subjectCode: 'CS304',
    semester: 5,
    branch: 'CSE',
    category: 'PYQ',
    courseType: 'Core Computer Science',
    year: 2025,
    fileUrl: '/uploads/CS304-DBMS-Normalization-Solved-Vault.html',
    upvotes: 44,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
  },
  {
    title: 'CS402 • Distributed Systems, Raft & Paxos Cheat-Sheet',
    subjectCode: 'CS402',
    semester: 7,
    branch: 'CSE',
    category: 'Lecture Notes',
    courseType: 'Systems Core',
    year: 2025,
    fileUrl: '/uploads/CS402-Distributed-Systems-Notes-Vault.html',
    upvotes: 33,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
  },
  {
    title: 'DS305 • Natural Language Processing & Attention Solved PYQ',
    subjectCode: 'DS305',
    semester: 6,
    branch: 'DSAI',
    category: 'PYQ',
    courseType: 'AI Specialization',
    year: 2025,
    fileUrl: '/uploads/DS305-NLP-Transformers-Solved-Vault.html',
    upvotes: 38,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
  },
  {
    title: 'DS401 • Reinforcement Learning & MDP Lab Manual',
    subjectCode: 'DS401',
    semester: 7,
    branch: 'DSAI',
    category: 'Lab Manual',
    courseType: 'Practical / Lab',
    year: 2024,
    fileUrl: '/uploads/DS401-Reinforcement-Learning-Lab-Vault.html',
    upvotes: 24,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
  },
  {
    title: 'DS204 • Data Mining, Clustering & Apriori Exam Bank',
    subjectCode: 'DS204',
    semester: 4,
    branch: 'DSAI',
    category: 'Lecture Notes',
    courseType: 'Data Science Core',
    year: 2025,
    fileUrl: '/uploads/DS204-Data-Mining-Warehousing-Vault.html',
    upvotes: 27,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
  },
  {
    title: 'EC302 • CMOS VLSI Design & Timing Analysis Solved PYQ',
    subjectCode: 'EC302',
    semester: 6,
    branch: 'ECE',
    category: 'PYQ',
    courseType: 'Core Electronics',
    year: 2025,
    fileUrl: '/uploads/EC302-VLSI-CMOS-Design-Vault.html',
    upvotes: 31,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
  },
  {
    title: 'EC305 • Electromagnetic Waves & Antenna Array Formula Pack',
    subjectCode: 'EC305',
    semester: 5,
    branch: 'ECE',
    category: 'Lecture Notes',
    courseType: 'RF & Microwave',
    year: 2024,
    fileUrl: '/uploads/EC305-Antenna-Wave-Propagation-Vault.html',
    upvotes: 22,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
  },
  {
    title: 'EC206 • Control Systems Root Locus & Nyquist Lab Guide',
    subjectCode: 'EC206',
    semester: 4,
    branch: 'ECE',
    category: 'Lab Manual',
    courseType: 'Practical / Lab',
    year: 2025,
    fileUrl: '/uploads/EC206-Control-Systems-Bode-Nyquist-Vault.html',
    upvotes: 19,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
  },
  {
    title: 'MA202 • Discrete Mathematics & Graph Theory Bonus PYQ Set',
    subjectCode: 'MA202',
    semester: 3,
    branch: 'General',
    category: 'PYQ',
    courseType: 'Core Engineering Mathematics',
    year: 2025,
    fileUrl: '/uploads/MA202-Discrete-Math-Graph-Theory-Vault.html',
    upvotes: 41,
    accessTier: 'milestone',
    milestoneRequirement: 'Win 1 Brain Game',
  },
];

async function runSeed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.log('[Seed] MONGODB_URI is not set in .env — skipping remote seed cleanly.');
    process.exit(0);
  }

  await mongoose.connect(uri);
  console.log('[Seed] Connected to MongoDB.');

  // 1. Upsert Top 15 Leaderboard Users
  const seededUsers = [];
  for (const u of SEED_USERS) {
    const doc = await User.findOneAndUpdate(
      { email: u.email.toLowerCase() },
      {
        $setOnInsert: {
          role: 'student',
          completedQuizResourceIds: [],
        },
        $set: {
          name: u.name,
          branch: u.branch,
          department: u.department,
          semester: u.semester,
          points: u.points,
          uploadsCount: u.uploadsCount,
          quizzesCompleted: u.quizzesCompleted,
          badges: u.badges,
          streakDays: u.streakDays,
          lastActiveDate: new Date().toISOString().slice(0, 10),
        },
      },
      { upsert: true, new: true }
    );
    seededUsers.push(doc);
  }
  console.log(`[Seed] Upserted ${seededUsers.length} IIIT-NR leaderboard users.`);

  // 2. Upsert Realistic CSE, DSAI & ECE PYQs
  const seededResources = [];
  for (let i = 0; i < SEED_RESOURCES.length; i++) {
    const r = SEED_RESOURCES[i];
    const uploader = seededUsers[i % seededUsers.length];
    const doc = await Resource.findOneAndUpdate(
      { title: r.title, subjectCode: r.subjectCode, branch: r.branch as any },
      {
        $set: {
          ...r,
          branch: r.branch as any,
          category: r.category as any,
          uploadedBy: uploader._id,
        },
      },
      { upsert: true, new: true }
    );
    seededResources.push(doc);
  }
  console.log(`[Seed] Upserted ${seededResources.length} academic PYQs & notes.`);

  // 3. Upsert Complete Unit 1–5 Syllabus Checklists for CSE, DSAI, ECE
  const futureDate = new Date(Date.now() + 18 * 86400000).toISOString().slice(0, 10);
  const plannerConfigs = [
    { userKey: 'voter:local', branch: 'CSE', semester: 3, examType: 'End-Sem', completedUnits: ['unit-1', 'unit-2', 'unit-3'] },
    { userKey: 'voter:local', branch: 'DSAI', semester: 3, examType: 'End-Sem', completedUnits: ['unit-1', 'unit-2'] },
    { userKey: 'voter:local', branch: 'ECE', semester: 2, examType: 'Mid-Sem', completedUnits: ['unit-1', 'unit-2', 'unit-3', 'unit-4'] },
  ];

  for (const p of plannerConfigs) {
    await PlannerProgress.findOneAndUpdate(
      { userKey: p.userKey, branch: p.branch, semester: p.semester },
      {
        $set: {
          examType: p.examType,
          examDate: futureDate,
          completedUnits: p.completedUnits,
        },
      },
      { upsert: true, new: true }
    );
  }
  console.log(`[Seed] Upserted ${plannerConfigs.length} Unit 1–5 syllabus checklists.`);

  // 4. Upsert Sample Peer Mentorship Q&A Threads with Verified Senior Solutions
  const cs201 = seededResources.find((r) => r.subjectCode === 'CS201') || seededResources[0];
  const ec101 = seededResources.find((r) => r.subjectCode === 'EC101') || seededResources[0];
  const ma101 = seededResources.find((r) => r.subjectCode === 'MA101') || seededResources[0];
  const cs102 = seededResources.find((r) => r.subjectCode === 'CS102') || seededResources[0];

  const sampleThreads = [
    {
      resourceId: cs201._id.toString(),
      resourceTitle: cs201.title,
      courseCode: 'CS201',
      authorName: 'Ishita Patel',
      authorEmail: 'ishita.patel@iiitnr.edu.in',
      authorBranch: 'CSE',
      authorRole: 'student',
      question: 'How to solve Q3(b) using Dijkstra when a graph has zero-weight edges?',
      codeSnippet: 'if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; pq.push({dist[v], v}); }',
      upvotes: 14,
      status: 'resolved',
      answers: [
        {
          authorName: 'Aarav Sharma',
          authorEmail: 'aarav.sharma@iiitnr.edu.in',
          authorRole: 'senior',
          isVerifiedSenior: true,
          isAcceptedSolution: true,
          body: 'Zero-weight edges are completely safe for Dijkstra because edge weights remain non-negative (>= 0). Maintain a min-heap keyed by distance and skip stale heap entries where poppedDist > dist[u]. Complexity stays O((V + E) log V).',
          upvotes: 11,
        },
      ],
    },
    {
      resourceId: cs201._id.toString(),
      resourceTitle: cs201.title,
      courseCode: 'CS201',
      authorName: 'Karanveer Singh',
      authorEmail: 'karanveer.singh@iiitnr.edu.in',
      authorBranch: 'CSE',
      authorRole: 'student',
      question: 'In CS201 0/1 Knapsack DP, how do we reconstruct the chosen items from the DP table?',
      upvotes: 10,
      status: 'resolved',
      answers: [
        {
          authorName: 'Siddharth Joshi',
          authorEmail: 'siddharth.joshi@iiitnr.edu.in',
          authorRole: 'senior',
          isVerifiedSenior: true,
          isAcceptedSolution: true,
          body: 'Start from dp[n][W] and walk backwards: if dp[i][w] !== dp[i-1][w], item i was picked, so add i to your answer and subtract weight[i-1] from w.',
          upvotes: 9,
        },
      ],
    },
    {
      resourceId: ec101._id.toString(),
      resourceTitle: ec101.title,
      courseCode: 'EC101',
      authorName: 'Tanvi Saxena',
      authorEmail: 'tanvi.saxena@iiitnr.edu.in',
      authorBranch: 'ECE',
      authorRole: 'student',
      question: 'In EC101 Q4(a), how do we minimize a 4-variable K-Map with don’t-care conditions?',
      upvotes: 9,
      status: 'resolved',
      answers: [
        {
          authorName: 'Rohan Kulkarni',
          authorEmail: 'rohan.kulkarni@iiitnr.edu.in',
          authorRole: 'senior',
          isVerifiedSenior: true,
          isAcceptedSolution: true,
          body: 'Treat X (don’t-care) cells as 1 only when they let you form a larger power-of-2 group (octet or quad) covering at least one mandatory 1-minterm. Never create a group consisting solely of X cells.',
          upvotes: 8,
        },
      ],
    },
    {
      resourceId: ec101._id.toString(),
      resourceTitle: ec101.title,
      courseCode: 'EC101',
      authorName: 'Devansh Mishra',
      authorEmail: 'devansh.mishra@iiitnr.edu.in',
      authorBranch: 'ECE',
      authorRole: 'student',
      question: 'How to convert a JK Flip-Flop excitation table into a Mod-6 synchronous counter?',
      upvotes: 7,
      status: 'resolved',
      answers: [
        {
          authorName: 'Priya Deshmukh',
          authorEmail: 'priya.deshmukh@iiitnr.edu.in',
          authorRole: 'senior',
          isVerifiedSenior: true,
          isAcceptedSolution: true,
          body: 'Write the present-to-next state table for 000 -> 101 (with 110, 111 as don’t-cares), fill J2/K2, J1/K1, J0/K0 using the JK excitation table, and simplify each input with a 3-variable K-Map.',
          upvotes: 6,
        },
      ],
    },
    {
      resourceId: ma101._id.toString(),
      resourceTitle: ma101.title,
      courseCode: 'MA101',
      authorName: 'Karanveer Singh',
      authorEmail: 'karanveer.singh@iiitnr.edu.in',
      authorBranch: 'CSE',
      authorRole: 'student',
      question: 'What is the fastest way to verify diagonalizability for a 3x3 matrix in MA101 Q2?',
      upvotes: 12,
      status: 'resolved',
      answers: [
        {
          authorName: 'Siddharth Joshi',
          authorEmail: 'siddharth.joshi@iiitnr.edu.in',
          authorRole: 'senior',
          isVerifiedSenior: true,
          isAcceptedSolution: true,
          body: 'First compute eigenvalues from det(A - λI) = 0. If all 3 eigenvalues are distinct, it is guaranteed diagonalizable. If an eigenvalue repeats with algebraic multiplicity k, check whether geometric multiplicity (n - rank(A - λI)) equals k.',
          upvotes: 10,
        },
      ],
    },
    {
      resourceId: ma101._id.toString(),
      resourceTitle: ma101.title,
      courseCode: 'MA101',
      authorName: 'Sudeeshna Rao',
      authorEmail: 'sudeeshna.rao@iiitnr.edu.in',
      authorBranch: 'DSAI',
      authorRole: 'student',
      question: 'When should we apply Cayley-Hamilton theorem to find A^-1 in MA101?',
      upvotes: 8,
      status: 'resolved',
      answers: [
        {
          authorName: 'Ananya Verma',
          authorEmail: 'ananya.verma@iiitnr.edu.in',
          authorRole: 'senior',
          isVerifiedSenior: true,
          isAcceptedSolution: true,
          body: 'Use it whenever det(A) != 0 and the characteristic polynomial is already asked in part (a): substitute A into p(λ)=0 and multiply both sides by A^-1.',
          upvotes: 7,
        },
      ],
    },
    {
      resourceId: cs102._id.toString(),
      resourceTitle: cs102.title,
      courseCode: 'CS102',
      authorName: 'Karanveer Singh',
      authorEmail: 'karanveer.singh@iiitnr.edu.in',
      authorBranch: 'CSE',
      authorRole: 'student',
      question: 'Why does pointer arithmetic ptr + 1 increment by 4 bytes for int* in CS102?',
      codeSnippet: 'int a = 10; int *p = &a; // p + 1 advances by sizeof(int) = 4 bytes',
      upvotes: 11,
      status: 'resolved',
      answers: [
        {
          authorName: 'Aarav Sharma',
          authorEmail: 'aarav.sharma@iiitnr.edu.in',
          authorRole: 'senior',
          isVerifiedSenior: true,
          isAcceptedSolution: true,
          body: 'In C, pointer arithmetic scales by sizeof(*ptr) automatically so p + 1 always points to the next element of that type in memory.',
          upvotes: 9,
        },
      ],
    },
    {
      resourceId: cs102._id.toString(),
      resourceTitle: cs102.title,
      courseCode: 'CS102',
      authorName: 'Neha Agrawal',
      authorEmail: 'neha.agrawal@iiitnr.edu.in',
      authorBranch: 'CSE',
      authorRole: 'student',
      question: 'Difference between call by value and call by reference for swapping two numbers in CS102?',
      upvotes: 9,
      status: 'resolved',
      answers: [
        {
          authorName: 'Vikramaditya Nair',
          authorEmail: 'vikram.nair@iiitnr.edu.in',
          authorRole: 'senior',
          isVerifiedSenior: true,
          isAcceptedSolution: true,
          body: 'Call by value copies arguments into local parameters so the caller variables stay unchanged; passing pointers (int *x, int *y) lets the function modify the original memory addresses.',
          upvotes: 8,
        },
      ],
    },
  ];

  for (const t of sampleThreads) {
    await DoubtThread.findOneAndUpdate(
      { resourceId: t.resourceId, question: t.question },
      { $set: t },
      { upsert: true, new: true }
    );
  }
  console.log(`[Seed] Upserted ${sampleThreads.length} Peer Mentorship Q&A threads.`);

  // 5. Idempotent Friendships (pre-accepted sample friends + 1 incoming request)
  const sampleFriendships = [
    {
      requesterKey: 'email:aarav.sharma@iiitnr.edu.in',
      requesterName: 'Aarav Sharma',
      requesterEmail: 'aarav.sharma@iiitnr.edu.in',
      requesterBranch: 'CSE',
      requesterSemester: 5,
      recipientKey: 'email:ananya.verma@iiitnr.edu.in',
      recipientName: 'Ananya Verma',
      recipientEmail: 'ananya.verma@iiitnr.edu.in',
      recipientBranch: 'DSAI',
      recipientSemester: 5,
      status: 'accepted',
    },
    {
      requesterKey: 'email:rohan.kulkarni@iiitnr.edu.in',
      requesterName: 'Rohan Kulkarni',
      requesterEmail: 'rohan.kulkarni@iiitnr.edu.in',
      requesterBranch: 'ECE',
      requesterSemester: 6,
      recipientKey: 'email:aarav.sharma@iiitnr.edu.in',
      recipientName: 'Aarav Sharma',
      recipientEmail: 'aarav.sharma@iiitnr.edu.in',
      recipientBranch: 'CSE',
      recipientSemester: 5,
      status: 'accepted',
    },
    {
      requesterKey: 'email:ishita.patel@iiitnr.edu.in',
      requesterName: 'Ishita Patel',
      requesterEmail: 'ishita.patel@iiitnr.edu.in',
      requesterBranch: 'CSE',
      requesterSemester: 3,
      recipientKey: 'email:aarav.sharma@iiitnr.edu.in',
      recipientName: 'Aarav Sharma',
      recipientEmail: 'aarav.sharma@iiitnr.edu.in',
      recipientBranch: 'CSE',
      recipientSemester: 5,
      status: 'pending',
    },
  ];

  for (const fr of sampleFriendships) {
    await Friendship.findOneAndUpdate(
      { requesterKey: fr.requesterKey, recipientKey: fr.recipientKey },
      { $set: fr },
      { upsert: true, new: true }
    );
  }
  console.log(`[Seed] Upserted ${sampleFriendships.length} Study Circle friendships & requests.`);

  // 6. Idempotent "IIIT-NR Exam Prep Hub" Admin Group Chat
  await CustomGroup.findOneAndUpdate(
    { name: 'IIIT-NR Exam Prep Hub' },
    {
      $setOnInsert: {
        name: 'IIIT-NR Exam Prep Hub',
        description:
          'Cross-branch End-Sem & Mid-Sem sprint group for CSE, DSAI & ECE batchmates.',
        branchTag: 'ALL',
        semesterTag: 3,
        requireApproval: false,
        creatorKey: 'email:aarav.sharma@iiitnr.edu.in',
        creatorName: 'Aarav Sharma',
        adminIds: ['email:aarav.sharma@iiitnr.edu.in'],
        members: [
          {
            userKey: 'email:aarav.sharma@iiitnr.edu.in',
            name: 'Aarav Sharma',
            email: 'aarav.sharma@iiitnr.edu.in',
            branch: 'CSE',
            semester: 5,
            role: 'admin',
            status: 'approved',
            joinedAt: new Date(),
          },
          {
            userKey: 'email:ananya.verma@iiitnr.edu.in',
            name: 'Ananya Verma',
            email: 'ananya.verma@iiitnr.edu.in',
            branch: 'DSAI',
            semester: 5,
            role: 'member',
            status: 'approved',
            joinedAt: new Date(),
          },
        ],
        messages: [
          {
            senderKey: 'email:aarav.sharma@iiitnr.edu.in',
            senderName: 'Aarav Sharma',
            senderRole: 'admin',
            text: 'Welcome to IIIT-NR Exam Prep Hub! Attach any PYQ or AI Quiz card here to practice together.',
            readBy: ['email:aarav.sharma@iiitnr.edu.in'],
            createdAt: new Date(),
          },
        ],
      },
    },
    { upsert: true, new: true }
  );
  console.log('[Seed] Upserted IIIT-NR Exam Prep Hub admin group chat.');

  // 7. Idempotent 6 Verified IIIT-NR Senior Mentors & Sample Sessions
  const sampleMentors = [
    {
      userKey: 'email:siddharth.joshi@iiitnr.edu.in',
      name: 'Siddharth Joshi',
      email: 'siddharth.joshi@iiitnr.edu.in',
      branch: 'CSE',
      semester: 7,
      cgpaOrRankBadge: '9.4 CGPA • Top 5 Rank',
      focusAreas: ['DSA & Coding', 'Mid-Sem / End-Sem Strategy'],
      expertiseTags: ['Algorithms', 'Operating Systems', 'DBMS', 'Dynamic Programming'],
      bio: 'Final-year CSE senior helping juniors crack CS201 DSA, OS scheduling, and End-Sem paper strategy.',
      availableSlots: ['Today 6:30 PM', 'Tomorrow 5:00 PM', 'Sat 11:00 AM'],
      rating: 4.9,
      totalSessionsHelped: 38,
      verifiedAnswersCount: 24,
      isVerifiedMentor: true,
      isActive: true,
    },
    {
      userKey: 'email:aarav.sharma@iiitnr.edu.in',
      name: 'Aarav Sharma',
      email: 'aarav.sharma@iiitnr.edu.in',
      branch: 'CSE',
      semester: 5,
      cgpaOrRankBadge: 'Rank #1 • 420 Pts',
      focusAreas: ['Projects & Hackathons', 'DSA & Coding'],
      expertiseTags: ['Computer Networks', 'React & Node.js', 'System Design'],
      bio: 'Technovate winner & top contributor. Ask me about CN routing PYQs, hackathon stacks, or full-stack projects.',
      availableSlots: ['Tomorrow 4:30 PM', 'Fri 6:00 PM', 'Sun 11:30 AM'],
      rating: 4.9,
      totalSessionsHelped: 31,
      verifiedAnswersCount: 19,
      isVerifiedMentor: true,
      isActive: true,
    },
    {
      userKey: 'email:ananya.verma@iiitnr.edu.in',
      name: 'Ananya Verma',
      email: 'ananya.verma@iiitnr.edu.in',
      branch: 'DSAI',
      semester: 5,
      cgpaOrRankBadge: 'Rank #2 • 9.2 CGPA',
      focusAreas: ['GATE & Research', 'Core Theory & Labs'],
      expertiseTags: ['Probability & Stats', 'Deep Learning', 'PyTorch', 'MA101'],
      bio: 'DSAI senior specializing in ML math derivations, Bayes theorem, and PyTorch lab assignments.',
      availableSlots: ['Today 7:30 PM', 'Tomorrow 6:00 PM', 'Sun 4:00 PM'],
      rating: 4.9,
      totalSessionsHelped: 29,
      verifiedAnswersCount: 21,
      isVerifiedMentor: true,
      isActive: true,
    },
    {
      userKey: 'email:vikram.nair@iiitnr.edu.in',
      name: 'Vikramaditya Nair',
      email: 'vikram.nair@iiitnr.edu.in',
      branch: 'DSAI',
      semester: 4,
      cgpaOrRankBadge: '9.0 CGPA • ML Lead',
      focusAreas: ['Projects & Hackathons', 'Mid-Sem / End-Sem Strategy'],
      expertiseTags: ['Linear Algebra', 'Optimization', 'Scikit-Learn', 'SQL'],
      bio: 'Helping 1st & 2nd year DSAI students master MA101 eigenvalues, regression, and Mid-Sem pacing.',
      availableSlots: ['Today 8:30 PM', 'Thu 7:00 PM', 'Sat 5:00 PM'],
      rating: 4.8,
      totalSessionsHelped: 18,
      verifiedAnswersCount: 14,
      isVerifiedMentor: true,
      isActive: true,
    },
    {
      userKey: 'email:rohan.kulkarni@iiitnr.edu.in',
      name: 'Rohan Kulkarni',
      email: 'rohan.kulkarni@iiitnr.edu.in',
      branch: 'ECE',
      semester: 6,
      cgpaOrRankBadge: 'Rank #3 • VLSI Club',
      focusAreas: ['Core Theory & Labs', 'GATE & Research'],
      expertiseTags: ['EC101 Digital Logic', 'K-Maps', 'VLSI', 'Signals & DSP'],
      bio: 'ECE senior mentoring on K-Map minimization, flip-flops, Z-transforms, and GATE ECE fundamentals.',
      availableSlots: ['Today 8:00 PM', 'Tomorrow 7:00 PM', 'Sat 3:00 PM'],
      rating: 4.8,
      totalSessionsHelped: 24,
      verifiedAnswersCount: 17,
      isVerifiedMentor: true,
      isActive: true,
    },
    {
      userKey: 'email:priya.deshmukh@iiitnr.edu.in',
      name: 'Priya Deshmukh',
      email: 'priya.deshmukh@iiitnr.edu.in',
      branch: 'ECE',
      semester: 4,
      cgpaOrRankBadge: '8.9 CGPA • Embedded Lead',
      focusAreas: ['Core Theory & Labs', 'Projects & Hackathons'],
      expertiseTags: ['8086 Microprocessors', 'Analog Circuits', 'IoT & Verilog'],
      bio: 'Happy to review ECE lab manuals, 8086 assembly programs, and hardware hackathon prototypes.',
      availableSlots: ['Wed 6:00 PM', 'Fri 5:30 PM', 'Sun 2:00 PM'],
      rating: 4.8,
      totalSessionsHelped: 15,
      verifiedAnswersCount: 11,
      isVerifiedMentor: true,
      isActive: true,
    },
  ];

  const seededMentors = [];
  for (const m of sampleMentors) {
    const doc = await MentorProfile.findOneAndUpdate(
      { userKey: m.userKey },
      { $set: m },
      { upsert: true, new: true }
    );
    seededMentors.push(doc);
  }
  console.log(`[Seed] Upserted ${seededMentors.length} Verified IIIT-NR Senior Mentors.`);

  const firstMentor = seededMentors[0];
  if (firstMentor) {
    await MentorshipSession.findOneAndUpdate(
      {
        mentorId: String(firstMentor._id),
        menteeKey: 'email:ishita.patel@iiitnr.edu.in',
        topic: 'CS201 Dynamic Programming & End-Sem Strategy',
      },
      {
        $set: {
          mentorId: String(firstMentor._id),
          mentorKey: firstMentor.userKey,
          mentorName: firstMentor.name,
          mentorEmail: firstMentor.email,
          mentorBranch: firstMentor.branch,
          menteeKey: 'email:ishita.patel@iiitnr.edu.in',
          menteeName: 'Ishita Patel',
          menteeEmail: 'ishita.patel@iiitnr.edu.in',
          topic: 'CS201 Dynamic Programming & End-Sem Strategy',
          preferredSlot: 'Tomorrow 5:00 PM',
          status: 'accepted',
          meetingLinkOrChatRoomId: [firstMentor.userKey, 'email:ishita.patel@iiitnr.edu.in'].sort().join('::'),
        },
      },
      { upsert: true, new: true }
    );
    console.log('[Seed] Upserted sample active MentorshipSession.');
  }

  await mongoose.disconnect();
  console.log('[Seed] Done! Database seeded idempotently.');
}

runSeed().catch((err) => {
  console.error('[Seed Error]', err);
  process.exit(1);
});
