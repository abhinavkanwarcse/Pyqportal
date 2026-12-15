import { Router, Request, Response } from 'express';
import { isDBConnected } from '../config/db.js';
import SocialCircle, { ISocialCircle } from '../models/SocialCircle.js';
import { ADMIN_KEY_HEADER, DEFAULT_ADMIN_KEY } from '../middleware/adminAuth.js';
import { User } from '../models/User.js';

const router = Router();

type ValidBranch = 'CSE' | 'DSAI' | 'ECE';

const BRANCH_ADMINS: Record<ValidBranch, { name: string; email: string; subtitle: string }> = {
  CSE: {
    name: 'CSE Branch Admin',
    email: 'cse.admin@iiitnr.edu.in',
    subtitle: 'Computer Science & Engineering',
  },
  DSAI: {
    name: 'DSAI Branch Admin',
    email: 'dsai.admin@iiitnr.edu.in',
    subtitle: 'Data Science & Artificial Intelligence',
  },
  ECE: {
    name: 'ECE Branch Admin',
    email: 'ece.admin@iiitnr.edu.in',
    subtitle: 'Electronics & Communication Engineering',
  },
};

// In-memory fallback store when MongoDB is disconnected
const memoryCircles = new Map<string, any>();

function normalizeBranch(raw: any): ValidBranch {
  const upper = String(raw || 'CSE').toUpperCase().trim();
  if (upper === 'DSAI' || upper === 'ECE') return upper;
  return 'CSE';
}

function normalizeSemester(raw: any): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 1;
  return Math.min(8, Math.max(1, Math.round(n)));
}

function createDefaultCirclePayload(branch: ValidBranch, semester: number) {
  const adminInfo = BRANCH_ADMINS[branch];
  return {
    branch,
    semester,
    title: `${branch} • Semester ${semester} Circle`,
    description: `Official ${adminInfo.subtitle} Semester ${semester} peer study & discussion group. Branch Admin approval required to join.`,
    branchAdminName: adminInfo.name,
    branchAdminEmail: adminInfo.email,
    members: [
      {
        userKey: `branch-admin-${branch.toLowerCase()}`,
        name: adminInfo.name,
        email: adminInfo.email,
        role: 'branch_admin' as const,
        status: 'approved' as const,
        introNote: 'Branch Group Administrator',
        requestedAt: new Date(),
        approvedAt: new Date(),
      },
    ],
    messages: [
      {
        senderKey: `branch-admin-${branch.toLowerCase()}`,
        senderName: adminInfo.name,
        senderRole: 'branch_admin' as const,
        text: `Welcome to the ${branch} Semester ${semester} Social Circle! Share PYQs, discuss exam strategies, and collaborate with your batchmates.`,
        createdAt: new Date(),
      },
    ],
  };
}

async function getOrCreateCircle(branch: ValidBranch, semester: number): Promise<any> {
  const key = `${branch}::${semester}`;
  if (isDBConnected()) {
    let doc = await SocialCircle.findOne({ branch, semester });
    if (!doc) {
      doc = await SocialCircle.create(createDefaultCirclePayload(branch, semester));
    }
    return doc;
  }

  if (!memoryCircles.has(key)) {
    memoryCircles.set(key, {
      _id: `circle-${branch}-${semester}`,
      ...createDefaultCirclePayload(branch, semester),
    });
  }
  return memoryCircles.get(key);
}

async function checkIsBranchAdmin(req: Request, branch: ValidBranch): Promise<boolean> {
  const configuredKey = process.env.ADMIN_SECRET_KEY || DEFAULT_ADMIN_KEY;
  const headerKey = req.headers[ADMIN_KEY_HEADER] as string | undefined;
  const authHeader = req.headers.authorization;
  const bearerToken =
    authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
  const providedKey = headerKey || bearerToken || (req.query.adminKey as string | undefined);

  if (providedKey && providedKey === configuredKey) {
    return true;
  }

  const requesterEmail = String(
    req.headers['x-user-email'] || req.body?.adminEmail || req.query.adminEmail || ''
  )
    .toLowerCase()
    .trim();

  if (requesterEmail && requesterEmail === BRANCH_ADMINS[branch].email) {
    return true;
  }

  if (requesterEmail && isDBConnected()) {
    const adminUser = await User.findOne({ email: requesterEmail, role: 'admin' }).lean();
    if (adminUser && (!adminUser.branch || adminUser.branch === branch || adminUser.branch === 'General')) {
      return true;
    }
  }

  return false;
}

function getMemberStatus(circle: any, userKey: string, isAdmin: boolean) {
  if (isAdmin) return 'admin';
  const found = (circle.members || []).find((m: any) => m.userKey === userKey);
  return found ? found.status : 'not_joined';
}

/**
 * GET /api/circles?branch=CSE&userKey=...
 * Lists all 8 semester circles for a branch with membership & pending counts.
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const branch = normalizeBranch(req.query.branch);
    const userKey = String(req.query.userKey || 'guest').trim();
    const isAdmin = await checkIsBranchAdmin(req, branch);

    const summaries = [];
    for (let sem = 1; sem <= 8; sem++) {
      const circle = await getOrCreateCircle(branch, sem);
      const members = circle.members || [];
      const approvedMembers = members.filter((m: any) => m.status === 'approved');
      const pendingRequests = members.filter((m: any) => m.status === 'pending');
      const messages = circle.messages || [];
      const lastMsg = messages.length > 0 ? messages[messages.length - 1] : null;

      summaries.push({
        branch,
        semester: sem,
        title: circle.title,
        description: circle.description,
        branchAdminName: circle.branchAdminName,
        branchAdminEmail: circle.branchAdminEmail,
        memberCount: approvedMembers.length,
        pendingCount: isAdmin ? pendingRequests.length : 0,
        userStatus: getMemberStatus(circle, userKey, isAdmin),
        lastMessage: lastMsg
          ? {
              senderName: lastMsg.senderName,
              text: lastMsg.text,
              createdAt: lastMsg.createdAt,
            }
          : null,
      });
    }

    res.status(200).json({
      success: true,
      branch,
      isBranchAdmin: isAdmin,
      branchAdmin: BRANCH_ADMINS[branch],
      data: summaries,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to load social circles',
      error: error.message,
    });
  }
});

/**
 * GET /api/circles/admin/pending?branch=CSE
 * Lists all pending join requests across all semesters for a branch (Branch Admin only).
 */
router.get('/admin/pending', async (req: Request, res: Response): Promise<void> => {
  try {
    const branch = normalizeBranch(req.query.branch);
    const isAdmin = await checkIsBranchAdmin(req, branch);
    if (!isAdmin) {
      res.status(403).json({
        success: false,
        message: `Only the ${branch} Branch Admin or Portal Admin can view pending join requests.`,
      });
      return;
    }

    const pendingList: any[] = [];
    for (let sem = 1; sem <= 8; sem++) {
      const circle = await getOrCreateCircle(branch, sem);
      const pending = (circle.members || []).filter((m: any) => m.status === 'pending');
      pending.forEach((m: any) => {
        pendingList.push({
          branch,
          semester: sem,
          circleTitle: circle.title,
          userKey: m.userKey,
          name: m.name,
          email: m.email,
          introNote: m.introNote,
          requestedAt: m.requestedAt,
        });
      });
    }

    res.status(200).json({
      success: true,
      branch,
      data: pendingList,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending requests',
      error: error.message,
    });
  }
});

/**
 * GET /api/circles/:branch/:semester?userKey=...
 * Returns full circle details, approved members, and messages (only if approved or admin).
 */
router.get('/:branch/:semester', async (req: Request, res: Response): Promise<void> => {
  try {
    const branch = normalizeBranch(req.params.branch);
    const semester = normalizeSemester(req.params.semester);
    const userKey = String(req.query.userKey || 'guest').trim();
    const isAdmin = await checkIsBranchAdmin(req, branch);

    const circle = await getOrCreateCircle(branch, semester);
    const userStatus = getMemberStatus(circle, userKey, isAdmin);
    const canAccessChat = userStatus === 'approved' || userStatus === 'admin';

    const members = circle.members || [];
    const approvedMembers = members.filter((m: any) => m.status === 'approved');
    const pendingRequests = isAdmin
      ? members.filter((m: any) => m.status === 'pending')
      : [];

    res.status(200).json({
      success: true,
      data: {
        branch: circle.branch,
        semester: circle.semester,
        title: circle.title,
        description: circle.description,
        branchAdminName: circle.branchAdminName,
        branchAdminEmail: circle.branchAdminEmail,
        userStatus,
        isBranchAdmin: isAdmin,
        locked: !canAccessChat,
        memberCount: approvedMembers.length,
        members: approvedMembers,
        pendingRequests,
        messages: canAccessChat ? (circle.messages || []).slice(-100) : [],
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to load social circle details',
      error: error.message,
    });
  }
});

/**
 * POST /api/circles/:branch/:semester/request
 * Submit a WhatsApp-style join request to a branch & semester circle.
 */
router.post('/:branch/:semester/request', async (req: Request, res: Response): Promise<void> => {
  try {
    const branch = normalizeBranch(req.params.branch);
    const semester = normalizeSemester(req.params.semester);
    const userKey = String(req.body.userKey || '').trim();
    const name = String(req.body.name || 'Campus Student').trim();
    const email = String(req.body.email || '').trim();
    const introNote = String(req.body.introNote || '').trim().slice(0, 240);

    if (!userKey) {
      res.status(400).json({ success: false, message: 'userKey is required.' });
      return;
    }

    const circle = await getOrCreateCircle(branch, semester);
    const existingIdx = (circle.members || []).findIndex((m: any) => m.userKey === userKey);

    if (existingIdx >= 0) {
      const existing = circle.members[existingIdx];
      if (existing.status === 'approved') {
        res.status(200).json({
          success: true,
          status: 'approved',
          message: 'You are already a member of this circle.',
        });
        return;
      }
      circle.members[existingIdx].status = 'pending';
      circle.members[existingIdx].name = name;
      circle.members[existingIdx].email = email;
      circle.members[existingIdx].introNote = introNote;
      circle.members[existingIdx].requestedAt = new Date();
    } else {
      circle.members.push({
        userKey,
        name,
        email,
        role: 'student',
        status: 'pending',
        introNote,
        requestedAt: new Date(),
      });
    }

    if (isDBConnected() && typeof (circle as ISocialCircle).save === 'function') {
      await (circle as ISocialCircle).save();
    }

    res.status(201).json({
      success: true,
      status: 'pending',
      message: `Join request sent to ${circle.branchAdminName}. You can chat once approved.`,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to submit join request',
      error: error.message,
    });
  }
});

/**
 * DELETE /api/circles/:branch/:semester/request
 * Cancel a pending join request or leave an approved circle.
 */
router.delete('/:branch/:semester/request', async (req: Request, res: Response): Promise<void> => {
  try {
    const branch = normalizeBranch(req.params.branch);
    const semester = normalizeSemester(req.params.semester);
    const userKey = String(req.body?.userKey || req.query.userKey || '').trim();

    if (!userKey) {
      res.status(400).json({ success: false, message: 'userKey is required.' });
      return;
    }

    const circle = await getOrCreateCircle(branch, semester);
    circle.members = (circle.members || []).filter((m: any) => m.userKey !== userKey);

    if (isDBConnected() && typeof (circle as ISocialCircle).save === 'function') {
      await (circle as ISocialCircle).save();
    }

    res.status(200).json({
      success: true,
      status: 'not_joined',
      message: 'Removed from circle.',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to update membership',
      error: error.message,
    });
  }
});

/**
 * PATCH /api/circles/:branch/:semester/requests/:targetUserKey
 * Branch Admin approves, rejects, or removes a participant (like WhatsApp Group Admin).
 */
router.patch(
  '/:branch/:semester/requests/:targetUserKey',
  async (req: Request, res: Response): Promise<void> => {
    try {
      const branch = normalizeBranch(req.params.branch);
      const semester = normalizeSemester(req.params.semester);
      const targetUserKey = String(req.params.targetUserKey || '').trim();
      const action = String(req.body.action || '').toLowerCase().trim();

      const isAdmin = await checkIsBranchAdmin(req, branch);
      if (!isAdmin) {
        res.status(403).json({
          success: false,
          message: `Only the ${branch} Branch Admin can approve or reject members.`,
        });
        return;
      }

      if (!['approve', 'reject', 'remove'].includes(action)) {
        res.status(400).json({
          success: false,
          message: 'Invalid action. Use approve, reject, or remove.',
        });
        return;
      }

      const circle = await getOrCreateCircle(branch, semester);
      const memberIdx = (circle.members || []).findIndex((m: any) => m.userKey === targetUserKey);

      if (memberIdx < 0) {
        res.status(404).json({ success: false, message: 'Member request not found.' });
        return;
      }

      const targetMember = circle.members[memberIdx];

      if (action === 'approve') {
        targetMember.status = 'approved';
        targetMember.approvedAt = new Date();
        circle.messages.push({
          senderKey: `branch-admin-${branch.toLowerCase()}`,
          senderName: circle.branchAdminName,
          senderRole: 'branch_admin',
          text: `${targetMember.name} joined the ${branch} Sem ${semester} circle.`,
          createdAt: new Date(),
        });
      } else if (action === 'reject') {
        targetMember.status = 'rejected';
      } else if (action === 'remove') {
        circle.members.splice(memberIdx, 1);
      }

      if (isDBConnected() && typeof (circle as ISocialCircle).save === 'function') {
        await (circle as ISocialCircle).save();
      }

      res.status(200).json({
        success: true,
        message:
          action === 'approve'
            ? `${targetMember.name} approved!`
            : action === 'reject'
            ? `${targetMember.name} request declined.`
            : `${targetMember.name} removed from circle.`,
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        message: 'Failed to process member request',
        error: error.message,
      });
    }
  }
);

/**
 * POST /api/circles/:branch/:semester/messages
 * Post a message to the branch+semester circle chat (approved members or Branch Admin only).
 */
router.post('/:branch/:semester/messages', async (req: Request, res: Response): Promise<void> => {
  try {
    const branch = normalizeBranch(req.params.branch);
    const semester = normalizeSemester(req.params.semester);
    const userKey = String(req.body.userKey || '').trim();
    const senderName = String(req.body.senderName || 'Campus Student').trim();
    const text = String(req.body.text || '').trim();

    if (!userKey || !text) {
      res.status(400).json({
        success: false,
        message: 'userKey and message text are required.',
      });
      return;
    }

    const isAdmin = await checkIsBranchAdmin(req, branch);
    const circle = await getOrCreateCircle(branch, semester);
    const userStatus = getMemberStatus(circle, userKey, isAdmin);

    if (userStatus !== 'approved' && userStatus !== 'admin') {
      res.status(403).json({
        success: false,
        message: `Join request must be approved by ${circle.branchAdminName} before sending messages.`,
      });
      return;
    }

    const newMessage = {
      senderKey: userKey,
      senderName: isAdmin && senderName === 'Campus Student' ? circle.branchAdminName : senderName,
      senderRole: isAdmin ? ('branch_admin' as const) : ('student' as const),
      text: text.slice(0, 1000),
      createdAt: new Date(),
    };

    circle.messages.push(newMessage);
    if (circle.messages.length > 250) {
      circle.messages = circle.messages.slice(-250);
    }

    if (isDBConnected() && typeof (circle as ISocialCircle).save === 'function') {
      await (circle as ISocialCircle).save();
    }

    const savedMsg = circle.messages[circle.messages.length - 1];
    res.status(201).json({
      success: true,
      data: savedMsg,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to send message',
      error: error.message,
    });
  }
});

export default router;
