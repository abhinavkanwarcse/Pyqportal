import { Router, Request, Response } from 'express';
import { Server as SocketIOServer, Socket } from 'socket.io';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { isDBConnected } from '../config/db.js';
import { User } from '../models/User.js';
import {
  Friendship,
  DirectThread,
  CustomGroup,
  IChatAttachment,
} from '../models/SocialGraph.js';

const router = Router();

const chatUploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dir = path.join(process.cwd(), 'uploads', 'chat');
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const clean = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    cb(null, `${Date.now()}-${clean}`);
  },
});

const chatUpload = multer({
  storage: chatUploadStorage,
  limits: { fileSize: 25 * 1024 * 1024 }, // 25 MB max
});

/**
 * POST /api/social/upload-attachment
 * Upload a local file (PDF, image, doc, zip, etc.) to share in DM or Group Chat.
 */
router.post('/upload-attachment', chatUpload.single('file'), (req: Request, res: Response): void => {
  if (!req.file) {
    res.status(400).json({ success: false, message: 'No file uploaded.' });
    return;
  }
  const fileUrl = `/uploads/chat/${req.file.filename}`;
  res.status(201).json({
    success: true,
    data: {
      fileUrl,
      fileName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
    },
  });
});

let ioInstance: SocketIOServer | null = null;
let onlineUsersMap: Map<string, Set<string>> = new Map();

export function attachSocialSocket(
  io: SocketIOServer,
  onlineUsers: Map<string, Set<string>>
): void {
  ioInstance = io;
  onlineUsersMap = onlineUsers;
}

function isUserOnline(userKey: string): boolean {
  const sockets = onlineUsersMap.get(userKey);
  return Boolean(sockets && sockets.size > 0);
}

// Offline/in-memory fallback peers (empty: only real registered users are shown)
const FALLBACK_PEERS: Array<{
  userKey: string;
  name: string;
  email: string;
  handle: string;
  branch: string;
  semester: number;
  points: number;
}> = [];

// In-memory stores when MongoDB is disconnected
const memoryFriendships: any[] = [];
const memoryDMs = new Map<string, any>();
const memoryGroups: any[] = [
  {
    _id: 'group-iiitnr-exam-prep-hub',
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
        joinedAt: new Date().toISOString(),
      },
      {
        userKey: 'email:ananya.verma@iiitnr.edu.in',
        name: 'Ananya Verma',
        email: 'ananya.verma@iiitnr.edu.in',
        branch: 'DSAI',
        semester: 5,
        role: 'member',
        status: 'approved',
        joinedAt: new Date().toISOString(),
      },
    ],
    messages: [
      {
        _id: 'msg-welcome-hub-1',
        senderKey: 'email:aarav.sharma@iiitnr.edu.in',
        senderName: 'Aarav Sharma',
        senderRole: 'admin',
        text: 'Welcome to IIIT-NR Exam Prep Hub! Drop any PYQ or AI Quiz card here so everyone can practice together.',
        readBy: ['email:aarav.sharma@iiitnr.edu.in'],
        createdAt: new Date().toISOString(),
      },
    ],
    createdAt: new Date().toISOString(),
  },
];

function ensureMemorySeedForUser(_userKey: string, _name = 'Campus Student') {
  // No-op: fake demo friendships disabled; only real user requests are stored.
}

function getDmThreadKey(a: string, b: string): string {
  return [a, b].sort().join('::');
}

function makeHandle(name: string, branch?: string): string {
  const first = name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10) || 'student';
  return `@${first}_${(branch || 'iiitnr').toLowerCase()}`;
}

/**
 * GET /api/social/people?q=&branch=&semester=&userKey=
 * Instagram-style search & discovery of IIIT-NR classmates
 */
router.get('/people', async (req: Request, res: Response): Promise<void> => {
  try {
    const userKey = String(req.query.userKey || 'guest').trim();
    const q = String(req.query.q || '').toLowerCase().trim();
    const branch = String(req.query.branch || '').toUpperCase().trim();
    const semester = req.query.semester ? Number(req.query.semester) : 0;

    let peers: any[] = [];
    let friendships: any[] = [];

    if (isDBConnected()) {
      const userFilter: any = {};
      if (branch && ['CSE', 'DSAI', 'ECE'].includes(branch)) {
        userFilter.branch = branch;
      }
      if (semester >= 1 && semester <= 8) {
        userFilter.semester = semester;
      }
      const dbUsers = await User.find(userFilter)
        .select('name email branch department semester points')
        .limit(50)
        .lean();

      peers = dbUsers.map((u: any) => ({
        userKey: `email:${String(u.email).toLowerCase()}`,
        name: u.name,
        email: u.email,
        handle: makeHandle(u.name, u.branch),
        branch: u.branch || 'CSE',
        semester: u.semester || 3,
        points: u.points || 0,
      }));

      friendships = await Friendship.find({
        $or: [{ requesterKey: userKey }, { recipientKey: userKey }],
      }).lean();
    } else {
      ensureMemorySeedForUser(userKey);
      peers = FALLBACK_PEERS.filter((p) => {
        if (branch && ['CSE', 'DSAI', 'ECE'].includes(branch) && p.branch !== branch) {
          return false;
        }
        if (semester >= 1 && semester <= 8 && p.semester !== semester) {
          return false;
        }
        return true;
      });
      friendships = memoryFriendships.filter(
        (f) => f.requesterKey === userKey || f.recipientKey === userKey
      );
    }

    const filtered = peers
      .filter((p) => p.userKey !== userKey)
      .filter((p) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.handle.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q) ||
          p.branch.toLowerCase().includes(q)
        );
      })
      .map((p) => {
        const rel = friendships.find(
          (f) =>
            (f.requesterKey === userKey && f.recipientKey === p.userKey) ||
            (f.recipientKey === userKey && f.requesterKey === p.userKey)
        );
        let friendStatus: 'none' | 'sent' | 'incoming' | 'friends' = 'none';
        if (rel) {
          if (rel.status === 'accepted') friendStatus = 'friends';
          else if (rel.status === 'pending') {
            friendStatus = rel.requesterKey === userKey ? 'sent' : 'incoming';
          }
        }
        return {
          ...p,
          friendStatus,
          online: isUserOnline(p.userKey),
        };
      });

    res.status(200).json({ success: true, data: filtered });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to search classmates',
      error: error.message,
    });
  }
});

/**
 * GET /api/social/friends?userKey=
 * Returns accepted friends, incoming requests, and sent requests.
 */
router.get('/friends', async (req: Request, res: Response): Promise<void> => {
  try {
    const userKey = String(req.query.userKey || 'guest').trim();
    let list: any[] = [];

    if (isDBConnected()) {
      list = await Friendship.find({
        $or: [{ requesterKey: userKey }, { recipientKey: userKey }],
      })
        .sort({ updatedAt: -1 })
        .lean();
    } else {
      ensureMemorySeedForUser(userKey);
      list = memoryFriendships.filter(
        (f) => f.requesterKey === userKey || f.recipientKey === userKey
      );
    }

    const friends: any[] = [];
    const incomingRequests: any[] = [];
    const sentRequests: any[] = [];

    for (const rel of list) {
      const iAmRequester = rel.requesterKey === userKey;
      const peer = iAmRequester
        ? {
            userKey: rel.recipientKey,
            name: rel.recipientName,
            email: rel.recipientEmail,
            branch: rel.recipientBranch || 'CSE',
            semester: rel.recipientSemester || 3,
          }
        : {
            userKey: rel.requesterKey,
            name: rel.requesterName,
            email: rel.requesterEmail,
            branch: rel.requesterBranch || 'CSE',
            semester: rel.requesterSemester || 3,
          };

      const item = {
        ...peer,
        handle: makeHandle(peer.name, peer.branch),
        online: isUserOnline(peer.userKey),
        requestedAt: rel.createdAt,
      };

      if (rel.status === 'accepted') {
        friends.push(item);
      } else if (rel.status === 'pending') {
        if (iAmRequester) sentRequests.push(item);
        else incomingRequests.push(item);
      }
    }

    res.status(200).json({
      success: true,
      data: { friends, incomingRequests, sentRequests },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to load friends',
      error: error.message,
    });
  }
});

/**
 * POST /api/social/friends/request
 * Send an Instagram-style friend request
 */
router.post('/friends/request', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      userKey,
      requesterName = 'Campus Student',
      requesterEmail = '',
      requesterBranch = 'CSE',
      requesterSemester = 3,
      recipientKey,
      recipientName = 'Classmate',
      recipientEmail = '',
      recipientBranch = 'CSE',
      recipientSemester = 3,
    } = req.body;

    if (!userKey || !recipientKey || userKey === recipientKey) {
      res.status(400).json({ success: false, message: 'Valid userKey and recipientKey required.' });
      return;
    }

    if (isDBConnected()) {
      const existing = await Friendship.findOne({
        $or: [
          { requesterKey: userKey, recipientKey },
          { requesterKey: recipientKey, recipientKey: userKey },
        ],
      });
      if (existing) {
        if (existing.status === 'accepted') {
          res.status(200).json({ success: true, message: 'Already friends!' });
          return;
        }
        existing.status = 'pending';
        existing.requesterKey = userKey;
        existing.requesterName = requesterName;
        existing.recipientKey = recipientKey;
        existing.recipientName = recipientName;
        await existing.save();
      } else {
        await Friendship.create({
          requesterKey: userKey,
          requesterName,
          requesterEmail,
          requesterBranch,
          requesterSemester,
          recipientKey,
          recipientName,
          recipientEmail,
          recipientBranch,
          recipientSemester,
          status: 'pending',
        });
      }
    } else {
      const existing = memoryFriendships.find(
        (f) =>
          (f.requesterKey === userKey && f.recipientKey === recipientKey) ||
          (f.requesterKey === recipientKey && f.recipientKey === userKey)
      );
      if (existing) {
        existing.status = 'pending';
      } else {
        memoryFriendships.unshift({
          _id: `fr-${Date.now()}`,
          requesterKey: userKey,
          requesterName,
          requesterEmail,
          requesterBranch,
          requesterSemester,
          recipientKey,
          recipientName,
          recipientEmail,
          recipientBranch,
          recipientSemester,
          status: 'pending',
          createdAt: new Date().toISOString(),
        });
      }
    }

    ioInstance?.emit('friend:update', { userKey, recipientKey });

    res.status(201).json({
      success: true,
      message: `Friend request sent to ${recipientName}!`,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to send friend request',
      error: error.message,
    });
  }
});

/**
 * PATCH /api/social/friends/respond
 * Accept or decline an incoming friend request
 */
router.patch('/friends/respond', async (req: Request, res: Response): Promise<void> => {
  try {
    const { userKey, requesterKey, action } = req.body;
    if (!userKey || !requesterKey || !['accept', 'decline'].includes(action)) {
      res.status(400).json({ success: false, message: 'Invalid friend response payload.' });
      return;
    }

    const nextStatus = action === 'accept' ? 'accepted' : 'declined';

    if (isDBConnected()) {
      const rel = await Friendship.findOneAndUpdate(
        { requesterKey, recipientKey: userKey },
        { status: nextStatus },
        { new: true }
      );
      if (!rel) {
        res.status(404).json({ success: false, message: 'Friend request not found.' });
        return;
      }
    } else {
      const rel = memoryFriendships.find(
        (f) => f.requesterKey === requesterKey && f.recipientKey === userKey
      );
      if (!rel) {
        res.status(404).json({ success: false, message: 'Friend request not found.' });
        return;
      }
      rel.status = nextStatus;
    }

    ioInstance?.emit('friend:update', { userKey, requesterKey });

    res.status(200).json({
      success: true,
      message: action === 'accept' ? 'Friend request accepted!' : 'Friend request declined.',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to respond to friend request',
      error: error.message,
    });
  }
});

/**
 * GET /api/social/dm/:friendKey?userKey=
 * Load 1-on-1 DM messages and mark incoming messages as read
 */
router.get('/dm/:friendKey', async (req: Request, res: Response): Promise<void> => {
  try {
    const userKey = String(req.query.userKey || 'guest').trim();
    const friendKey = decodeURIComponent(String(req.params.friendKey || '')).trim();
    const threadKey = getDmThreadKey(userKey, friendKey);

    if (isDBConnected()) {
      let thread = await DirectThread.findOne({ threadKey });
      if (!thread) {
        thread = await DirectThread.create({
          threadKey,
          participants: [userKey, friendKey],
          messages: [],
        });
      } else {
        let dirty = false;
        thread.messages.forEach((m: any) => {
          if (m.senderKey !== userKey && !m.readBy.includes(userKey)) {
            m.readBy.push(userKey);
            dirty = true;
          }
        });
        if (dirty) await thread.save();
      }
      res.status(200).json({
        success: true,
        data: {
          threadKey,
          online: isUserOnline(friendKey),
          messages: thread.messages.slice(-100),
        },
      });
      return;
    }

    if (!memoryDMs.has(threadKey)) {
      memoryDMs.set(threadKey, {
        threadKey,
        participants: [userKey, friendKey],
        messages: [
          {
            _id: `dm-seed-${Date.now()}`,
            senderKey: friendKey,
            senderName: friendKey.includes('aarav') ? 'Aarav Sharma' : 'Classmate',
            text: 'Hey! Ready for the upcoming exam? Feel free to drop PYQs or quiz links here.',
            readBy: [friendKey, userKey],
            createdAt: new Date().toISOString(),
          },
        ],
      });
    }
    const thread = memoryDMs.get(threadKey);
    thread.messages.forEach((m: any) => {
      if (m.senderKey !== userKey && !m.readBy.includes(userKey)) {
        m.readBy.push(userKey);
      }
    });

    res.status(200).json({
      success: true,
      data: {
        threadKey,
        online: isUserOnline(friendKey),
        messages: thread.messages.slice(-100),
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to load direct chat',
      error: error.message,
    });
  }
});

/**
 * POST /api/social/dm/:friendKey
 * Send a 1-on-1 DM (supports text + optional PYQ/Quiz attachment)
 */
router.post('/dm/:friendKey', async (req: Request, res: Response): Promise<void> => {
  try {
    const userKey = String(req.body.userKey || '').trim();
    const senderName = String(req.body.senderName || 'Campus Student').trim();
    const text = String(req.body.text || '').trim();
    const attachment: IChatAttachment | undefined = req.body.attachment;
    const friendKey = decodeURIComponent(String(req.params.friendKey || '')).trim();

    if (!userKey || (!text && !attachment)) {
      res.status(400).json({ success: false, message: 'Message text or attachment required.' });
      return;
    }

    const threadKey = getDmThreadKey(userKey, friendKey);
    const msgPayload: any = {
      senderKey: userKey,
      senderName,
      text: text.slice(0, 1000),
      ...(attachment ? { attachment } : {}),
      readBy: [userKey],
      createdAt: new Date(),
    };

    let savedMsg: any;
    if (isDBConnected()) {
      let thread = await DirectThread.findOne({ threadKey });
      if (!thread) {
        thread = await DirectThread.create({
          threadKey,
          participants: [userKey, friendKey],
          messages: [msgPayload],
        });
      } else {
        thread.messages.push(msgPayload);
        if (thread.messages.length > 250) thread.messages = thread.messages.slice(-250);
        await thread.save();
      }
      savedMsg = thread.messages[thread.messages.length - 1];
    } else {
      if (!memoryDMs.has(threadKey)) {
        memoryDMs.set(threadKey, {
          threadKey,
          participants: [userKey, friendKey],
          messages: [],
        });
      }
      const thread = memoryDMs.get(threadKey);
      savedMsg = { _id: `dm-${Date.now()}`, ...msgPayload };
      thread.messages.push(savedMsg);
    }

    ioInstance?.to(`dm:${threadKey}`).emit('message:new', {
      roomType: 'dm',
      roomId: threadKey,
      message: savedMsg,
    });

    res.status(201).json({ success: true, data: savedMsg });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to send direct message',
      error: error.message,
    });
  }
});

/**
 * GET /api/social/groups?userKey=
 * List all WhatsApp-style custom groups
 */
router.get('/groups', async (req: Request, res: Response): Promise<void> => {
  try {
    const userKey = String(req.query.userKey || 'guest').trim();
    const groups = isDBConnected()
      ? await CustomGroup.find({}).sort({ updatedAt: -1 }).lean()
      : memoryGroups;

    const formatted = groups.map((g: any) => {
      const members = g.members || [];
      const approved = members.filter((m: any) => m.status === 'approved');
      const me = members.find((m: any) => m.userKey === userKey);
      const isAdmin = (g.adminIds || []).includes(userKey);
      const lastMsg =
        g.messages && g.messages.length > 0 ? g.messages[g.messages.length - 1] : null;
      return {
        _id: String(g._id),
        name: g.name,
        description: g.description,
        branchTag: g.branchTag || 'ALL',
        semesterTag: g.semesterTag,
        requireApproval: Boolean(g.requireApproval),
        creatorName: g.creatorName,
        adminIds: g.adminIds || [g.creatorKey],
        memberCount: approved.length,
        isAdmin,
        userStatus: me ? me.status : 'not_joined',
        lastMessage: lastMsg
          ? {
              senderName: lastMsg.senderName,
              text: lastMsg.text || (lastMsg.attachment ? `Shared ${lastMsg.attachment.type.toUpperCase()}` : ''),
              createdAt: lastMsg.createdAt,
            }
          : null,
      };
    });

    res.status(200).json({ success: true, data: formatted });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to load custom groups',
      error: error.message,
    });
  }
});

/**
 * POST /api/social/groups
 * Create a new WhatsApp-style custom group (creator is automatically Group Admin)
 */
router.post('/groups', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      name,
      description = '',
      branchTag = 'ALL',
      semesterTag,
      requireApproval = false,
      creatorKey,
      creatorName = 'Campus Student',
      creatorEmail = '',
      creatorBranch = 'CSE',
      creatorSemester = 3,
      initialMembers = [],
    } = req.body;

    if (!name || !creatorKey) {
      res.status(400).json({ success: false, message: 'Group name and creatorKey are required.' });
      return;
    }

    const members: any[] = [
      {
        userKey: creatorKey,
        name: creatorName,
        email: creatorEmail,
        branch: creatorBranch,
        semester: creatorSemester,
        role: 'admin',
        status: 'approved',
        joinedAt: new Date(),
      },
    ];

    if (Array.isArray(initialMembers)) {
      for (const im of initialMembers) {
        if (im?.userKey && im.userKey !== creatorKey) {
          members.push({
            userKey: im.userKey,
            name: im.name || 'Friend',
            email: im.email || '',
            branch: im.branch || 'CSE',
            semester: im.semester || 3,
            role: 'member',
            status: 'approved',
            joinedAt: new Date(),
          });
        }
      }
    }

    const payload = {
      name: String(name).trim().slice(0, 80),
      description: String(description).trim().slice(0, 240),
      branchTag: String(branchTag || 'ALL').toUpperCase(),
      ...(semesterTag ? { semesterTag: Number(semesterTag) } : {}),
      requireApproval: Boolean(requireApproval),
      creatorKey,
      creatorName,
      adminIds: [creatorKey],
      members,
      messages: [
        {
          senderKey: creatorKey,
          senderName: creatorName,
          senderRole: 'admin' as const,
          text: `${creatorName} created group "${String(name).trim()}".`,
          readBy: [creatorKey],
          createdAt: new Date(),
        },
      ],
    };

    let created: any;
    if (isDBConnected()) {
      created = await CustomGroup.create(payload);
    } else {
      created = {
        _id: `group-${Date.now()}`,
        ...payload,
        createdAt: new Date().toISOString(),
      };
      memoryGroups.unshift(created);
    }

    ioInstance?.emit('group:update', { groupId: String(created._id) });
    res.status(201).json({ success: true, data: created });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to create group',
      error: error.message,
    });
  }
});

/**
 * GET /api/social/groups/:groupId?userKey=
 */
router.get('/groups/:groupId', async (req: Request, res: Response): Promise<void> => {
  try {
    const groupId = String(req.params.groupId);
    const userKey = String(req.query.userKey || 'guest').trim();

    const group: any = isDBConnected()
      ? await CustomGroup.findById(groupId).lean()
      : memoryGroups.find((g) => String(g._id) === groupId);

    if (!group) {
      res.status(404).json({ success: false, message: 'Group not found.' });
      return;
    }

    const members = group.members || [];
    const me = members.find((m: any) => m.userKey === userKey);
    const isAdmin = (group.adminIds || []).includes(userKey);
    const isApproved = isAdmin || me?.status === 'approved';
    const approvedMembers = members
      .filter((m: any) => m.status === 'approved')
      .map((m: any) => ({ ...m, online: isUserOnline(m.userKey) }));
    const pendingRequests = isAdmin
      ? members.filter((m: any) => m.status === 'pending')
      : [];

    res.status(200).json({
      success: true,
      data: {
        _id: String(group._id),
        name: group.name,
        description: group.description,
        branchTag: group.branchTag,
        semesterTag: group.semesterTag,
        requireApproval: group.requireApproval,
        creatorKey: group.creatorKey,
        creatorName: group.creatorName,
        adminIds: group.adminIds || [group.creatorKey],
        isAdmin,
        userStatus: isAdmin ? 'approved' : me ? me.status : 'not_joined',
        locked: !isApproved,
        members: approvedMembers,
        pendingRequests,
        messages: isApproved ? (group.messages || []).slice(-100) : [],
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to load group details',
      error: error.message,
    });
  }
});

/**
 * POST /api/social/groups/:groupId/join
 */
router.post('/groups/:groupId/join', async (req: Request, res: Response): Promise<void> => {
  try {
    const groupId = String(req.params.groupId);
    const {
      userKey,
      name = 'Campus Student',
      email = '',
      branch = 'CSE',
      semester = 3,
    } = req.body;

    if (!userKey) {
      res.status(400).json({ success: false, message: 'userKey is required.' });
      return;
    }

    const group: any = isDBConnected()
      ? await CustomGroup.findById(groupId)
      : memoryGroups.find((g) => String(g._id) === groupId);

    if (!group) {
      res.status(404).json({ success: false, message: 'Group not found.' });
      return;
    }

    const nextStatus = group.requireApproval ? 'pending' : 'approved';
    const existing = group.members.find((m: any) => m.userKey === userKey);
    if (existing) {
      if (existing.status !== 'approved') existing.status = nextStatus;
    } else {
      group.members.push({
        userKey,
        name,
        email,
        branch,
        semester,
        role: 'member',
        status: nextStatus,
        joinedAt: new Date(),
      });
    }

    if (nextStatus === 'approved') {
      group.messages.push({
        senderKey: group.creatorKey,
        senderName: group.creatorName,
        senderRole: 'admin',
        text: `${name} joined the group.`,
        readBy: [userKey],
        createdAt: new Date(),
      });
    }

    if (isDBConnected() && typeof group.save === 'function') await group.save();
    ioInstance?.to(`group:${groupId}`).emit('group:update', { groupId });

    res.status(200).json({
      success: true,
      status: nextStatus,
      message:
        nextStatus === 'approved'
          ? `Joined ${group.name}!`
          : `Join request sent to ${group.name} admin.`,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to join group',
      error: error.message,
    });
  }
});

/**
 * PATCH /api/social/groups/:groupId/manage
 * Group Admin controls: add_member, remove_member, make_admin, rename, approve, reject, exit
 */
router.patch('/groups/:groupId/manage', async (req: Request, res: Response): Promise<void> => {
  try {
    const groupId = String(req.params.groupId);
    const { actorKey, action, targetUserKey, targetUser, newName } = req.body;

    const group: any = isDBConnected()
      ? await CustomGroup.findById(groupId)
      : memoryGroups.find((g) => String(g._id) === groupId);

    if (!group) {
      res.status(404).json({ success: false, message: 'Group not found.' });
      return;
    }

    if (action === 'exit') {
      const otherApprovedMembers = (group.members || []).filter(
        (m: any) => m.status === 'approved' && m.userKey !== actorKey
      );
      const isCurrentlyAdmin = (group.adminIds || []).includes(actorKey);
      const remainingAdmins = (group.adminIds || []).filter((id: string) => id !== actorKey);

      if (isCurrentlyAdmin && remainingAdmins.length === 0 && otherApprovedMembers.length > 0) {
        res.status(400).json({
          success: false,
          message:
            'You are the only Group Admin. Please make another member an Admin before exiting the group.',
        });
        return;
      }

      group.members = group.members.filter((m: any) => m.userKey !== actorKey);
      group.adminIds = remainingAdmins;
      const hasRemainingMembers = group.members.some((m: any) => m.status === 'approved' || m.status === 'pending');
      if (!hasRemainingMembers) {
        if (isDBConnected()) {
          await CustomGroup.findByIdAndDelete(groupId);
        }
        const idx = memoryGroups.findIndex((g) => String(g._id) === groupId);
        if (idx >= 0) memoryGroups.splice(idx, 1);
        ioInstance?.emit('group:update', { groupId, deleted: true });
        res.status(200).json({ success: true, message: 'You exited and the empty group was removed.' });
        return;
      }
      if (isDBConnected() && typeof group.save === 'function') await group.save();
      ioInstance?.to(`group:${groupId}`).emit('group:update', { groupId });
      res.status(200).json({ success: true, message: 'You exited the group.' });
      return;
    }

    const isAdmin = (group.adminIds || []).includes(actorKey);
    if (!isAdmin) {
      res.status(403).json({ success: false, message: 'Only Group Admins can perform this action.' });
      return;
    }

    if (action === 'delete_group') {
      const confirmText = String(req.body.confirmText || '').trim().toLowerCase();
      if (confirmText !== 'delete') {
        res.status(400).json({
          success: false,
          message: 'Please type "delete" to confirm group deletion.',
        });
        return;
      }
      if (isDBConnected()) {
        await CustomGroup.findByIdAndDelete(groupId);
      }
      const idx = memoryGroups.findIndex((g) => String(g._id) === groupId);
      if (idx >= 0) memoryGroups.splice(idx, 1);
      ioInstance?.emit('group:update', { groupId, deleted: true });
      res.status(200).json({ success: true, message: 'Group deleted permanently.' });
      return;
    }

    if (action === 'rename' && newName) {
      group.name = String(newName).trim().slice(0, 80);
    } else if (action === 'add_member' && targetUser?.userKey) {
      const exists = group.members.find((m: any) => m.userKey === targetUser.userKey);
      if (!exists) {
        group.members.push({
          userKey: targetUser.userKey,
          name: targetUser.name || 'Friend',
          email: targetUser.email || '',
          branch: targetUser.branch || 'CSE',
          semester: targetUser.semester || 3,
          role: 'member',
          status: 'approved',
          joinedAt: new Date(),
        });
        group.messages.push({
          senderKey: actorKey,
          senderName: group.creatorName,
          senderRole: 'admin',
          text: `${targetUser.name || 'A friend'} was added to the group.`,
          readBy: [actorKey],
          createdAt: new Date(),
        });
      } else {
        exists.status = 'approved';
      }
    } else if (action === 'remove_member' && targetUserKey) {
      group.members = group.members.filter((m: any) => m.userKey !== targetUserKey);
      group.adminIds = (group.adminIds || []).filter((id: string) => id !== targetUserKey);
    } else if (action === 'make_admin' && targetUserKey) {
      if (!(group.adminIds || []).includes(targetUserKey)) {
        group.adminIds = [...(group.adminIds || []), targetUserKey];
      }
      const member = group.members.find((m: any) => m.userKey === targetUserKey);
      if (member) {
        member.role = 'admin';
        group.messages.push({
          senderKey: actorKey,
          senderName: group.creatorName,
          senderRole: 'admin',
          text: `${member.name} is now a Group Admin.`,
          readBy: [actorKey],
          createdAt: new Date(),
        });
      }
    } else if (action === 'approve' && targetUserKey) {
      const member = group.members.find((m: any) => m.userKey === targetUserKey);
      if (member) member.status = 'approved';
    } else if (action === 'reject' && targetUserKey) {
      const member = group.members.find((m: any) => m.userKey === targetUserKey);
      if (member) member.status = 'rejected';
    }

    if (isDBConnected() && typeof group.save === 'function') await group.save();
    ioInstance?.to(`group:${groupId}`).emit('group:update', { groupId });

    res.status(200).json({ success: true, message: 'Group updated!' });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to update group',
      error: error.message,
    });
  }
});

/**
 * POST /api/social/groups/:groupId/messages
 */
router.post('/groups/:groupId/messages', async (req: Request, res: Response): Promise<void> => {
  try {
    const groupId = String(req.params.groupId);
    const { userKey, senderName = 'Campus Student', text = '', attachment } = req.body;

    if (!userKey || (!String(text).trim() && !attachment)) {
      res.status(400).json({ success: false, message: 'Message text or attachment required.' });
      return;
    }

    const group: any = isDBConnected()
      ? await CustomGroup.findById(groupId)
      : memoryGroups.find((g) => String(g._id) === groupId);

    if (!group) {
      res.status(404).json({ success: false, message: 'Group not found.' });
      return;
    }

    const isAdmin = (group.adminIds || []).includes(userKey);
    const me = group.members.find((m: any) => m.userKey === userKey);
    if (!isAdmin && me?.status !== 'approved') {
      res.status(403).json({ success: false, message: 'Join the group to send messages.' });
      return;
    }

    const msgPayload: any = {
      senderKey: userKey,
      senderName,
      senderRole: isAdmin ? 'admin' : 'member',
      text: String(text).trim().slice(0, 1000),
      ...(attachment ? { attachment } : {}),
      readBy: [userKey],
      createdAt: new Date(),
    };

    group.messages.push(msgPayload);
    if (group.messages.length > 250) group.messages = group.messages.slice(-250);
    if (isDBConnected() && typeof group.save === 'function') await group.save();

    const savedMsg = group.messages[group.messages.length - 1];
    ioInstance?.to(`group:${groupId}`).emit('message:new', {
      roomType: 'group',
      roomId: groupId,
      message: savedMsg,
    });

    res.status(201).json({ success: true, data: savedMsg });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to send group message',
      error: error.message,
    });
  }
});

/**
 * DELETE /api/social/groups/:groupId
 * Group Admin permanently deletes a group after typing "delete" to confirm.
 */
router.delete('/groups/:groupId', async (req: Request, res: Response): Promise<void> => {
  try {
    const groupId = String(req.params.groupId);
    const actorKey = String(req.body?.actorKey || req.query.actorKey || '').trim();
    const confirmText = String(req.body?.confirmText || '').trim().toLowerCase();

    if (confirmText !== 'delete') {
      res.status(400).json({
        success: false,
        message: 'Please type "delete" to confirm group deletion.',
      });
      return;
    }

    if (isDBConnected()) {
      const group: any = await CustomGroup.findById(groupId);
      if (!group) {
        res.status(404).json({ success: false, message: 'Group not found.' });
        return;
      }
      const isAdmin = (group.adminIds || []).includes(actorKey);
      if (!isAdmin) {
        res.status(403).json({
          success: false,
          message: 'Only Group Admins can delete this group.',
        });
        return;
      }
      await CustomGroup.findByIdAndDelete(groupId);
    } else {
      const idx = memoryGroups.findIndex((g) => String(g._id) === groupId);
      if (idx < 0) {
        res.status(404).json({ success: false, message: 'Group not found.' });
        return;
      }
      const group = memoryGroups[idx];
      const isAdmin = (group.adminIds || []).includes(actorKey);
      if (!isAdmin) {
        res.status(403).json({
          success: false,
          message: 'Only Group Admins can delete this group.',
        });
        return;
      }
      memoryGroups.splice(idx, 1);
    }

    ioInstance?.emit('group:update', { groupId, deleted: true });
    res.status(200).json({ success: true, message: 'Group deleted permanently.' });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete group',
      error: error.message,
    });
  }
});

// Active 1-on-1 WebRTC voice calls (callId -> { callerKey, calleeKey })
const activeVoiceCalls = new Map<string, { callerKey: string; calleeKey: string }>();

function emitToUserSockets(
  io: SocketIOServer,
  onlineUsers: Map<string, Set<string>>,
  targetUserKey: string,
  event: string,
  payload: Record<string, any>
): boolean {
  const sockets = onlineUsers.get(targetUserKey);
  if (!sockets || sockets.size === 0) return false;
  for (const sid of sockets) {
    io.to(sid).emit(event, payload);
  }
  return true;
}

function isUserInCall(userKey: string): boolean {
  for (const call of activeVoiceCalls.values()) {
    if (call.callerKey === userKey || call.calleeKey === userKey) return true;
  }
  return false;
}

export function registerVoiceCallHandlers(
  io: SocketIOServer,
  socket: Socket,
  userKey: string,
  onlineUsers: Map<string, Set<string>>
): void {
  socket.on(
    'call:initiate',
    (payload: { toUserKey?: string; callerName?: string; callerEmail?: string }) => {
      const toUserKey = String(payload?.toUserKey || '').trim();
      if (!userKey || !toUserKey || toUserKey === userKey) {
        socket.emit('call:unavailable', { reason: 'Invalid call recipient.' });
        return;
      }

      if (isUserInCall(userKey)) {
        socket.emit('call:unavailable', { reason: 'You are already on another call.' });
        return;
      }

      if (isUserInCall(toUserKey)) {
        socket.emit('call:unavailable', { reason: 'Friend is busy on another call.' });
        return;
      }

      const targetSockets = onlineUsers.get(toUserKey);
      if (!targetSockets || targetSockets.size === 0) {
        socket.emit('call:unavailable', { reason: 'Friend is offline or not in the app.' });
        return;
      }

      const callId = `call-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      activeVoiceCalls.set(callId, { callerKey: userKey, calleeKey: toUserKey });

      emitToUserSockets(io, onlineUsers, toUserKey, 'call:incoming', {
        callId,
        fromUserKey: userKey,
        callerName: String(payload?.callerName || 'Classmate'),
        callerEmail: String(payload?.callerEmail || ''),
      });
      socket.emit('call:ringing', { callId, toUserKey });
    }
  );

  socket.on('call:accept', (payload: { callId?: string; toUserKey?: string }) => {
    const callId = String(payload?.callId || '');
    const toUserKey = String(payload?.toUserKey || '').trim();
    if (!callId || !toUserKey) return;
    emitToUserSockets(io, onlineUsers, toUserKey, 'call:accepted', {
      callId,
      fromUserKey: userKey,
    });
  });

  socket.on('call:reject', (payload: { callId?: string; toUserKey?: string; reason?: string }) => {
    const callId = String(payload?.callId || '');
    const toUserKey = String(payload?.toUserKey || '').trim();
    if (callId) activeVoiceCalls.delete(callId);
    if (toUserKey) {
      emitToUserSockets(io, onlineUsers, toUserKey, 'call:rejected', {
        callId,
        fromUserKey: userKey,
        reason: payload?.reason || 'Declined',
      });
    }
  });

  socket.on('call:offer', (payload: { callId?: string; toUserKey?: string; sdp?: any }) => {
    const toUserKey = String(payload?.toUserKey || '').trim();
    if (!toUserKey || !payload?.sdp) return;
    emitToUserSockets(io, onlineUsers, toUserKey, 'call:offer', {
      callId: payload.callId,
      fromUserKey: userKey,
      sdp: payload.sdp,
    });
  });

  socket.on('call:answer', (payload: { callId?: string; toUserKey?: string; sdp?: any }) => {
    const toUserKey = String(payload?.toUserKey || '').trim();
    if (!toUserKey || !payload?.sdp) return;
    emitToUserSockets(io, onlineUsers, toUserKey, 'call:answer', {
      callId: payload.callId,
      fromUserKey: userKey,
      sdp: payload.sdp,
    });
  });

  socket.on('call:ice-candidate', (payload: { callId?: string; toUserKey?: string; candidate?: any }) => {
    const toUserKey = String(payload?.toUserKey || '').trim();
    if (!toUserKey || !payload?.candidate) return;
    emitToUserSockets(io, onlineUsers, toUserKey, 'call:ice-candidate', {
      callId: payload.callId,
      fromUserKey: userKey,
      candidate: payload.candidate,
    });
  });

  socket.on('call:end', (payload: { callId?: string; toUserKey?: string; durationSeconds?: number }) => {
    const callId = String(payload?.callId || '');
    const toUserKey = String(payload?.toUserKey || '').trim();
    if (callId) activeVoiceCalls.delete(callId);
    if (toUserKey) {
      emitToUserSockets(io, onlineUsers, toUserKey, 'call:ended', {
        callId,
        fromUserKey: userKey,
        durationSeconds: Number(payload?.durationSeconds || 0),
      });
    }
  });

  socket.on('disconnect', () => {
    if (!userKey) return;
    // Wait a tick for server.ts disconnect handler to update onlineUsers
    setTimeout(() => {
      if (isUserOnline(userKey)) return;
      for (const [cid, call] of activeVoiceCalls.entries()) {
        if (call.callerKey === userKey || call.calleeKey === userKey) {
          const peerKey = call.callerKey === userKey ? call.calleeKey : call.callerKey;
          activeVoiceCalls.delete(cid);
          emitToUserSockets(io, onlineUsers, peerKey, 'call:ended', {
            callId: cid,
            fromUserKey: userKey,
            reason: 'disconnected',
          });
        }
      }
    }, 50);
  });
}

export default router;
