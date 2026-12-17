import React, { useCallback, useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import {
  Users,
  ShieldCheck,
  Lock,
  Clock,
  Send,
  Check,
  CheckCheck,
  X,
  UserPlus,
  LogOut,
  RefreshCw,
  MessageCircle,
  UserCheck,
  Sparkles,
  KeyRound,
  Cpu,
  BrainCircuit,
  Radio,
  Search,
  Plus,
  Paperclip,
  FileText,
  Gamepad2,
  Upload,
  Loader2,
  ExternalLink,
  Info,
  Crown,
  Trash2,
  Edit3,
  Phone,
} from 'lucide-react';
import { VoiceCallModal, ActiveVoiceCallState } from './VoiceCallModal.js';
import { useVisualViewportOffset } from '../hooks/useVisualViewportOffset.js';
import {
  BranchPendingRequestItem,
  ChatAttachment,
  CustomGroupDetail,
  CustomGroupSummary,
  DirectMessageDoc,
  PeerProfile,
  ResourceDoc,
  SocialCircleDetail,
  SocialCircleSummary,
  UserDoc,
} from '../types.js';
import {
  createCustomGroup,
  deleteCustomGroup,
  DEFAULT_ADMIN_KEY,
  getActiveUserKey,
  getBranchPendingRequests,
  getCustomGroupDetail,
  getCustomGroups,
  getDirectMessages,
  getFriendsData,
  getSocialCircleDetail,
  getSocialCircles,
  joinCustomGroup,
  leaveOrCancelSocialCircle,
  manageCustomGroup,
  requestJoinSocialCircle,
  respondFriendRequest,
  reviewSocialCircleRequest,
  searchPeers,
  sendCustomGroupMessage,
  sendDirectMessage,
  sendFriendRequest,
  sendSocialCircleMessage,
  SOCKET_SERVER_URL,
  uploadChatAttachment,
} from '../services/api.js';
import { dispatchMobileNotification } from '../services/mobileNotifications.js';

type CircleBranch = 'CSE' | 'DSAI' | 'ECE';
type HubMode = 'friends_dm' | 'custom_groups' | 'discover' | 'branch_circles';

interface SocialCircleViewProps {
  currentUser?: UserDoc | null;
  userRole?: 'student' | 'admin' | null;
  adminKey?: string;
  initialBranch?: string;
  initialSemester?: string;
  resources?: ResourceDoc[];
  onOpenAdminLogin?: () => void;
  onStartQuiz?: (resource: ResourceDoc) => void;
}

const BRANCH_META: Record<
  CircleBranch,
  { label: string; icon: React.FC<{ className?: string }> }
> = {
  CSE: { label: 'CSE', icon: Cpu },
  DSAI: { label: 'DSAI', icon: BrainCircuit },
  ECE: { label: 'ECE', icon: Radio },
};

export const SocialCircleView: React.FC<SocialCircleViewProps> = ({
  currentUser,
  userRole,
  adminKey,
  initialBranch,
  initialSemester,
  resources = [],
  onOpenAdminLogin,
  onStartQuiz,
}) => {
  const myUserKey = getActiveUserKey();
  const myName = currentUser?.name || 'Campus Student';
  const myEmail = currentUser?.email || '';
  const myBranch: CircleBranch =
    initialBranch === 'DSAI' || initialBranch === 'ECE' ? initialBranch : 'CSE';
  const mySemester =
    initialSemester && Number(initialSemester) >= 1 && Number(initialSemester) <= 8
      ? Number(initialSemester)
      : currentUser?.semester || 3;

  const [hubMode, setHubMode] = useState<HubMode>('friends_dm');
  const keyboardOffset = useVisualViewportOffset();
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  // Socket.io real-time state
  const socketRef = useRef<Socket | null>(null);
  const [typingLabel, setTypingLabel] = useState<string | null>(null);
  const typingTimeoutRef = useRef<number | null>(null);

  // ---------------------------------------------------------------------------
  // 1. Instagram Friend Discovery + Friends & 1-on-1 DMs
  // ---------------------------------------------------------------------------
  const [friends, setFriends] = useState<PeerProfile[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<PeerProfile[]>([]);
  const [selectedFriend, setSelectedFriend] = useState<PeerProfile | null>(null);
  const [dmMessages, setDmMessages] = useState<DirectMessageDoc[]>([]);
  const [dmThreadKey, setDmThreadKey] = useState<string>('');
  const [dmOnline, setDmOnline] = useState<boolean>(false);
  const [dmText, setDmText] = useState<string>('');
  const [dmSending, setDmSending] = useState<boolean>(false);

  const [peerQuery, setPeerQuery] = useState('');
  const [peerBranchFilter, setPeerBranchFilter] = useState('');
  const [peerSemFilter, setPeerSemFilter] = useState('');
  const [discoveredPeers, setDiscoveredPeers] = useState<PeerProfile[]>([]);
  const [loadingPeers, setLoadingPeers] = useState(false);

  // ---------------------------------------------------------------------------
  // 2. WhatsApp Custom Groups & Admin Controls
  // ---------------------------------------------------------------------------
  const [customGroups, setCustomGroups] = useState<CustomGroupSummary[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [groupDetail, setGroupDetail] = useState<CustomGroupDetail | null>(null);
  const [groupMsgText, setGroupMsgText] = useState('');
  const [showNewGroupModal, setShowNewGroupModal] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDesc, setNewGroupDesc] = useState('');
  const [newGroupBranch, setNewGroupBranch] = useState('ALL');
  const [newGroupRequireApproval, setNewGroupRequireApproval] = useState(false);
  const [newGroupSelectedFriends, setNewGroupSelectedFriends] = useState<string[]>([]);
  const [showGroupInfoSheet, setShowGroupInfoSheet] = useState(false);
  const [renameDraft, setRenameDraft] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState('');

  // In-chat PYQ / AI Quiz / Local File Attachment Picker
  const [attachPickerTarget, setAttachPickerTarget] = useState<'dm' | 'group' | null>(null);
  const [attachType, setAttachType] = useState<'pyq' | 'quiz' | 'file'>('pyq');
  const [attachSearch, setAttachSearch] = useState('');
  const [uploadingLocalFile, setUploadingLocalFile] = useState(false);

  // ---------------------------------------------------------------------------
  // 3. Branch Circles (Branch x Semester with Branch Admin Approval)
  // ---------------------------------------------------------------------------
  const [branch, setBranch] = useState<CircleBranch>(myBranch);
  const [semester, setSemester] = useState<number>(mySemester);
  const [circles, setCircles] = useState<SocialCircleSummary[]>([]);
  const [branchAdminInfo, setBranchAdminInfo] = useState<{
    name: string;
    email: string;
    subtitle: string;
  } | null>(null);
  const [isBranchAdmin, setIsBranchAdmin] = useState(false);
  const [circleDetail, setCircleDetail] = useState<SocialCircleDetail | null>(null);
  const [pendingQueue, setPendingQueue] = useState<BranchPendingRequestItem[]>([]);
  const [circleTab, setCircleTab] = useState<'chat' | 'members' | 'requests'>('chat');
  const [introNote, setIntroNote] = useState('');
  const [circleMsgText, setCircleMsgText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [customAdminKey, setCustomAdminKey] = useState<string>(adminKey || '');
  const [showAdminUnlockBar, setShowAdminUnlockBar] = useState(false);
  const [adminInput, setAdminInput] = useState('');

  const [activeVoiceCall, setActiveVoiceCall] = useState<ActiveVoiceCallState | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  const effectiveAdminKey =
    customAdminKey || (userRole === 'admin' ? adminKey || DEFAULT_ADMIN_KEY : undefined);
  const authOptions = { adminKey: effectiveAdminKey, userEmail: myEmail };

  // Load Friends & Custom Groups
  const refreshFriends = useCallback(async () => {
    try {
      const data = await getFriendsData();
      setFriends(data.friends);
      setIncomingRequests(data.incomingRequests);
      if (!selectedFriend && data.friends.length > 0) {
        setSelectedFriend(data.friends[0]);
      }
    } catch {
      // ignore
    }
  }, [selectedFriend]);

  const refreshPeers = useCallback(async () => {
    setLoadingPeers(true);
    try {
      const list = await searchPeers({
        q: peerQuery,
        branch: peerBranchFilter,
        semester: peerSemFilter,
      });
      setDiscoveredPeers(list);
    } catch {
      // ignore
    } finally {
      setLoadingPeers(false);
    }
  }, [peerQuery, peerBranchFilter, peerSemFilter]);

  const refreshCustomGroups = useCallback(async () => {
    try {
      const list = await getCustomGroups();
      setCustomGroups(list);
      if (!selectedGroupId && list.length > 0) {
        setSelectedGroupId(list[0]._id);
      }
    } catch {
      // ignore
    }
  }, [selectedGroupId]);

  const loadSelectedGroup = useCallback(async () => {
    if (!selectedGroupId) return;
    try {
      const detail = await getCustomGroupDetail(selectedGroupId);
      setGroupDetail(detail);
      setRenameDraft(detail.name);
    } catch {
      setGroupDetail(null);
      setSelectedGroupId(null);
      setShowGroupInfoSheet(false);
    }
  }, [selectedGroupId]);

  const loadSelectedDm = useCallback(async () => {
    if (!selectedFriend) return;
    try {
      const data = await getDirectMessages(selectedFriend.userKey);
      setDmMessages(data.messages);
      setDmThreadKey(data.threadKey);
      setDmOnline(data.online);
    } catch {
      // ignore
    }
  }, [selectedFriend]);

  // Branch circles loaders
  const loadCirclesList = useCallback(async () => {
    try {
      const res = await getSocialCircles(branch, authOptions);
      setCircles(res.circles);
      setIsBranchAdmin(res.isBranchAdmin);
      setBranchAdminInfo(res.branchAdmin);
      if (res.isBranchAdmin) {
        const pending = await getBranchPendingRequests(branch, authOptions).catch(() => []);
        setPendingQueue(pending);
      } else {
        setPendingQueue([]);
      }
    } catch {
      // ignore
    }
  }, [branch, effectiveAdminKey, myEmail]);

  const loadActiveCircleDetail = useCallback(async () => {
    try {
      const data = await getSocialCircleDetail(branch, semester, authOptions);
      setCircleDetail(data);
    } catch {
      // ignore
    }
  }, [branch, semester, effectiveAdminKey, myEmail]);

  // Initial loads + periodic refresh for incoming friend requests
  useEffect(() => {
    void refreshFriends();
    void refreshCustomGroups();
    void refreshPeers();
    const interval = window.setInterval(() => {
      void refreshFriends();
    }, 15000);
    const onFocus = () => {
      void refreshFriends();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  useEffect(() => {
    void refreshPeers();
  }, [refreshPeers]);

  useEffect(() => {
    void loadSelectedDm();
  }, [loadSelectedDm]);

  useEffect(() => {
    void loadSelectedGroup();
  }, [loadSelectedGroup]);

  useEffect(() => {
    void loadCirclesList();
    void loadActiveCircleDetail();
  }, [loadCirclesList, loadActiveCircleDetail]);

  // Socket.io connection + automatic HTTP polling fallback
  useEffect(() => {
    const socket = io(SOCKET_SERVER_URL, {
      auth: { userKey: myUserKey },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });
    socketRef.current = socket;

    socket.on('message:new', (payload: { roomType: string; roomId: string; senderName?: string; preview?: string }) => {
      if (payload.roomType === 'dm') void loadSelectedDm();
      if (payload.roomType === 'group') {
        void loadSelectedGroup();
        void refreshCustomGroups();
      }
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        void dispatchMobileNotification({
          id: `chat-${payload.roomId}-${Date.now()}`,
          title: payload.senderName ? `New message from ${payload.senderName}` : 'New Study Circle Message',
          body: payload.preview || 'Open AcademiaPYQ to view your new message.',
          dedupe: false,
        });
      }
    });

    socket.on('friend:update', () => {
      void refreshFriends();
      void refreshPeers();
    });

    socket.on('group:update', (payload?: { groupId?: string; deleted?: boolean }) => {
      if (payload?.deleted && payload?.groupId && payload.groupId === selectedGroupId) {
        setSelectedGroupId(null);
        setGroupDetail(null);
        setShowGroupInfoSheet(false);
      }
      void refreshCustomGroups();
      if (!payload?.deleted) {
        void loadSelectedGroup();
      }
    });

    socket.on(
      'typing:update',
      ({ senderName, isTyping }: { roomName: string; senderName: string; isTyping: boolean }) => {
        setTypingLabel(isTyping ? `${senderName} is typing...` : null);
      }
    );

    socket.on(
      'call:incoming',
      (payload: {
        callId: string;
        fromUserKey: string;
        callerName: string;
        callerEmail?: string;
      }) => {
        setActiveVoiceCall((prev) =>
          prev
            ? prev
            : {
                mode: 'incoming',
                callId: payload.callId,
                peerKey: payload.fromUserKey,
                peerName: payload.callerName,
                peerEmail: payload.callerEmail,
              }
        );
        if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
          void dispatchMobileNotification({
            id: `call-${payload.callId}`,
            title: 'Incoming Voice Call',
            body: `${payload.callerName} is calling you on AcademiaPYQ`,
            dedupe: true,
          });
        }
      }
    );

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [myUserKey]);

  // Join active Socket.io rooms
  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;
    if (dmThreadKey) socket.emit('room:join', `dm:${dmThreadKey}`);
    if (selectedGroupId) socket.emit('room:join', `group:${selectedGroupId}`);
    return () => {
      if (dmThreadKey) socket.emit('room:leave', `dm:${dmThreadKey}`);
      if (selectedGroupId) socket.emit('room:leave', `group:${selectedGroupId}`);
    };
  }, [dmThreadKey, selectedGroupId]);

  // HTTP polling fallback every 4.5s
  useEffect(() => {
    const id = window.setInterval(() => {
      if (hubMode === 'friends_dm' && selectedFriend) void loadSelectedDm();
      if (hubMode === 'custom_groups' && selectedGroupId) void loadSelectedGroup();
      if (hubMode === 'branch_circles' && !circleDetail?.locked) void loadActiveCircleDetail();
    }, 4500);
    return () => window.clearInterval(id);
  }, [
    hubMode,
    selectedFriend,
    selectedGroupId,
    circleDetail?.locked,
    loadSelectedDm,
    loadSelectedGroup,
    loadActiveCircleDetail,
  ]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [dmMessages.length, groupDetail?.messages?.length, circleDetail?.messages?.length]);

  const emitTyping = (roomName: string) => {
    const socket = socketRef.current;
    if (!socket || !roomName) return;
    socket.emit('typing:start', { roomName, senderName: myName });
    if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = window.setTimeout(() => {
      socket.emit('typing:stop', { roomName, senderName: myName });
    }, 1500);
  };

  // Handlers: Friends & DMs
  const handleSendFriendRequest = async (peer: PeerProfile) => {
    try {
      const msg = await sendFriendRequest({
        requesterName: myName,
        requesterEmail: myEmail,
        requesterBranch: myBranch,
        requesterSemester: mySemester,
        recipient: peer,
      });
      showToast(msg);
      await Promise.all([refreshPeers(), refreshFriends()]);
    } catch (err: any) {
      showToast(err?.message || 'Could not send request');
    }
  };

  const handleRespondFriend = async (requesterKey: string, action: 'accept' | 'decline') => {
    try {
      const msg = await respondFriendRequest(requesterKey, action);
      showToast(msg);
      await Promise.all([refreshFriends(), refreshPeers()]);
    } catch (err: any) {
      showToast(err?.message || 'Action failed');
    }
  };

  const handleSendDm = async (e?: React.FormEvent, attachment?: ChatAttachment) => {
    e?.preventDefault();
    if (!selectedFriend || dmSending) return;
    if (!dmText.trim() && !attachment) return;
    setDmSending(true);
    try {
      await sendDirectMessage(selectedFriend.userKey, {
        senderName: myName,
        text: dmText.trim(),
        attachment,
      });
      setDmText('');
      await loadSelectedDm();
    } catch (err: any) {
      showToast(err?.message || 'Failed to send message');
    } finally {
      setDmSending(false);
    }
  };

  // Handlers: Custom Groups
  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim() || submitting) return;
    setSubmitting(true);
    try {
      const initialMembers = friends.filter((f) => newGroupSelectedFriends.includes(f.userKey));
      const created = await createCustomGroup({
        name: newGroupName.trim(),
        description: newGroupDesc.trim(),
        branchTag: newGroupBranch,
        semesterTag: mySemester,
        requireApproval: newGroupRequireApproval,
        creatorName: myName,
        creatorEmail: myEmail,
        creatorBranch: myBranch,
        creatorSemester: mySemester,
        initialMembers,
      });
      setShowNewGroupModal(false);
      setNewGroupName('');
      setNewGroupDesc('');
      setNewGroupSelectedFriends([]);
      await refreshCustomGroups();
      setSelectedGroupId(created._id);
      showToast(`Group "${created.name}" created! You are Group Admin.`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to create group');
    } finally {
      setSubmitting(false);
    }
  };

  const handleJoinCustomGroup = async (groupId: string) => {
    setSubmitting(true);
    try {
      const res = await joinCustomGroup(groupId, {
        name: myName,
        email: myEmail,
        branch: myBranch,
        semester: mySemester,
      });
      showToast(res.message);
      await Promise.all([refreshCustomGroups(), loadSelectedGroup()]);
    } catch (err: any) {
      showToast(err?.message || 'Failed to join group');
    } finally {
      setSubmitting(false);
    }
  };

  const handleManageGroup = async (
    action: 'add_member' | 'remove_member' | 'make_admin' | 'rename' | 'approve' | 'reject' | 'exit',
    extra?: { targetUserKey?: string; targetUser?: PeerProfile; newName?: string }
  ) => {
    if (!groupDetail) return;
    setSubmitting(true);
    try {
      const msg = await manageCustomGroup(groupDetail._id, { action, ...extra });
      showToast(msg);
      if (action === 'exit') {
        setShowGroupInfoSheet(false);
        setGroupDetail(null);
        setSelectedGroupId(null);
        await refreshCustomGroups();
      } else {
        await Promise.all([refreshCustomGroups(), loadSelectedGroup()]);
      }
    } catch (err: any) {
      showToast(err?.message || 'Action failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendGroupMessage = async (e?: React.FormEvent, attachment?: ChatAttachment) => {
    e?.preventDefault();
    if (!groupDetail || submitting) return;
    if (!groupMsgText.trim() && !attachment) return;
    setSubmitting(true);
    try {
      await sendCustomGroupMessage(groupDetail._id, {
        senderName: myName,
        text: groupMsgText.trim(),
        attachment,
      });
      setGroupMsgText('');
      await Promise.all([loadSelectedGroup(), refreshCustomGroups()]);
    } catch (err: any) {
      showToast(err?.message || 'Failed to send message');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupDetail || deleteConfirmInput.trim().toLowerCase() !== 'delete' || submitting) return;
    setSubmitting(true);
    try {
      const msg = await deleteCustomGroup(groupDetail._id, deleteConfirmInput.trim());
      const deletedId = groupDetail._id;
      setShowDeleteConfirm(false);
      setDeleteConfirmInput('');
      setShowGroupInfoSheet(false);
      setGroupDetail(null);
      setSelectedGroupId(null);
      setCustomGroups((prev) => prev.filter((g) => g._id !== deletedId));
      await refreshCustomGroups();
      showToast(msg);
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete group');
    } finally {
      setSubmitting(false);
    }
  };

  // Handlers: Branch Circles
  const handleRequestJoinCircle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await requestJoinSocialCircle(branch, semester, {
        name: myName,
        email: myEmail,
        introNote: introNote.trim(),
      });
      setIntroNote('');
      showToast(res.message);
      await Promise.all([loadActiveCircleDetail(), loadCirclesList()]);
    } catch (err: any) {
      showToast(err?.message || 'Could not send join request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewCircleRequest = async (
    targetSem: number,
    targetUserKey: string,
    action: 'approve' | 'reject' | 'remove'
  ) => {
    setSubmitting(true);
    try {
      const msg = await reviewSocialCircleRequest(
        branch,
        targetSem,
        targetUserKey,
        action,
        authOptions
      );
      showToast(msg);
      await Promise.all([loadActiveCircleDetail(), loadCirclesList()]);
    } catch (err: any) {
      showToast(err?.message || 'Action failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendCircleMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!circleMsgText.trim() || submitting) return;
    setSubmitting(true);
    try {
      await sendSocialCircleMessage(
        branch,
        semester,
        {
          senderName: isBranchAdmin ? branchAdminInfo?.name || `${branch} Branch Admin` : myName,
          text: circleMsgText.trim(),
        },
        authOptions
      );
      setCircleMsgText('');
      await Promise.all([loadActiveCircleDetail(), loadCirclesList()]);
    } catch (err: any) {
      showToast(err?.message || 'Failed to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  // Render an in-chat PYQ / AI Quiz / Local File attachment card
  const renderAttachmentCard = (att?: ChatAttachment) => {
    if (!att) return null;
    if (att.type === 'file' && att.fileUrl) {
      const resolvedUrl = att.fileUrl.startsWith('http')
        ? att.fileUrl
        : `${SOCKET_SERVER_URL}${att.fileUrl}`;
      const isImage = Boolean(att.mimeType?.startsWith('image/'));
      const sizeKb = att.fileSize ? `${Math.max(1, Math.round(att.fileSize / 1024))} KB` : '';
      return (
        <div className="mt-1.5 p-2.5 rounded-xl bg-white/95 dark:bg-slate-950/90 border border-indigo-200 dark:border-cyan-400/30 text-slate-900 dark:text-white space-y-2 shadow-xs">
          {isImage && (
            <a href={resolvedUrl} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-lg border border-slate-200 dark:border-white/10">
              <img
                src={resolvedUrl}
                alt={att.fileName || att.title}
                className="max-h-44 w-full object-cover"
              />
            </a>
          )}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-cyan-300">
                Local File {sizeKb ? `• ${sizeKb}` : ''}
              </div>
              <div className="text-xs font-bold truncate">{att.fileName || att.title}</div>
            </div>
            <a
              href={resolvedUrl}
              target="_blank"
              rel="noopener noreferrer"
              download={att.fileName || att.title}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600 dark:bg-cyan-500 text-white dark:text-slate-950 text-[10px] font-extrabold"
            >
              <ExternalLink className="w-3 h-3" />
              <span>Open</span>
            </a>
          </div>
        </div>
      );
    }
    const matchedRes = resources.find((r) => r._id === att.resourceId);
    return (
      <div className="mt-1.5 p-2.5 rounded-xl bg-white/95 dark:bg-slate-950/90 border border-indigo-200 dark:border-cyan-400/30 text-slate-900 dark:text-white space-y-1.5 shadow-xs">
        <div className="flex items-center gap-1.5">
          {att.type === 'quiz' ? (
            <Gamepad2 className="w-3.5 h-3.5 text-lime-600 dark:text-lime-400 shrink-0" />
          ) : (
            <FileText className="w-3.5 h-3.5 text-indigo-600 dark:text-cyan-400 shrink-0" />
          )}
          <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-cyan-300">
            {att.type === 'quiz' ? 'AI Mock Quiz' : 'PYQ Resource'}
            {att.subjectCode ? ` • ${att.subjectCode}` : ''}
          </span>
        </div>
        <div className="text-xs font-bold line-clamp-2">{att.title}</div>
        <div className="flex items-center gap-2 pt-0.5">
          {att.type === 'quiz' && matchedRes && onStartQuiz ? (
            <button
              type="button"
              onClick={() => onStartQuiz(matchedRes)}
              className="px-2.5 py-1 rounded-lg bg-[#84CC16] text-slate-950 text-[10px] font-extrabold cursor-pointer"
            >
              Launch AI Quiz
            </button>
          ) : matchedRes ? (
            <a
              href={`/api/resources/${matchedRes._id}/view`}
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded-lg bg-indigo-600 dark:bg-cyan-500 text-white dark:text-slate-950 text-[10px] font-extrabold"
            >
              Open PYQ PDF
            </a>
          ) : (
            <span className="text-[10px] text-slate-400">Resource attached</span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5 animate-in fade-in duration-300">
      {toast && (
        <div className="fixed bottom-24 md:bottom-6 right-4 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-bold shadow-xl border border-white/10 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-lime-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Hub Header & 4-Tab Switcher */}
      <div className="rounded-2xl sm:rounded-3xl p-4 sm:p-6 bg-gradient-to-br from-indigo-950 via-slate-900 to-cyan-950 dark:bg-none dark:bg-slate-950/85 border border-cyan-400/20 dark:border-white/10 text-white shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/30 text-cyan-300 text-[10px] font-extrabold uppercase tracking-wider">
              <Users className="w-3 h-3" />
              <span>IIIT-NR Study Circle</span>
            </div>
            <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight mt-1">
              Friends, 1-on-1 DMs &amp; Admin Study Groups
            </h1>
          </div>

          {incomingRequests.length > 0 && (
            <button
              type="button"
              onClick={() => setHubMode('discover')}
              className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#84CC16] text-slate-950 text-xs font-extrabold shadow-md cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{incomingRequests.length} Friend Request(s)</span>
            </button>
          )}
        </div>

        {/* Responsive 2x2 Mobile / Wrap Desktop Mode Tabs */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          {[
            { id: 'friends_dm' as HubMode, label: `Friends & DMs (${friends.length})`, icon: MessageCircle },
            { id: 'custom_groups' as HubMode, label: `Groups (${customGroups.length})`, icon: Users },
            {
              id: 'discover' as HubMode,
              label: `Find Peers${incomingRequests.length ? ` (${incomingRequests.length})` : ''}`,
              icon: UserPlus,
            },
            { id: 'branch_circles' as HubMode, label: 'Branch Circles', icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = hubMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setHubMode(tab.id)}
                className={`min-h-[44px] w-full sm:w-auto inline-flex items-center justify-center sm:justify-start gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  active
                    ? 'bg-[#84CC16] text-slate-950 shadow-md'
                    : 'bg-white/10 hover:bg-white/15 text-slate-100 border border-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* TAB 1: WHATSAPP 1-ON-1 FRIENDS & DMs                                  */}
      {/* ===================================================================== */}
      {hubMode === 'friends_dm' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          {/* Friends Sidebar */}
          <div className="lg:col-span-4 rounded-2xl bg-white/95 dark:bg-slate-950/85 border border-slate-200/80 dark:border-white/10 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                My Friends ({friends.length})
              </h2>
              <button
                type="button"
                onClick={() => setHubMode('discover')}
                className="text-[11px] font-bold text-indigo-600 dark:text-cyan-400 hover:underline cursor-pointer"
              >
                + Find Peers
              </button>
            </div>

            {friends.length === 0 ? (
              <div className="py-8 text-center space-y-2 text-xs text-slate-500">
                <p>No friends added yet.</p>
                <button
                  type="button"
                  onClick={() => setHubMode('discover')}
                  className="px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer"
                >
                  Discover IIIT-NR Classmates
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                {friends.map((f) => {
                  const active = selectedFriend?.userKey === f.userKey;
                  return (
                    <button
                      key={f.userKey}
                      type="button"
                      onClick={() => setSelectedFriend(f)}
                      className={`w-full text-left p-3 rounded-xl border transition flex items-center justify-between gap-2 cursor-pointer ${
                        active
                          ? 'bg-indigo-50 dark:bg-slate-900 border-indigo-400 dark:border-cyan-400/60'
                          : 'bg-slate-50/70 dark:bg-slate-900/40 border-transparent hover:border-slate-200 dark:hover:border-white/15'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="relative w-9 h-9 rounded-full bg-gradient-to-br from-indigo-600 to-cyan-500 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                          {f.name.slice(0, 2).toUpperCase()}
                          {f.online && (
                            <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-950" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                            {f.name}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {f.branch} • Sem {f.semester}
                          </div>
                        </div>
                      </div>
                      <MessageCircle className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 1-on-1 Chat Window */}
          <div className="lg:col-span-8 rounded-2xl sm:rounded-3xl bg-white/95 dark:bg-slate-950/85 border border-slate-200/80 dark:border-white/10 shadow-xl flex flex-col min-h-[500px] max-h-[650px] overflow-hidden">
            {!selectedFriend ? (
              <div className="flex-1 flex flex-col items-center justify-center p-6 text-center text-xs text-slate-500">
                Select a friend to start a 1-on-1 WhatsApp-style chat.
              </div>
            ) : (
              <>
                <div className="p-4 border-b border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-slate-900/70 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-indigo-600 to-cyan-500 text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                      {selectedFriend.name.slice(0, 2).toUpperCase()}
                      {dmOnline && (
                        <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                        {selectedFriend.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-cyan-300">
                        {typingLabel || (dmOnline ? 'Online now' : `${selectedFriend.branch} • Sem ${selectedFriend.semester}`)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setActiveVoiceCall({
                        mode: 'outgoing',
                        peerKey: selectedFriend.userKey,
                        peerName: selectedFriend.name,
                        peerEmail: selectedFriend.email,
                      })
                    }
                    title={dmOnline ? `Voice call ${selectedFriend.name}` : 'Friend is offline'}
                    className={`min-h-[40px] min-w-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer shrink-0 ${
                      dmOnline
                        ? 'bg-emerald-500 hover:bg-emerald-600 text-white shadow-xs'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Phone className="w-4 h-4" />
                    <span className="hidden sm:inline">Call</span>
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {dmMessages.map((msg, i) => {
                    const isMine = msg.senderKey === myUserKey;
                    const isRead = (msg.readBy || []).length > 1;
                    return (
                      <div
                        key={msg._id || i}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm shadow-xs ${
                            isMine
                              ? 'bg-indigo-600 dark:bg-emerald-600 text-white rounded-br-sm'
                              : 'bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-bl-sm'
                          }`}
                        >
                          {msg.text && <p className="whitespace-pre-wrap break-words">{msg.text}</p>}
                          {renderAttachmentCard(msg.attachment)}
                          <div
                            className={`flex items-center justify-end gap-1 text-[9px] mt-1 ${
                              isMine ? 'text-white/75' : 'text-slate-400'
                            }`}
                          >
                            <span>
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                            {isMine && (
                              <CheckCheck
                                className={`w-3 h-3 ${isRead ? 'text-cyan-300' : 'text-white/60'}`}
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={chatEndRef} />
                </div>

                <form
                  onSubmit={(e) => void handleSendDm(e)}
                  style={keyboardOffset > 0 ? { marginBottom: keyboardOffset } : undefined}
                  className="p-3 sm:p-4 pb-safe border-t border-slate-200/80 dark:border-white/10 bg-slate-50/90 dark:bg-slate-900/80 flex items-center gap-2"
                >
                  <button
                    type="button"
                    onClick={() => setAttachPickerTarget('dm')}
                    title="Attach PYQ or AI Quiz"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/15 text-indigo-600 dark:text-cyan-400 hover:bg-indigo-50 cursor-pointer shrink-0"
                  >
                    <Paperclip className="w-4 h-4" />
                  </button>
                  <input
                    type="text"
                    value={dmText}
                    onChange={(e) => {
                      setDmText(e.target.value);
                      if (dmThreadKey) emitTyping(`dm:${dmThreadKey}`);
                    }}
                    placeholder={`Message ${selectedFriend.name}...`}
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/15 text-base text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <button
                    type="submit"
                    disabled={dmSending || !dmText.trim()}
                    className="min-h-[44px] px-4 py-2.5 rounded-xl bg-indigo-600 dark:bg-[#84CC16] text-white dark:text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 2: WHATSAPP CUSTOM GROUPS & ADMIN CONTROLS                        */}
      {/* ===================================================================== */}
      {hubMode === 'custom_groups' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          <div className="lg:col-span-4 rounded-2xl bg-white/95 dark:bg-slate-950/85 border border-slate-200/80 dark:border-white/10 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Study Groups
              </h2>
              <button
                type="button"
                onClick={() => setShowNewGroupModal(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#84CC16] text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Group</span>
              </button>
            </div>

            <div className="space-y-2">
              {customGroups.map((g) => {
                const active = selectedGroupId === g._id;
                return (
                  <button
                    key={g._id}
                    type="button"
                    onClick={() => setSelectedGroupId(g._id)}
                    className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                      active
                        ? 'bg-indigo-50 dark:bg-slate-900 border-indigo-400 dark:border-lime-400/60'
                        : 'bg-slate-50/70 dark:bg-slate-900/40 border-transparent hover:border-slate-200 dark:hover:border-white/15'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        {g.name}
                      </span>
                      {g.isAdmin && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold shrink-0">
                          Admin
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center justify-between">
                      <span>{g.memberCount} members</span>
                      <span>{g.branchTag}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-8 rounded-2xl sm:rounded-3xl bg-white/95 dark:bg-slate-950/85 border border-slate-200/80 dark:border-white/10 shadow-xl flex flex-col min-h-[500px] max-h-[650px] overflow-hidden">
            {!groupDetail ? (
              <div className="flex-1 flex items-center justify-center p-6 text-xs text-slate-500">
                Select or create a group to start chatting.
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setShowGroupInfoSheet(true)}
                  className="w-full text-left p-4 border-b border-slate-200/80 dark:border-white/10 bg-slate-50/80 dark:bg-slate-900/70 flex items-center justify-between gap-3 hover:bg-slate-100/80 dark:hover:bg-slate-900 transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                        {groupDetail.name}
                      </h3>
                      {groupDetail.isAdmin && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[10px] font-extrabold">
                          Admin
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {typingLabel ||
                        `${groupDetail.members.length} members • Tap for Group Info & Admin Controls`}
                    </p>
                  </div>
                  <Info className="w-4 h-4 text-indigo-600 dark:text-cyan-400 shrink-0" />
                </button>

                {groupDetail.locked ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-3 max-w-md mx-auto">
                    <Lock className="w-10 h-10 text-indigo-500" />
                    <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                      {groupDetail.userStatus === 'pending'
                        ? 'Waiting for Group Admin Approval'
                        : 'Join this Study Group'}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-300">
                      {groupDetail.description || 'Collaborate with IIIT-NR peers in this group.'}
                    </p>
                    {groupDetail.userStatus !== 'pending' && (
                      <button
                        type="button"
                        onClick={() => void handleJoinCustomGroup(groupDetail._id)}
                        disabled={submitting}
                        className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer"
                      >
                        {groupDetail.requireApproval ? 'Request to Join' : 'Join Group Now'}
                      </button>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="flex-1 overflow-y-auto p-4 space-y-3">
                      {groupDetail.messages.map((msg, i) => {
                        const isMine = msg.senderKey === myUserKey;
                        return (
                          <div
                            key={msg._id || i}
                            className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                          >
                            <div
                              className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm shadow-xs ${
                                isMine
                                  ? 'bg-indigo-600 dark:bg-emerald-600 text-white rounded-br-sm'
                                  : 'bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-bl-sm'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <span
                                  className={`text-[10px] font-extrabold ${
                                    isMine ? 'text-white/85' : 'text-indigo-600 dark:text-cyan-300'
                                  }`}
                                >
                                  {isMine ? 'You' : msg.senderName}
                                </span>
                                {msg.senderRole === 'admin' && (
                                  <span className="px-1.5 py-0.2 rounded bg-amber-400/25 text-amber-700 dark:text-amber-300 text-[9px] font-bold">
                                    Admin
                                  </span>
                                )}
                              </div>
                              {msg.text && <p className="whitespace-pre-wrap break-words">{msg.text}</p>}
                              {renderAttachmentCard(msg.attachment)}
                            </div>
                          </div>
                        );
                      })}
                      <div ref={chatEndRef} />
                    </div>

                    <form
                      onSubmit={(e) => void handleSendGroupMessage(e)}
                      style={keyboardOffset > 0 ? { marginBottom: keyboardOffset } : undefined}
                      className="p-3 sm:p-4 pb-safe border-t border-slate-200/80 dark:border-white/10 bg-slate-50/90 dark:bg-slate-900/80 flex items-center gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => setAttachPickerTarget('group')}
                        title="Attach PYQ or AI Quiz"
                        className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/15 text-indigo-600 dark:text-cyan-400 cursor-pointer shrink-0"
                      >
                        <Paperclip className="w-4 h-4" />
                      </button>
                      <input
                        type="text"
                        value={groupMsgText}
                        onChange={(e) => {
                          setGroupMsgText(e.target.value);
                          emitTyping(`group:${groupDetail._id}`);
                        }}
                        placeholder={`Message ${groupDetail.name}...`}
                        className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/15 text-base text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      <button
                        type="submit"
                        disabled={submitting || !groupMsgText.trim()}
                        className="min-h-[44px] px-4 py-2.5 rounded-xl bg-indigo-600 dark:bg-[#84CC16] text-white dark:text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-4 h-4" />
                        <span className="hidden sm:inline">Send</span>
                      </button>
                    </form>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 3: INSTAGRAM-STYLE FIND PEERS & FRIEND REQUESTS                   */}
      {/* ===================================================================== */}
      {hubMode === 'discover' && (
        <div className="space-y-5">
          {incomingRequests.length > 0 && (
            <div className="rounded-2xl p-4 sm:p-5 bg-amber-50/80 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-400/30 space-y-3">
              <h2 className="text-xs sm:text-sm font-extrabold text-amber-900 dark:text-amber-200 flex items-center gap-2">
                <UserPlus className="w-4 h-4" />
                <span>Incoming Friend Requests ({incomingRequests.length})</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {incomingRequests.map((reqPeer) => (
                  <div
                    key={reqPeer.userKey}
                    className="p-3 rounded-xl bg-white dark:bg-slate-950/90 border border-amber-200/70 dark:border-white/10 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        {reqPeer.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {reqPeer.handle} • {reqPeer.branch} Sem {reqPeer.semester}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => void handleRespondFriend(reqPeer.userKey, 'accept')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRespondFriend(reqPeer.userKey, 'decline')}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Search Bar */}
          <div className="rounded-2xl p-4 bg-white/95 dark:bg-slate-950/85 border border-slate-200/80 dark:border-white/10 flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={peerQuery}
                onChange={(e) => setPeerQuery(e.target.value)}
                placeholder="Search IIIT-NR classmates by name, @handle, or email..."
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <select
              value={peerBranchFilter}
              onChange={(e) => setPeerBranchFilter(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base text-slate-900 dark:text-white"
            >
              <option value="">All Branches</option>
              <option value="CSE">CSE</option>
              <option value="DSAI">DSAI</option>
              <option value="ECE">ECE</option>
            </select>
            <select
              value={peerSemFilter}
              onChange={(e) => setPeerSemFilter(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base text-slate-900 dark:text-white"
            >
              <option value="">All Semesters</option>
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <option key={s} value={s}>
                  Sem {s}
                </option>
              ))}
            </select>
          </div>

          {/* Classmate Profile Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {loadingPeers ? (
              <div className="col-span-full py-10 text-center text-xs text-slate-500">
                Searching IIIT-NR classmates...
              </div>
            ) : (
              discoveredPeers.map((peer) => (
                <div
                  key={peer.userKey}
                  className="rounded-2xl p-4 bg-white/95 dark:bg-slate-950/85 border border-slate-200/80 dark:border-white/10 shadow-sm flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="relative w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                      {peer.name.slice(0, 2).toUpperCase()}
                      {peer.online && (
                        <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-950" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                        {peer.name}
                      </h3>
                      <p className="text-[11px] font-semibold text-indigo-600 dark:text-cyan-400 truncate">
                        {peer.handle}
                      </p>
                      <div className="flex items-center gap-1.5 flex-wrap mt-1">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/10 text-[10px] font-bold">
                          {peer.branch} • Sem {peer.semester}
                        </span>
                        {peer.email?.endsWith('@iiitnr.edu.in') && (
                          <span className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                            @iiitnr.edu.in
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {peer.friendStatus === 'friends' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFriend(peer);
                        setHubMode('friends_dm');
                      }}
                      className="w-full py-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Message Friend</span>
                    </button>
                  ) : peer.friendStatus === 'sent' ? (
                    <span className="w-full py-2 rounded-xl bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-300 text-xs font-bold text-center">
                      Request Sent ✓
                    </span>
                  ) : peer.friendStatus === 'incoming' ? (
                    <button
                      type="button"
                      onClick={() => void handleRespondFriend(peer.userKey, 'accept')}
                      className="w-full py-2 rounded-xl bg-[#84CC16] text-slate-950 text-xs font-extrabold cursor-pointer"
                    >
                      Accept Request
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleSendFriendRequest(peer)}
                      className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Add Friend</span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB 4: BRANCH & SEMESTER CIRCLES (WITH BRANCH ADMIN APPROVAL)         */}
      {/* ===================================================================== */}
      {hubMode === 'branch_circles' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {(['CSE', 'DSAI', 'ECE'] as CircleBranch[]).map((b) => {
                const Icon = BRANCH_META[b].icon;
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBranch(b)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                      branch === b
                        ? 'bg-indigo-600 dark:bg-[#84CC16] text-white dark:text-slate-950'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-white/10'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{b}</span>
                  </button>
                );
              })}
            </div>

            {!isBranchAdmin ? (
              <button
                type="button"
                onClick={() => {
                  if (onOpenAdminLogin && userRole !== 'admin') setShowAdminUnlockBar((v) => !v);
                  else setShowAdminUnlockBar((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-400/30 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Branch Admin Mode</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Branch Admin Active ({pendingQueue.length} pending)</span>
              </span>
            )}
          </div>

          {showAdminUnlockBar && !isBranchAdmin && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!adminInput.trim()) return;
                setCustomAdminKey(adminInput.trim());
                setShowAdminUnlockBar(false);
                setAdminInput('');
                showToast('Branch Admin permissions activated.');
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                type="password"
                value={adminInput}
                onChange={(e) => setAdminInput(e.target.value)}
                placeholder={`Enter ${branch} Branch Admin key`}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
              />
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-[#84CC16] text-slate-950 text-xs font-extrabold cursor-pointer"
              >
                Unlock
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 space-y-2">
              {circles.map((c) => (
                <button
                  key={`${c.branch}-${c.semester}`}
                  type="button"
                  onClick={() => setSemester(c.semester)}
                  className={`w-full text-left p-3 rounded-2xl border transition flex items-center justify-between cursor-pointer ${
                    c.semester === semester
                      ? 'bg-indigo-50 dark:bg-slate-900 border-indigo-400 dark:border-lime-400/60'
                      : 'bg-white/90 dark:bg-slate-950/75 border-slate-200/80 dark:border-white/10'
                  }`}
                >
                  <div>
                    <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                      {c.branch} • Semester {c.semester}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {c.memberCount} members
                    </div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10">
                    {c.userStatus}
                  </span>
                </button>
              ))}
            </div>

            <div className="lg:col-span-8 rounded-2xl sm:rounded-3xl bg-white/95 dark:bg-slate-950/85 border border-slate-200/80 dark:border-white/10 shadow-xl flex flex-col min-h-[480px] max-h-[620px] overflow-hidden">
              <div className="p-4 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between">
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold">
                    {branch} • Semester {semester} Circle
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Admin: {circleDetail?.branchAdminName || `${branch} Branch Admin`}
                  </p>
                </div>
                {isBranchAdmin && (
                  <div className="flex gap-1.5">
                    {(['chat', 'members', 'requests'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setCircleTab(t)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                          circleTab === t
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 dark:bg-white/10'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-4">
                {circleDetail?.locked ? (
                  <div className="h-full flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-3 py-8">
                    {circleDetail.userStatus === 'pending' ? (
                      <>
                        <Clock className="w-8 h-8 text-amber-500" />
                        <p className="text-sm font-bold">Waiting for {circleDetail.branchAdminName} approval</p>
                        <button
                          type="button"
                          onClick={() => void leaveOrCancelSocialCircle(branch, semester).then(loadActiveCircleDetail)}
                          className="text-xs text-rose-500 font-bold cursor-pointer"
                        >
                          Cancel Request
                        </button>
                      </>
                    ) : (
                      <form onSubmit={handleRequestJoinCircle} className="w-full space-y-3">
                        <Lock className="w-8 h-8 text-emerald-500 mx-auto" />
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          Branch Admin approval required to join {branch} Sem {semester}.
                        </p>
                        <input
                          type="text"
                          value={introNote}
                          onChange={(e) => setIntroNote(e.target.value)}
                          placeholder="Optional intro note..."
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
                        />
                        <button
                          type="submit"
                          className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-extrabold cursor-pointer"
                        >
                          Request to Join Circle
                        </button>
                      </form>
                    )}
                  </div>
                ) : circleTab === 'requests' && isBranchAdmin ? (
                  <div className="space-y-2.5">
                    {circleDetail?.pendingRequests.map((reqItem) => (
                      <div
                        key={reqItem.userKey}
                        className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-bold">{reqItem.name}</div>
                          {reqItem.introNote && <div className="text-[11px] italic">{reqItem.introNote}</div>}
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleReviewCircleRequest(semester, reqItem.userKey, 'approve')}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleReviewCircleRequest(semester, reqItem.userKey, 'reject')}
                            className="px-2.5 py-1 rounded-lg bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {circleDetail?.messages.map((m, idx) => (
                      <div
                        key={m._id || idx}
                        className={`flex flex-col ${m.senderKey === myUserKey ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs sm:text-sm ${
                            m.senderKey === myUserKey
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-900'
                          }`}
                        >
                          <div className="text-[10px] font-bold opacity-80">{m.senderName}</div>
                          <div>{m.text}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {circleDetail && !circleDetail.locked && circleTab === 'chat' && (
                <form
                  onSubmit={handleSendCircleMessage}
                  className="p-3 border-t border-slate-200/80 dark:border-white/10 flex gap-2"
                >
                  <input
                    type="text"
                    value={circleMsgText}
                    onChange={(e) => setCircleMsgText(e.target.value)}
                    placeholder={`Message ${branch} Sem ${semester}...`}
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-extrabold cursor-pointer"
                  >
                    Send
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SLIDE-UP MODAL: CREATE NEW WHATSAPP GROUP                             */}
      {/* ===================================================================== */}
      {showNewGroupModal && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/70 backdrop-blur-sm p-0 md:p-4"
          onClick={() => setShowNewGroupModal(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full md:max-w-md rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#090D16] border border-slate-200 dark:border-white/15 p-5 space-y-4 max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Create Study Group</h3>
              <button
                type="button"
                onClick={() => setShowNewGroupModal(false)}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-3">
              <input
                type="text"
                required
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="Group Name (e.g. Sem 3 DSA Night Owls)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
              />
              <input
                type="text"
                value={newGroupDesc}
                onChange={(e) => setNewGroupDesc(e.target.value)}
                placeholder="Description (optional)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
              />
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold">Branch Tag</label>
                <select
                  value={newGroupBranch}
                  onChange={(e) => setNewGroupBranch(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
                >
                  <option value="ALL">All Branches</option>
                  <option value="CSE">CSE</option>
                  <option value="DSAI">DSAI</option>
                  <option value="ECE">ECE</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={newGroupRequireApproval}
                  onChange={(e) => setNewGroupRequireApproval(e.target.checked)}
                />
                <span>Require Admin approval for new members</span>
              </label>

              {friends.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-bold">Add Friends Immediately:</span>
                  <div className="max-h-32 overflow-y-auto space-y-1">
                    {friends.map((f) => (
                      <label
                        key={f.userKey}
                        className="flex items-center gap-2 text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-900 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={newGroupSelectedFriends.includes(f.userKey)}
                          onChange={(e) =>
                            setNewGroupSelectedFriends((prev) =>
                              e.target.checked
                                ? [...prev, f.userKey]
                                : prev.filter((k) => k !== f.userKey)
                            )
                          }
                        />
                        <span>{f.name}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-[#84CC16] text-slate-950 text-sm font-extrabold cursor-pointer"
              >
                Create Group (You as Admin)
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SLIDE-UP SHEET: GROUP INFO & ADMIN CONTROLS                           */}
      {/* ===================================================================== */}
      {showGroupInfoSheet && groupDetail && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/70 backdrop-blur-sm p-0 md:p-4"
          onClick={() => setShowGroupInfoSheet(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full md:max-w-lg rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#090D16] border border-slate-200 dark:border-white/15 p-5 space-y-4 max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Group Info &amp; Admin Controls</h3>
              <button
                type="button"
                onClick={() => setShowGroupInfoSheet(false)}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {groupDetail.isAdmin && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={renameDraft}
                  onChange={(e) => setRenameDraft(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
                />
                <button
                  type="button"
                  onClick={() => void handleManageGroup('rename', { newName: renameDraft })}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Rename</span>
                </button>
              </div>
            )}

            {/* Add More Friends */}
            {groupDetail.isAdmin && friends.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-xs font-extrabold uppercase text-slate-400">
                  + Add More Friends
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {friends
                    .filter((f) => !groupDetail.members.some((m) => m.userKey === f.userKey))
                    .map((f) => (
                      <button
                        key={f.userKey}
                        type="button"
                        onClick={() => void handleManageGroup('add_member', { targetUser: f })}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{f.name}</span>
                      </button>
                    ))}
                </div>
              </div>
            )}

            {/* Members List */}
            <div className="space-y-2">
              <span className="text-xs font-extrabold uppercase text-slate-400">
                Participants ({groupDetail.members.length})
              </span>
              {groupDetail.members.map((m) => {
                const mIsAdmin =
                  groupDetail.adminIds.includes(m.userKey) || m.role === 'admin';
                return (
                  <div
                    key={m.userKey}
                    className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold truncate">{m.name}</span>
                        {mIsAdmin && (
                          <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-[9px] font-extrabold">
                            <Crown className="w-2.5 h-2.5" />
                            Admin
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500">
                        {m.branch} • Sem {m.semester}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {groupDetail.isAdmin && m.userKey !== myUserKey && !mIsAdmin && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleManageGroup('make_admin', { targetUserKey: m.userKey })
                          }
                          className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold cursor-pointer hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition"
                        >
                          Make Admin
                        </button>
                      )}
                      {groupDetail.isAdmin && m.userKey !== myUserKey && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleManageGroup('remove_member', { targetUserKey: m.userKey })
                          }
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Remove Member"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {groupDetail.isAdmin &&
              groupDetail.adminIds.length <= 1 &&
              groupDetail.members.length > 1 && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-400/30 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
                  You are the only Admin. Click <strong>Make Admin</strong> on another member above before exiting this group.
                </div>
              )}

            <button
              type="button"
              disabled={
                submitting ||
                (groupDetail.isAdmin &&
                  groupDetail.adminIds.length <= 1 &&
                  groupDetail.members.length > 1)
              }
              onClick={() => void handleManageGroup('exit')}
              className="w-full py-2.5 rounded-xl bg-rose-50 dark:bg-rose-500/15 text-rose-600 dark:text-rose-300 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Exit Group</span>
            </button>

            {groupDetail.isAdmin && (
              <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-2.5">
                {!showDeleteConfirm ? (
                  <button
                    type="button"
                    onClick={() => {
                      setShowDeleteConfirm(true);
                      setDeleteConfirmInput('');
                    }}
                    className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Group (Admin)</span>
                  </button>
                ) : (
                  <form
                    onSubmit={handleDeleteGroup}
                    className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 space-y-2.5"
                  >
                    <p className="text-xs font-bold text-rose-700 dark:text-rose-300">
                      Type <code className="px-1.5 py-0.5 rounded bg-rose-200/70 dark:bg-rose-500/25 font-mono">delete</code> to permanently delete &ldquo;{groupDetail.name}&rdquo;:
                    </p>
                    <input
                      type="text"
                      value={deleteConfirmInput}
                      onChange={(e) => setDeleteConfirmInput(e.target.value)}
                      placeholder="Type delete here"
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-rose-300 dark:border-rose-500/40 text-base text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-rose-500"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={deleteConfirmInput.trim().toLowerCase() !== 'delete' || submitting}
                        className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold disabled:opacity-40 cursor-pointer"
                      >
                        {submitting ? 'Deleting...' : 'Confirm Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setShowDeleteConfirm(false);
                          setDeleteConfirmInput('');
                        }}
                        className="px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-xs font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* SLIDE-UP SHEET: ATTACH PYQ / AI QUIZ INTO CHAT                        */}
      {/* ===================================================================== */}
      {attachPickerTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/70 backdrop-blur-sm p-0 md:p-4"
          onClick={() => setAttachPickerTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full md:max-w-md rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#090D16] border border-slate-200 dark:border-white/15 p-5 space-y-3 max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold">Attach File, PYQ, or AI Quiz</h3>
              <button
                type="button"
                onClick={() => setAttachPickerTarget(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setAttachType('pyq')}
                className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  attachType === 'pyq' ? 'bg-indigo-600 text-white' : 'bg-slate-100 dark:bg-white/10'
                }`}
              >
                PYQ PDF
              </button>
              <button
                type="button"
                onClick={() => setAttachType('quiz')}
                className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  attachType === 'quiz' ? 'bg-[#84CC16] text-slate-950' : 'bg-slate-100 dark:bg-white/10'
                }`}
              >
                AI Quiz
              </button>
              <button
                type="button"
                onClick={() => setAttachType('file')}
                className={`py-2 rounded-xl text-xs font-bold cursor-pointer ${
                  attachType === 'file' ? 'bg-[#22D3EE] text-slate-950' : 'bg-slate-100 dark:bg-white/10'
                }`}
              >
                Local File
              </button>
            </div>

            {attachType === 'file' ? (
              <label className="flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-cyan-400/60 bg-cyan-50/50 dark:bg-cyan-950/20 p-6 text-center cursor-pointer hover:bg-cyan-50 dark:hover:bg-cyan-950/30 transition">
                {uploadingLocalFile ? (
                  <>
                    <Loader2 className="w-7 h-7 animate-spin text-indigo-600 dark:text-[#22D3EE]" />
                    <span className="text-xs font-bold">Uploading &amp; sending file…</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-7 h-7 text-indigo-600 dark:text-[#22D3EE]" />
                    <span className="text-xs font-extrabold">Tap to choose a local file</span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      PDF, Images, Docs, ZIP, Code (Max 25 MB)
                    </span>
                  </>
                )}
                <input
                  type="file"
                  disabled={uploadingLocalFile}
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadingLocalFile(true);
                    try {
                      const uploaded = await uploadChatAttachment(file);
                      const att: ChatAttachment = {
                        type: 'file',
                        resourceId: `file-${Date.now()}`,
                        title: uploaded.fileName,
                        fileUrl: uploaded.fileUrl,
                        fileName: uploaded.fileName,
                        mimeType: uploaded.mimeType,
                        fileSize: uploaded.fileSize,
                      };
                      if (attachPickerTarget === 'dm') await handleSendDm(undefined, att);
                      else await handleSendGroupMessage(undefined, att);
                      setAttachPickerTarget(null);
                    } catch (err: any) {
                      showToast(err?.message || 'Failed to upload file.');
                    } finally {
                      setUploadingLocalFile(false);
                      e.target.value = '';
                    }
                  }}
                />
              </label>
            ) : (
              <>
                <input
                  type="text"
                  value={attachSearch}
                  onChange={(e) => setAttachSearch(e.target.value)}
                  placeholder="Search subject or title..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
                />

                <div className="max-h-60 overflow-y-auto space-y-2">
                  {resources
                    .filter(
                      (r) =>
                        !attachSearch.trim() ||
                        r.title.toLowerCase().includes(attachSearch.toLowerCase()) ||
                        (r.subjectCode || '').toLowerCase().includes(attachSearch.toLowerCase())
                    )
                    .slice(0, 12)
                    .map((r) => (
                      <button
                        key={r._id}
                        type="button"
                        onClick={() => {
                          const att: ChatAttachment = {
                            type: attachType,
                            resourceId: r._id,
                            title: r.title,
                            subjectCode: r.subjectCode,
                            branch: r.branch,
                            semester: r.semester,
                          };
                          if (attachPickerTarget === 'dm') void handleSendDm(undefined, att);
                          else void handleSendGroupMessage(undefined, att);
                          setAttachPickerTarget(null);
                        }}
                        className="w-full text-left p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 hover:bg-indigo-50 dark:hover:bg-slate-800 border border-slate-200/70 dark:border-white/10 cursor-pointer"
                      >
                        <div className="text-xs font-bold truncate">{r.title}</div>
                        <div className="text-[10px] text-slate-500">
                          {r.branch} • Sem {r.semester} • {r.category}
                        </div>
                      </button>
                    ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {activeVoiceCall && (
        <VoiceCallModal
          callState={activeVoiceCall}
          socket={socketRef.current}
          myName={myName}
          myEmail={myEmail}
          onClose={(logSummary) => {
            setActiveVoiceCall(null);
            if (logSummary?.logText) {
              void sendDirectMessage(logSummary.peerKey, {
                senderName: myName,
                text: logSummary.logText,
              }).then(() => void loadSelectedDm());
            }
          }}
        />
      )}
    </div>
  );
};

export default SocialCircleView;
