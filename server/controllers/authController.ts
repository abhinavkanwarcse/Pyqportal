import { Request, Response } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { isDBConnected } from '../config/db.js';
import {
  getInMemoryUsers,
  addInMemoryUser,
  inferBranch,
  InMemoryUser,
} from '../utils/gamification.js';

const ALLOWED_DOMAIN = '@iiitnr.edu.in';
const JWT_SECRET = process.env.JWT_SECRET || 'academiapyq-jwt-secret-2026';

// In-memory password store for fallback mode when MongoDB is disconnected
const inMemoryPasswords = new Map<string, string>();

export function isAllowedCollegeEmail(email: string): boolean {
  const clean = email.trim().toLowerCase();
  return /^[a-z0-9._%+-]+@iiitnr\.edu\.in$/.test(clean);
}

function signUserToken(user: { _id: string; email: string; role: string }): string {
  return jwt.sign(
    { id: user._id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

/**
 * @route   POST /api/auth/register
 * @desc    Register a new student account (restricted to @iiitnr.edu.in)
 */
export async function registerStudent(req: Request, res: Response): Promise<void> {
  try {
    const { name, email, password, branch = 'CSE', semester = 3 } = req.body;

    if (!name || !email || !password) {
      res.status(400).json({
        success: false,
        message: 'Full name, @iiitnr.edu.in email, and password are required.',
      });
      return;
    }

    const cleanEmail = String(email).trim().toLowerCase();
    if (!isAllowedCollegeEmail(cleanEmail)) {
      res.status(403).json({
        success: false,
        message: `Access restricted: Only ${ALLOWED_DOMAIN} college email addresses are allowed.`,
      });
      return;
    }

    if (String(password).length < 6) {
      res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters long.',
      });
      return;
    }

    const sem = Math.min(8, Math.max(1, Number(semester) || 3));
    const normalizedBranch = inferBranch(undefined, String(branch));
    const passwordHash = await bcrypt.hash(String(password), 10);

    if (isDBConnected()) {
      const existing = await User.findOne({ email: cleanEmail });
      if (existing) {
        res.status(409).json({
          success: false,
          message: 'An account with this @iiitnr.edu.in email already exists. Please Sign In.',
        });
        return;
      }

      const created = await User.create({
        name: String(name).trim(),
        email: cleanEmail,
        role: 'student',
        department: `${normalizedBranch} Engineering`,
        branch: normalizedBranch,
        semester: sem,
        passwordHash,
      });

      inMemoryPasswords.set(cleanEmail, passwordHash);

      const token = signUserToken({
        _id: String(created._id),
        email: created.email,
        role: created.role,
      });

      res.status(201).json({
        success: true,
        token,
        user: {
          _id: String(created._id),
          name: created.name,
          email: created.email,
          role: created.role,
          branch: normalizedBranch,
          semester: created.semester,
        },
      });
      return;
    }

    // In-memory fallback
    const users = getInMemoryUsers();
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      res.status(409).json({
        success: false,
        message: 'An account with this @iiitnr.edu.in email already exists. Please Sign In.',
      });
      return;
    }

    const newUser: InMemoryUser = {
      _id: `usr-${Date.now()}`,
      name: String(name).trim(),
      email: cleanEmail,
      role: 'student',
      department: `${normalizedBranch} Engineering`,
      branch: normalizedBranch,
      semester: sem,
      points: 0,
      uploadsCount: 0,
      quizzesCompleted: 0,
      badges: [],
      completedQuizResourceIds: [],
      createdAt: new Date(),
    };

    addInMemoryUser(newUser);
    inMemoryPasswords.set(cleanEmail, passwordHash);

    const token = signUserToken({ _id: newUser._id, email: newUser.email, role: newUser.role });

    res.status(201).json({
      success: true,
      token,
      user: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        branch: newUser.branch,
        semester: newUser.semester,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to register student account.',
      error: error.message,
    });
  }
}

/**
 * @route   POST /api/auth/login
 * @desc    Sign in with @iiitnr.edu.in email and password
 */
export async function loginStudent(req: Request, res: Response): Promise<void> {
  try {
    const { email, password, branch = 'CSE', semester = 3 } = req.body;

    if (!email || !password) {
      res.status(400).json({
        success: false,
        message: 'College email (@iiitnr.edu.in) and password are required.',
      });
      return;
    }

    const cleanEmail = String(email).trim().toLowerCase();
    if (!isAllowedCollegeEmail(cleanEmail)) {
      res.status(403).json({
        success: false,
        message: `Access restricted: Only ${ALLOWED_DOMAIN} college email addresses are allowed.`,
      });
      return;
    }

    if (String(password).length < 6) {
      res.status(400).json({
        success: false,
        message: 'Password must be at least 6 characters.',
      });
      return;
    }

    const storedHash = inMemoryPasswords.get(cleanEmail);
    if (storedHash) {
      const match = await bcrypt.compare(String(password), storedHash);
      if (!match) {
        res.status(401).json({
          success: false,
          message: 'Incorrect password for this @iiitnr.edu.in account.',
        });
        return;
      }
    }

    const normalizedBranch = inferBranch(undefined, String(branch));
    const sem = Math.min(8, Math.max(1, Number(semester) || 3));
    const derivedName = cleanEmail
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

    if (isDBConnected()) {
      let user = await User.findOne({ email: cleanEmail }).select('+passwordHash');
      if (user && user.passwordHash) {
        const match = await bcrypt.compare(String(password), user.passwordHash);
        if (!match) {
          res.status(401).json({
            success: false,
            message: 'Incorrect password for this @iiitnr.edu.in account.',
          });
          return;
        }
      } else if (user && !user.passwordHash) {
        user.passwordHash = await bcrypt.hash(String(password), 10);
        await user.save();
      } else if (!user) {
        user = await User.create({
          name: derivedName || 'IIITNR Student',
          email: cleanEmail,
          role: 'student',
          department: `${normalizedBranch} Engineering`,
          branch: normalizedBranch,
          semester: sem,
          passwordHash: await bcrypt.hash(String(password), 10),
        });
        inMemoryPasswords.set(cleanEmail, user.passwordHash!);
      }

      const token = signUserToken({
        _id: String(user._id),
        email: user.email,
        role: user.role,
      });

      res.status(200).json({
        success: true,
        token,
        user: {
          _id: String(user._id),
          name: user.name,
          email: user.email,
          role: user.role,
          branch: normalizedBranch,
          semester: sem,
        },
      });
      return;
    }

    const users = getInMemoryUsers();
    let memUser = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!memUser) {
      memUser = {
        _id: `usr-${Date.now()}`,
        name: derivedName || 'IIITNR Student',
        email: cleanEmail,
        role: 'student',
        department: `${normalizedBranch} Engineering`,
        branch: normalizedBranch,
        semester: sem,
        points: 0,
        uploadsCount: 0,
        quizzesCompleted: 0,
        badges: [],
        completedQuizResourceIds: [],
        createdAt: new Date(),
      };
      addInMemoryUser(memUser);
      inMemoryPasswords.set(cleanEmail, await bcrypt.hash(String(password), 10));
    }

    const token = signUserToken({ _id: memUser._id, email: memUser.email, role: memUser.role });

    res.status(200).json({
      success: true,
      token,
      user: {
        _id: memUser._id,
        name: memUser.name,
        email: memUser.email,
        role: memUser.role,
        branch: normalizedBranch,
        semester: sem,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to sign in.',
      error: error.message,
    });
  }
}

/**
 * @route   POST /api/auth/google
 * @desc    Verify Google OAuth access_token with Google UserInfo API and enforce @iiitnr.edu.in domain
 */
export async function googleAuthStudent(req: Request, res: Response): Promise<void> {
  try {
    const { accessToken, branch = 'CSE', semester = 3 } = req.body;

    if (!accessToken || typeof accessToken !== 'string') {
      res.status(400).json({
        success: false,
        message: 'Google OAuth accessToken is required.',
      });
      return;
    }

    // Verify token directly with Google UserInfo endpoint
    const googleRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!googleRes.ok) {
      res.status(401).json({
        success: false,
        message: 'Could not verify Google account token. Please try signing in again.',
      });
      return;
    }

    const profile: any = await googleRes.json();
    const cleanEmail = String(profile?.email || '').trim().toLowerCase();
    const displayName = String(profile?.name || cleanEmail.split('@')[0] || 'IIITNR Student').trim();

    if (!cleanEmail || !isAllowedCollegeEmail(cleanEmail)) {
      res.status(403).json({
        success: false,
        message: `Selected Google account (${cleanEmail || 'unknown'}) is not a college account. Only ${ALLOWED_DOMAIN} accounts are permitted.`,
      });
      return;
    }

    const normalizedBranch = inferBranch(undefined, String(branch));
    const sem = Math.min(8, Math.max(1, Number(semester) || 3));

    if (isDBConnected()) {
      let user = await User.findOne({ email: cleanEmail });
      if (!user) {
        user = await User.create({
          name: displayName,
          email: cleanEmail,
          role: 'student',
          department: `${normalizedBranch} Engineering`,
          branch: normalizedBranch,
          semester: sem,
        });
      }

      const token = signUserToken({
        _id: String(user._id),
        email: user.email,
        role: user.role,
      });

      res.status(200).json({
        success: true,
        token,
        user: {
          _id: String(user._id),
          name: user.name,
          email: user.email,
          role: user.role,
          branch: normalizedBranch,
          semester: sem,
        },
      });
      return;
    }

    const users = getInMemoryUsers();
    let memUser = users.find((u) => u.email.toLowerCase() === cleanEmail);
    if (!memUser) {
      memUser = {
        _id: `usr-${Date.now()}`,
        name: displayName,
        email: cleanEmail,
        role: 'student',
        department: `${normalizedBranch} Engineering`,
        branch: normalizedBranch,
        semester: sem,
        points: 0,
        uploadsCount: 0,
        quizzesCompleted: 0,
        badges: [],
        completedQuizResourceIds: [],
        createdAt: new Date(),
      };
      addInMemoryUser(memUser);
    }

    const token = signUserToken({ _id: memUser._id, email: memUser.email, role: memUser.role });

    res.status(200).json({
      success: true,
      token,
      user: {
        _id: memUser._id,
        name: memUser.name,
        email: memUser.email,
        role: memUser.role,
        branch: normalizedBranch,
        semester: sem,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Google authentication failed.',
      error: error.message,
    });
  }
}

/**
 * @route   POST /api/auth/reset-password
 * @desc    Reset password for an @iiitnr.edu.in student account
 */
export async function resetStudentPassword(req: Request, res: Response): Promise<void> {
  try {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
      res.status(400).json({
        success: false,
        message: 'College email (@iiitnr.edu.in) and new password are required.',
      });
      return;
    }

    const cleanEmail = String(email).trim().toLowerCase();
    if (!isAllowedCollegeEmail(cleanEmail)) {
      res.status(403).json({
        success: false,
        message: `Access restricted: Only ${ALLOWED_DOMAIN} college email addresses are allowed.`,
      });
      return;
    }

    if (String(newPassword).length < 6) {
      res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long.',
      });
      return;
    }

    const newHash = await bcrypt.hash(String(newPassword), 10);
    inMemoryPasswords.set(cleanEmail, newHash);

    if (isDBConnected()) {
      const user = await User.findOne({ email: cleanEmail });
      if (!user) {
        res.status(404).json({
          success: false,
          message: 'No account found with this @iiitnr.edu.in email. Please Create Account first.',
        });
        return;
      }
      user.passwordHash = newHash;
      await user.save();
    } else {
      const memUser = getInMemoryUsers().find((u) => u.email.toLowerCase() === cleanEmail);
      if (!memUser) {
        res.status(404).json({
          success: false,
          message: 'No account found with this @iiitnr.edu.in email. Please Create Account first.',
        });
        return;
      }
    }

    res.status(200).json({
      success: true,
      message: 'Password updated! You can now sign in with your new password.',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to reset password.',
      error: error.message,
    });
  }
}

/**
 * @route   POST /api/auth/guest-pass
 * @desc    Issue a short-lived signed Student Pass guest JWT (role: 'guest', guestId)
 */
export async function issueGuestPass(req: Request, res: Response): Promise<void> {
  try {
    const requestedId =
      typeof req.body?.guestId === 'string' && req.body.guestId.trim().length >= 6
        ? req.body.guestId.trim().slice(0, 64)
        : `guest-${crypto.randomUUID()}`;

    const token = jwt.sign(
      { role: 'guest', guestId: requestedId },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(200).json({
      success: true,
      token,
      guestId: requestedId,
      role: 'guest',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to issue Student Pass guest token.',
      error: error.message,
    });
  }
}
