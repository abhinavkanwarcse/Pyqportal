import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { isDBConnected } from '../config/db.js';
import { AcademicBranch } from '../models/Resource.js';

export interface InMemoryUser {
  _id: string;
  name: string;
  email: string;
  role: 'student' | 'admin';
  department: string;
  branch: AcademicBranch;
  semester: number;
  points: number;
  uploadsCount: number;
  quizzesCompleted: number;
  badges: string[];
  completedQuizResourceIds: string[];
  createdAt: Date;
}

export function inferBranch(department?: string, branch?: string): AcademicBranch {
  if (branch) {
    const upper = branch.trim().toUpperCase();
    if (upper === 'CSE' || upper === 'DSAI' || upper === 'ECE' || upper === 'GENERAL') {
      return upper === 'GENERAL' ? 'General' : (upper as AcademicBranch);
    }
  }

  const dept = (department || '').toLowerCase();
  if (dept.includes('data science') || dept.includes('dsai') || dept.includes('ai')) {
    return 'DSAI';
  }
  if (dept.includes('electronics') || dept.includes('ece') || dept.includes('communication')) {
    return 'ECE';
  }
  if (dept.includes('computer') || dept.includes('cse') || dept.includes('information technology')) {
    return 'CSE';
  }
  return 'General';
}

export function computeBadges(stats: {
  points: number;
  uploadsCount: number;
  quizzesCompleted: number;
  existingBadges?: string[];
}): string[] {
  const badges = new Set<string>(stats.existingBadges || []);

  if (stats.uploadsCount >= 1) {
    badges.add('PYQ Pioneer');
  }
  if (stats.uploadsCount >= 3 || stats.points >= 150) {
    badges.add('Top Contributor');
  }
  if (stats.quizzesCompleted >= 2) {
    badges.add('Quiz Master');
  }

  return Array.from(badges);
}

const DEFAULT_SEED_USERS: InMemoryUser[] = [
  {
    _id: 'usr-prof-1',
    name: 'Dr. Aris Thorne',
    email: 'thorne@university.edu',
    role: 'admin',
    department: 'Computer Science & Engineering',
    branch: 'CSE',
    semester: 5,
    points: 240,
    uploadsCount: 3,
    quizzesCompleted: 0,
    badges: ['PYQ Pioneer', 'Top Contributor'],
    completedQuizResourceIds: [],
    createdAt: new Date(),
  },
  {
    _id: 'usr-prof-2',
    name: 'Prof. Sarah Jenkins',
    email: 'jenkins@university.edu',
    role: 'admin',
    department: 'Data Science & AI',
    branch: 'DSAI',
    semester: 6,
    points: 210,
    uploadsCount: 2,
    quizzesCompleted: 0,
    badges: ['PYQ Pioneer', 'Top Contributor'],
    completedQuizResourceIds: [],
    createdAt: new Date(),
  },
  {
    _id: 'usr-stud-1',
    name: 'Rohan Sharma',
    email: 'rohan.s@student.edu',
    role: 'student',
    department: 'Computer Science & Engineering',
    branch: 'CSE',
    semester: 3,
    points: 264,
    uploadsCount: 3,
    quizzesCompleted: 4,
    badges: ['PYQ Pioneer', 'Top Contributor', 'Quiz Master'],
    completedQuizResourceIds: ['res-seed-1', 'res-seed-2'],
    createdAt: new Date(),
  },
  {
    _id: 'usr-stud-2',
    name: 'Ananya Verma',
    email: 'ananya.v@student.edu',
    role: 'student',
    department: 'Data Science & AI',
    branch: 'DSAI',
    semester: 5,
    points: 220,
    uploadsCount: 2,
    quizzesCompleted: 5,
    badges: ['PYQ Pioneer', 'Top Contributor', 'Quiz Master'],
    completedQuizResourceIds: ['res-seed-dsai-1'],
    createdAt: new Date(),
  },
  {
    _id: 'usr-stud-3',
    name: 'Vikram Patel',
    email: 'vikram.p@student.edu',
    role: 'student',
    department: 'Computer Science & Engineering',
    branch: 'CSE',
    semester: 6,
    points: 188,
    uploadsCount: 2,
    quizzesCompleted: 3,
    badges: ['PYQ Pioneer', 'Top Contributor', 'Quiz Master'],
    completedQuizResourceIds: [],
    createdAt: new Date(),
  },
  {
    _id: 'usr-stud-4',
    name: 'Pooja Iyer',
    email: 'pooja.i@student.edu',
    role: 'student',
    department: 'Electronics & Communication',
    branch: 'ECE',
    semester: 3,
    points: 162,
    uploadsCount: 2,
    quizzesCompleted: 2,
    badges: ['PYQ Pioneer', 'Top Contributor', 'Quiz Master'],
    completedQuizResourceIds: [],
    createdAt: new Date(),
  },
  {
    _id: 'usr-stud-5',
    name: 'Abhinav Kanwar',
    email: 'abhinav.k@student.edu',
    role: 'student',
    department: 'Computer Science & Engineering',
    branch: 'CSE',
    semester: 5,
    points: 130,
    uploadsCount: 1,
    quizzesCompleted: 3,
    badges: ['PYQ Pioneer', 'Quiz Master'],
    completedQuizResourceIds: [],
    createdAt: new Date(),
  },
  {
    _id: 'usr-stud-6',
    name: 'Sudeeshna Rao',
    email: 'sudeeshna.r@student.edu',
    role: 'student',
    department: 'Data Science & AI',
    branch: 'DSAI',
    semester: 4,
    points: 110,
    uploadsCount: 1,
    quizzesCompleted: 2,
    badges: ['PYQ Pioneer', 'Quiz Master'],
    completedQuizResourceIds: [],
    createdAt: new Date(),
  },
  {
    _id: 'usr-stud-7',
    name: 'Kabir Malhotra',
    email: 'kabir.m@student.edu',
    role: 'student',
    department: 'Electronics & Communication',
    branch: 'ECE',
    semester: 5,
    points: 85,
    uploadsCount: 1,
    quizzesCompleted: 1,
    badges: ['PYQ Pioneer'],
    completedQuizResourceIds: [],
    createdAt: new Date(),
  },
  {
    _id: 'usr-stud-8',
    name: 'Meera Krishnan',
    email: 'meera.k@student.edu',
    role: 'student',
    department: 'Data Science & AI',
    branch: 'DSAI',
    semester: 6,
    points: 70,
    uploadsCount: 1,
    quizzesCompleted: 1,
    badges: ['PYQ Pioneer'],
    completedQuizResourceIds: [],
    createdAt: new Date(),
  },
];

const inMemoryUsers: InMemoryUser[] = DEFAULT_SEED_USERS.map((u) => ({
  ...u,
  badges: [...u.badges],
  completedQuizResourceIds: [...u.completedQuizResourceIds],
}));

export function getInMemoryUsers(): InMemoryUser[] {
  return inMemoryUsers;
}

export function addInMemoryUser(user: InMemoryUser): void {
  inMemoryUsers.push(user);
}

/**
 * Award +50 points and increment uploadsCount when a user uploads a resource.
 */
export async function awardUploadPoints(userId?: string): Promise<void> {
  if (!userId) return;

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(userId)) {
    const user = await User.findById(userId);
    if (!user) return;

    user.points = (user.points || 0) + 50;
    user.uploadsCount = (user.uploadsCount || 0) + 1;
    user.badges = computeBadges({
      points: user.points,
      uploadsCount: user.uploadsCount,
      quizzesCompleted: user.quizzesCompleted || 0,
      existingBadges: user.badges,
    });
    await user.save();
    return;
  }

  const memUser = inMemoryUsers.find((u) => u._id === userId);
  if (memUser) {
    memUser.points += 50;
    memUser.uploadsCount += 1;
    memUser.badges = computeBadges({
      points: memUser.points,
      uploadsCount: memUser.uploadsCount,
      quizzesCompleted: memUser.quizzesCompleted,
      existingBadges: memUser.badges,
    });
  }
}

/**
 * Award +2 points to the resource uploader when someone upvotes their resource.
 */
export async function awardUpvotePoints(uploaderId?: string): Promise<void> {
  if (!uploaderId) return;

  if (isDBConnected() && mongoose.Types.ObjectId.isValid(uploaderId)) {
    const user = await User.findById(uploaderId);
    if (!user) return;

    user.points = (user.points || 0) + 2;
    user.badges = computeBadges({
      points: user.points,
      uploadsCount: user.uploadsCount || 0,
      quizzesCompleted: user.quizzesCompleted || 0,
      existingBadges: user.badges,
    });
    await user.save();
    return;
  }

  const memUser = inMemoryUsers.find((u) => u._id === uploaderId);
  if (memUser) {
    memUser.points += 2;
    memUser.badges = computeBadges({
      points: memUser.points,
      uploadsCount: memUser.uploadsCount,
      quizzesCompleted: memUser.quizzesCompleted,
      existingBadges: memUser.badges,
    });
  }
}

/**
 * Record a completed quiz score and award +10 points if score >= 4/5 (80%)
 * and the user has not already earned quiz points for this resourceId.
 */
export async function recordQuizScoreAndAwardPoints(options: {
  userId?: string;
  resourceId: string;
  score: number;
  totalQuestions?: number;
}): Promise<{
  pointsAwarded: number;
  alreadyAwarded: boolean;
  qualified: boolean;
  totalPoints: number;
  quizzesCompleted: number;
  badges: string[];
  userName: string;
}> {
  const { userId, resourceId, score, totalQuestions = 5 } = options;
  const qualified = totalQuestions > 0 && score / totalQuestions >= 0.8;

  if (isDBConnected()) {
    let user =
      userId && mongoose.Types.ObjectId.isValid(userId)
        ? await User.findById(userId)
        : null;

    if (!user) {
      user = await User.findOne({ role: 'student' }).sort({ points: -1 });
    }

    if (user) {
      const completedIds = user.completedQuizResourceIds || [];
      const alreadyAwarded = completedIds.includes(resourceId);
      let pointsAwarded = 0;

      user.quizzesCompleted = (user.quizzesCompleted || 0) + 1;

      if (qualified && !alreadyAwarded) {
        pointsAwarded = 10;
        user.points = (user.points || 0) + 10;
        user.completedQuizResourceIds = [...completedIds, resourceId];
      }

      user.badges = computeBadges({
        points: user.points || 0,
        uploadsCount: user.uploadsCount || 0,
        quizzesCompleted: user.quizzesCompleted,
        existingBadges: user.badges,
      });

      await user.save();

      return {
        pointsAwarded,
        alreadyAwarded,
        qualified,
        totalPoints: user.points,
        quizzesCompleted: user.quizzesCompleted,
        badges: user.badges,
        userName: user.name,
      };
    }
  }

  // In-memory fallback
  let memUser = userId ? inMemoryUsers.find((u) => u._id === userId) : undefined;
  if (!memUser) {
    memUser = inMemoryUsers.find((u) => u._id === 'usr-stud-1') || inMemoryUsers.find((u) => u.role === 'student');
  }

  if (!memUser) {
    return {
      pointsAwarded: qualified ? 10 : 0,
      alreadyAwarded: false,
      qualified,
      totalPoints: qualified ? 10 : 0,
      quizzesCompleted: 1,
      badges: [],
      userName: 'Student',
    };
  }

  const alreadyAwarded = memUser.completedQuizResourceIds.includes(resourceId);
  let pointsAwarded = 0;
  memUser.quizzesCompleted += 1;

  if (qualified && !alreadyAwarded) {
    pointsAwarded = 10;
    memUser.points += 10;
    memUser.completedQuizResourceIds.push(resourceId);
  }

  memUser.badges = computeBadges({
    points: memUser.points,
    uploadsCount: memUser.uploadsCount,
    quizzesCompleted: memUser.quizzesCompleted,
    existingBadges: memUser.badges,
  });

  return {
    pointsAwarded,
    alreadyAwarded,
    qualified,
    totalPoints: memUser.points,
    quizzesCompleted: memUser.quizzesCompleted,
    badges: memUser.badges,
    userName: memUser.name,
  };
}
