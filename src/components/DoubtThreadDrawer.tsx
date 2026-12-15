import React, { useEffect, useState } from 'react';
import {
  X,
  MessageSquarePlus,
  ThumbsUp,
  BadgeCheck,
  Send,
  Sparkles,
  MessagesSquare,
  Award,
  Code2,
  CheckCircle2,
} from 'lucide-react';
import { DoubtThreadDoc, ResourceDoc, UserDoc } from '../types.js';
import {
  getDoubtThreads,
  createDoubtThread,
  postDoubtAnswer,
  upvoteDoubtThread,
  upvoteDoubtAnswer,
  acceptDoubtAnswer,
} from '../services/api.js';
import { useVisualViewportOffset } from '../hooks/useVisualViewportOffset.js';

interface DoubtThreadDrawerProps {
  resource: ResourceDoc | null;
  currentUser?: UserDoc | null;
  onClose: () => void;
  onPointsAwarded?: () => void;
}

export const DoubtThreadDrawer: React.FC<DoubtThreadDrawerProps> = ({
  resource,
  currentUser,
  onClose,
  onPointsAwarded,
}) => {
  const [threads, setThreads] = useState<DoubtThreadDoc[]>([]);
  const keyboardOffset = useVisualViewportOffset();
  const [loading, setLoading] = useState(false);
  const [questionText, setQuestionText] = useState('');
  const [questionCode, setQuestionCode] = useState('');
  const [showQuestionCode, setShowQuestionCode] = useState(false);
  const [submittingQuestion, setSubmittingQuestion] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyCodeDrafts, setReplyCodeDrafts] = useState<Record<string, string>>({});
  const [showReplyCode, setShowReplyCode] = useState<Record<string, boolean>>({});
  const [submittingReplyId, setSubmittingReplyId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!resource) return;
    let mounted = true;
    setLoading(true);
    getDoubtThreads(resource._id)
      .then((data) => {
        if (mounted) setThreads(data);
      })
      .catch(() => {
        if (mounted) setThreads([]);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [resource]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (resource) window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resource, onClose]);

  if (!resource) return null;

  const authorName = currentUser?.name || 'Campus Student';
  const authorEmail = currentUser?.email || '';
  const authorRole = currentUser?.role || 'student';

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const handleAskDoubt = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = questionText.trim();
    if (!trimmed || submittingQuestion) return;

    setSubmittingQuestion(true);
    try {
      const created = await createDoubtThread(resource._id, {
        resourceTitle: resource.title,
        courseCode: resource.subjectCode || '',
        authorId: authorEmail || authorName,
        authorName,
        authorEmail,
        authorBranch: resource.branch || 'CSE',
        authorRole,
        question: trimmed,
        codeSnippet: questionCode.trim(),
      });
      setThreads((prev) => [created, ...prev]);
      setQuestionText('');
      setQuestionCode('');
      setShowQuestionCode(false);
      showToast('Doubt posted! Peers and verified mentors can now reply.');
    } catch (err: any) {
      showToast(err?.message || 'Could not post doubt.');
    } finally {
      setSubmittingQuestion(false);
    }
  };

  const handlePostAnswer = async (threadId: string) => {
    const body = (replyDrafts[threadId] || '').trim();
    if (!body || submittingReplyId) return;

    setSubmittingReplyId(threadId);
    try {
      const { thread, awardedPoints } = await postDoubtAnswer(threadId, {
        responderId: authorEmail || authorName,
        authorName,
        authorEmail,
        authorRole,
        body,
        codeSnippet: (replyCodeDrafts[threadId] || '').trim(),
      });
      setThreads((prev) => prev.map((t) => (t._id === threadId ? thread : t)));
      setReplyDrafts((prev) => ({ ...prev, [threadId]: '' }));
      setReplyCodeDrafts((prev) => ({ ...prev, [threadId]: '' }));
      setShowReplyCode((prev) => ({ ...prev, [threadId]: false }));
      if (awardedPoints > 0) {
        showToast(`Solution posted! +${awardedPoints} Leaderboard Points awarded.`);
        onPointsAwarded?.();
      } else {
        showToast('Step-by-step solution posted!');
      }
    } catch (err: any) {
      showToast(err?.message || 'Failed to submit solution.');
    } finally {
      setSubmittingReplyId(null);
    }
  };

  const handleUpvoteThread = async (threadId: string) => {
    try {
      const updated = await upvoteDoubtThread(threadId);
      setThreads((prev) => prev.map((t) => (t._id === threadId ? updated : t)));
    } catch (err: any) {
      showToast(err?.message || 'Already upvoted.');
    }
  };

  const handleUpvoteAnswer = async (threadId: string, answerId: string) => {
    try {
      const updated = await upvoteDoubtAnswer(threadId, answerId);
      setThreads((prev) => prev.map((t) => (t._id === threadId ? updated : t)));
    } catch (err: any) {
      showToast(err?.message || 'Already upvoted.');
    }
  };

  const handleAcceptAnswer = async (threadId: string, answerId: string) => {
    try {
      const { thread, awardedPoints } = await acceptDoubtAnswer(threadId, answerId);
      setThreads((prev) => prev.map((t) => (t._id === threadId ? thread : t)));
      showToast(
        awardedPoints > 0
          ? `Marked Accepted Solution ✓ (+${awardedPoints} pts to solver!)`
          : 'Marked Accepted Solution ✓'
      );
      onPointsAwarded?.();
    } catch (err: any) {
      showToast(err?.message || 'Could not accept solution.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-stretch justify-end bg-slate-950/60 backdrop-blur-xs">
      <div
        style={keyboardOffset > 0 ? { paddingBottom: keyboardOffset } : undefined}
        className="w-full md:max-w-xl h-[88vh] md:h-full rounded-t-3xl md:rounded-none bg-white dark:bg-[#090D16] border-t md:border-t-0 md:border-l border-slate-200 dark:border-white/10 shadow-2xl flex flex-col overflow-hidden pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="md:hidden flex justify-center pt-2.5 pb-1">
          <span className="w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20" />
        </div>

        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-start justify-between gap-3 bg-slate-50/80 dark:bg-slate-900/70">
          <div className="min-w-0 space-y-0.5">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-cyan-300">
              <MessagesSquare className="w-3.5 h-3.5" />
              <span>Peer Mentorship &amp; PYQ Doubts</span>
            </div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
              {resource.title}
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {resource.branch} • Sem {resource.semester} {resource.subjectCode ? `• ${resource.subjectCode}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Doubts Drawer"
            className="p-2 rounded-full text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {toastMsg && (
          <div className="mx-5 mt-3 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Ask a Doubt Form */}
        <form
          onSubmit={handleAskDoubt}
          className="p-4 sm:p-5 border-b border-slate-200/80 dark:border-white/10 space-y-2.5"
        >
          <textarea
            rows={2}
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            placeholder="Ask a specific question from this PYQ (e.g. Q3(b) recurrence step)..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          {showQuestionCode && (
            <textarea
              rows={2}
              value={questionCode}
              onChange={(e) => setQuestionCode(e.target.value)}
              placeholder="Optional Code / Formula snippet..."
              className="w-full px-3.5 py-2 rounded-xl bg-slate-950 text-cyan-300 font-mono text-xs border border-cyan-500/30 focus:outline-none"
            />
          )}

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowQuestionCode((v) => !v)}
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-cyan-400 hover:underline cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{showQuestionCode ? 'Hide Code/Formula' : '+ Add Code / Formula'}</span>
            </button>

            <button
              type="submit"
              disabled={!questionText.trim() || submittingQuestion}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 dark:bg-[#84CC16] text-white dark:text-slate-950 text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              <MessageSquarePlus className="w-3.5 h-3.5" />
              <span>{submittingQuestion ? 'Posting...' : 'Post Doubt'}</span>
            </button>
          </div>
        </form>

        {/* Doubt Threads List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {loading ? (
            <p className="text-center text-xs text-slate-500 py-8">Loading doubt threads...</p>
          ) : threads.length === 0 ? (
            <div className="text-center py-10 space-y-1.5">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                No doubts posted on this paper yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Be the first to ask a question or share a helpful step-by-step solution (+10 pts)!
              </p>
            </div>
          ) : (
            threads.map((thread) => (
              <div
                key={thread._id}
                className="rounded-2xl p-4 bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-white/10 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {thread.authorName}
                      </span>
                      {thread.status === 'resolved' && (
                        <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold">
                          <CheckCircle2 className="w-3 h-3" />
                          Resolved
                        </span>
                      )}
                    </div>
                    <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {thread.question}
                    </p>
                    {thread.codeSnippet && (
                      <pre className="mt-1.5 p-2.5 rounded-xl bg-slate-950 text-cyan-300 font-mono text-[11px] overflow-x-auto border border-cyan-500/20">
                        {thread.codeSnippet}
                      </pre>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleUpvoteThread(thread._id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/15 text-xs font-bold cursor-pointer shrink-0"
                  >
                    <ThumbsUp className="w-3 h-3 text-indigo-600 dark:text-cyan-400" />
                    <span>{thread.upvotes}</span>
                  </button>
                </div>

                {/* Answers */}
                {thread.answers.length > 0 && (
                  <div className="space-y-2 pl-3 border-l-2 border-indigo-200 dark:border-cyan-500/30">
                    {thread.answers.map((ans) => (
                      <div
                        key={ans._id}
                        className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                          ans.isAcceptedSolution
                            ? 'bg-emerald-50/90 dark:bg-emerald-950/35 border-emerald-300 dark:border-emerald-500/40'
                            : 'bg-white dark:bg-slate-950/80 border-slate-200/70 dark:border-white/10'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-extrabold text-slate-900 dark:text-white">
                              {ans.authorName}
                            </span>
                            {ans.isVerifiedSenior && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-indigo-100 dark:bg-cyan-500/20 text-indigo-700 dark:text-cyan-300 text-[10px] font-extrabold">
                                <BadgeCheck className="w-3 h-3" />
                                Verified Mentor
                              </span>
                            )}
                            {ans.isAcceptedSolution && (
                              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold">
                                <Award className="w-3 h-3" />
                                Accepted Solution ✓
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleUpvoteAnswer(thread._id, ans._id)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/10 text-[11px] font-bold cursor-pointer"
                            >
                              <ThumbsUp className="w-3 h-3" />
                              <span>{ans.upvotes}</span>
                            </button>
                            {!ans.isAcceptedSolution && (
                              <button
                                type="button"
                                onClick={() => void handleAcceptAnswer(thread._id, ans._id)}
                                className="px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold cursor-pointer"
                              >
                                Accept ✓
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                          {ans.body}
                        </p>
                        {ans.codeSnippet && (
                          <pre className="p-2 rounded-lg bg-slate-950 text-lime-300 font-mono text-[11px] overflow-x-auto">
                            {ans.codeSnippet}
                          </pre>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Reply Box */}
                <div className="space-y-1.5 pt-1">
                  {showReplyCode[thread._id] && (
                    <textarea
                      rows={2}
                      value={replyCodeDrafts[thread._id] || ''}
                      onChange={(e) =>
                        setReplyCodeDrafts((prev) => ({ ...prev, [thread._id]: e.target.value }))
                      }
                      placeholder="Optional Code / Formula block..."
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 text-lime-300 font-mono text-xs border border-lime-500/30"
                    />
                  )}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setShowReplyCode((prev) => ({ ...prev, [thread._id]: !prev[thread._id] }))
                      }
                      title="Add code/formula"
                      className="p-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/15 text-indigo-600 dark:text-cyan-400 cursor-pointer shrink-0"
                    >
                      <Code2 className="w-4 h-4" />
                    </button>
                    <input
                      type="text"
                      value={replyDrafts[thread._id] || ''}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [thread._id]: e.target.value }))
                      }
                      placeholder="Write a step-by-step solution (+10 pts)..."
                      className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/15 text-base"
                    />
                    <button
                      type="button"
                      disabled={!(replyDrafts[thread._id] || '').trim() || submittingReplyId === thread._id}
                      onClick={() => void handlePostAnswer(thread._id)}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 dark:bg-[#84CC16] text-white dark:text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Reply</span>
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default DoubtThreadDrawer;
