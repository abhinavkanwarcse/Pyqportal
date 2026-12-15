import { Router, Request, Response } from 'express';
import { isDBConnected } from '../config/db.js';
import { MentorProfile, MentorshipSession } from '../models/Mentorship.js';
import { Friendship, DirectThread } from '../models/SocialGraph.js';
import { User } from '../models/User.js';

const router = Router();

const FALLBACK_MENTORS = [
  {
    _id: 'mentor-siddharth',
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
    _id: 'mentor-aarav',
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
    _id: 'mentor-ananya',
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
    _id: 'mentor-vikram',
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
    _id: 'mentor-rohan',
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
    _id: 'mentor-priya',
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

const memoryMentors: any[] = [...FALLBACK_MENTORS];
const memorySessions: any[] = [];
const memoryNotifications: Array<{ userKey: string; title: string; message: string; createdAt: string }> = [];

async function linkStudyCircleDm(
  mentorKey: string,
  mentorName: string,
  mentorEmail: string,
  mentorBranch: string,
  menteeKey: string,
  menteeName: string,
  menteeEmail: string,
  topic: string,
  slot: string
): Promise<string> {
  const threadKey = [mentorKey, menteeKey].sort().join('::');

  if (isDBConnected()) {
    await Friendship.findOneAndUpdate(
      {
        $or: [
          { requesterKey: mentorKey, recipientKey: menteeKey },
          { requesterKey: menteeKey, recipientKey: mentorKey },
        ],
      },
      {
        $set: {
          requesterKey: mentorKey,
          requesterName: mentorName,
          requesterEmail: mentorEmail,
          requesterBranch: mentorBranch,
          requesterSemester: 5,
          recipientKey: menteeKey,
          recipientName: menteeName,
          recipientEmail: menteeEmail,
          recipientBranch: 'CSE',
          recipientSemester: 3,
          status: 'accepted',
        },
      },
      { upsert: true, new: true }
    );

    let thread = await DirectThread.findOne({ threadKey });
    if (!thread) {
      thread = await DirectThread.create({
        threadKey,
        participants: [mentorKey, menteeKey],
        messages: [
          {
            senderKey: mentorKey,
            senderName: mentorName,
            text: `1-on-1 Mentorship Session confirmed for ${slot}! Topic: "${topic}". Feel free to share your PYQ or doubts here.`,
            readBy: [mentorKey],
            createdAt: new Date(),
          },
        ],
      });
    } else {
      thread.messages.push({
        senderKey: mentorKey,
        senderName: mentorName,
        text: `Mentorship Session accepted for ${slot}! Topic: "${topic}".`,
        readBy: [mentorKey],
        createdAt: new Date(),
      });
      await thread.save();
    }
  }

  return threadKey;
}

/**
 * GET /api/mentors?userKey=&branch=&focusArea=&q=
 */
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const userKey = String(req.query.userKey || 'guest').trim();
    const branch = String(req.query.branch || '').toUpperCase().trim();
    const focusArea = String(req.query.focusArea || '').trim();
    const q = String(req.query.q || '').toLowerCase().trim();

    let allMentors: any[] = [];
    let myMentorProfile: any = null;
    let myMenteeSessions: any[] = [];
    let incomingMentorRequests: any[] = [];

    if (isDBConnected()) {
      allMentors = await MentorProfile.find({ isActive: true })
        .sort({ totalSessionsHelped: -1, rating: -1 })
        .lean();
      myMentorProfile = await MentorProfile.findOne({ userKey }).lean();
      myMenteeSessions = await MentorshipSession.find({ menteeKey: userKey })
        .sort({ createdAt: -1 })
        .lean();
      incomingMentorRequests = await MentorshipSession.find({ mentorKey: userKey })
        .sort({ createdAt: -1 })
        .lean();
    } else {
      allMentors = memoryMentors.filter((m) => m.isActive !== false);
      myMentorProfile = memoryMentors.find((m) => m.userKey === userKey) || null;
      myMenteeSessions = memorySessions.filter((s) => s.menteeKey === userKey);
      incomingMentorRequests = memorySessions.filter((s) => s.mentorKey === userKey);
    }

    const filtered = allMentors.filter((m) => {
      if (branch && ['CSE', 'DSAI', 'ECE'].includes(branch) && m.branch !== branch) return false;
      if (focusArea && !(m.focusAreas || []).includes(focusArea)) return false;
      if (q) {
        const hay = `${m.name} ${m.bio} ${(m.expertiseTags || []).join(' ')} ${m.branch}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    res.status(200).json({
      success: true,
      data: {
        mentors: filtered,
        myMentorProfile,
        myMenteeSessions,
        incomingMentorRequests,
        notifications: memoryNotifications.filter((n) => n.userKey === userKey),
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to load peer mentors',
      error: error.message,
    });
  }
});

/**
 * POST /api/mentors/apply
 * Become a Mentor application / toggle flow (>= 50 pts or @iiitnr.edu.in senior)
 */
router.post('/apply', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      userKey,
      name = 'IIIT-NR Senior',
      email = '',
      branch = 'CSE',
      semester = 5,
      cgpaOrRankBadge = 'Verified IIIT-NR Senior',
      focusAreas = ['Core Theory & Labs'],
      expertiseTags = [],
      bio = '',
      availableSlots = ['Today 6:30 PM', 'Tomorrow 5:00 PM'],
      isActive = true,
    } = req.body;

    if (!userKey) {
      res.status(400).json({ success: false, message: 'userKey is required.' });
      return;
    }

    let isVerified = String(email).toLowerCase().endsWith('@iiitnr.edu.in') || Number(semester) >= 3;
    let userId: any;
    if (isDBConnected() && email) {
      const user = await User.findOne({ email: String(email).toLowerCase().trim() }).lean();
      if (user) {
        userId = user._id;
        if ((user.points || 0) >= 50 || user.role === 'admin') isVerified = true;
      }
    }

    const payload = {
      userKey: String(userKey).trim(),
      ...(userId ? { userId } : {}),
      name: String(name).trim() || 'IIIT-NR Senior',
      email: String(email).toLowerCase().trim(),
      branch: ['DSAI', 'ECE'].includes(String(branch).toUpperCase())
        ? (String(branch).toUpperCase() as 'DSAI' | 'ECE')
        : 'CSE',
      semester: Math.min(8, Math.max(1, Number(semester) || 5)),
      cgpaOrRankBadge: String(cgpaOrRankBadge).trim() || 'Verified IIIT-NR Senior',
      focusAreas: Array.isArray(focusAreas) && focusAreas.length > 0 ? focusAreas : ['Core Theory & Labs'],
      expertiseTags: Array.isArray(expertiseTags)
        ? expertiseTags
        : String(expertiseTags)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean),
      bio: String(bio).trim().slice(0, 400),
      availableSlots: Array.isArray(availableSlots)
        ? availableSlots
        : String(availableSlots)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
      isVerifiedMentor: isVerified,
      isActive: Boolean(isActive),
    };

    if (isDBConnected()) {
      const profile = await MentorProfile.findOneAndUpdate(
        { userKey: payload.userKey },
        { $set: payload },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      ).lean();
      res.status(200).json({ success: true, data: profile });
      return;
    }

    const idx = memoryMentors.findIndex((m) => m.userKey === payload.userKey);
    if (idx >= 0) {
      memoryMentors[idx] = { ...memoryMentors[idx], ...payload };
      res.status(200).json({ success: true, data: memoryMentors[idx] });
    } else {
      const created = {
        _id: `mentor-${Date.now()}`,
        ...payload,
        rating: 5.0,
        totalSessionsHelped: 0,
        verifiedAnswersCount: 0,
      };
      memoryMentors.unshift(created);
      res.status(201).json({ success: true, data: created });
    }
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to save mentor profile',
      error: error.message,
    });
  }
});

/**
 * POST /api/mentors/book
 * Books a 15-min 1-on-1 session & notifies the mentor
 */
router.post('/book', async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      userKey = 'guest',
      studentName = 'Campus Student',
      studentEmail = '',
      mentorId,
      topic,
      preferredSlot,
      notes = '',
    } = req.body;

    if (!mentorId || !topic || !preferredSlot) {
      res.status(400).json({
        success: false,
        message: 'mentorId, topic, and preferredSlot are required.',
      });
      return;
    }

    const mentor: any = isDBConnected()
      ? await MentorProfile.findById(mentorId).lean()
      : memoryMentors.find((m) => String(m._id) === String(mentorId));

    if (!mentor) {
      res.status(404).json({ success: false, message: 'Mentor profile not found.' });
      return;
    }

    const payload = {
      mentorId: String(mentor._id),
      mentorKey: mentor.userKey,
      mentorName: mentor.name,
      mentorEmail: mentor.email || '',
      mentorBranch: mentor.branch,
      menteeKey: String(userKey).trim(),
      menteeName: String(studentName).trim() || 'Campus Student',
      menteeEmail: String(studentEmail).trim(),
      topic: String(topic).trim().slice(0, 300),
      preferredSlot: String(preferredSlot).trim(),
      status: 'pending' as const,
      meetingLinkOrChatRoomId: '',
      notes: String(notes).trim().slice(0, 500),
    };

    memoryNotifications.unshift({
      userKey: mentor.userKey,
      title: 'New 1-on-1 Mentorship Request',
      message: `${payload.menteeName} requested a 15-min session (${payload.preferredSlot}): "${payload.topic}"`,
      createdAt: new Date().toISOString(),
    });

    if (isDBConnected()) {
      const created = await MentorshipSession.create(payload);
      res.status(201).json({ success: true, data: created });
      return;
    }

    const fallback = {
      _id: `session-${Date.now()}`,
      ...payload,
      createdAt: new Date().toISOString(),
    };
    memorySessions.unshift(fallback);
    res.status(201).json({ success: true, data: fallback });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to book mentorship session',
      error: error.message,
    });
  }
});

/**
 * PATCH /api/mentors/sessions/:id/status
 * Mentor accepts (auto-links Study Circle 1-on-1 DM room), completes, or declines session
 */
router.patch('/sessions/:id/status', async (req: Request, res: Response): Promise<void> => {
  try {
    const id = String(req.params.id);
    const status = String(req.body?.status || '').toLowerCase().trim();
    if (!['accepted', 'completed', 'declined'].includes(status)) {
      res.status(400).json({ success: false, message: 'Invalid status.' });
      return;
    }

    let session: any = isDBConnected()
      ? await MentorshipSession.findById(id)
      : memorySessions.find((s) => String(s._id) === id);

    if (!session) {
      res.status(404).json({ success: false, message: 'Session not found.' });
      return;
    }

    session.status = status;

    if (status === 'accepted') {
      const roomId = await linkStudyCircleDm(
        session.mentorKey,
        session.mentorName,
        session.mentorEmail || '',
        session.mentorBranch || 'CSE',
        session.menteeKey,
        session.menteeName,
        session.menteeEmail || '',
        session.topic,
        session.preferredSlot
      );
      session.meetingLinkOrChatRoomId = roomId;
    } else if (status === 'completed') {
      if (isDBConnected()) {
        await MentorProfile.findByIdAndUpdate(session.mentorId, {
          $inc: { totalSessionsHelped: 1 },
        });
      } else {
        const m = memoryMentors.find((item) => String(item._id) === String(session.mentorId));
        if (m) m.totalSessionsHelped = (m.totalSessionsHelped || 0) + 1;
      }
    }

    if (isDBConnected() && typeof session.save === 'function') {
      await session.save();
    }

    res.status(200).json({ success: true, data: session });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: 'Failed to update session status',
      error: error.message,
    });
  }
});

export default router;
