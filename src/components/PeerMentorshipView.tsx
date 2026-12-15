import React, { useCallback, useEffect, useState } from 'react';
import {
  GraduationCap,
  Star,
  Calendar,
  Clock,
  CheckCircle2,
  X,
  Sparkles,
  UserCheck,
  Search,
  MessageCircle,
  Award,
  ShieldCheck,
  Check,
  UserPlus,
} from 'lucide-react';
import { MentorBookingDoc, PeerMentorDoc, UserDoc } from '../types.js';
import {
  applyAsMentor,
  bookMentorSession,
  getPeerMentors,
  sendFriendRequest,
  respondFriendRequest,
  updateMentorshipSessionStatus,
} from '../services/api.js';

const FOCUS_AREAS = [
  'All Focus Areas',
  'DSA & Coding',
  'Core Theory & Labs',
  'Mid-Sem / End-Sem Strategy',
  'GATE & Research',
  'Projects & Hackathons',
];

interface PeerMentorshipViewProps {
  currentUser?: UserDoc | null;
  onMessageMentor?: (mentor: { userKey: string; name: string; email: string; branch: string; semester: number }) => void;
}

export const PeerMentorshipView: React.FC<PeerMentorshipViewProps> = ({
  currentUser,
  onMessageMentor,
}) => {
  const [branchFilter, setBranchFilter] = useState<string>('');
  const [focusArea, setFocusArea] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'directory' | 'sessions'>('directory');

  const [mentors, setMentors] = useState<PeerMentorDoc[]>([]);
  const [myMentorProfile, setMyMentorProfile] = useState<PeerMentorDoc | null>(null);
  const [myMenteeSessions, setMyMenteeSessions] = useState<MentorBookingDoc[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<MentorBookingDoc[]>([]);
  const [loading, setLoading] = useState(true);

  // Booking Sheet State
  const [bookingMentor, setBookingMentor] = useState<PeerMentorDoc | null>(null);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [topic, setTopic] = useState('');
  const [notes, setNotes] = useState('');

  // Become a Mentor Sheet State
  const [showApplySheet, setShowApplySheet] = useState(false);
  const [applyBranch, setApplyBranch] = useState<'CSE' | 'DSAI' | 'ECE'>('CSE');
  const [applySemester, setApplySemester] = useState<number>(5);
  const [applyBadge, setApplyBadge] = useState('Verified IIIT-NR Senior');
  const [applyFocusAreas, setApplyFocusAreas] = useState<string[]>(['DSA & Coding', 'Core Theory & Labs']);
  const [applyTags, setApplyTags] = useState('Algorithms, DBMS, End-Sem Strategy');
  const [applyBio, setApplyBio] = useState('');
  const [applySlots, setApplySlots] = useState('Today 6:30 PM, Tomorrow 5:00 PM, Sat 11:00 AM');

  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3200);
  };

  const loadMentors = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getPeerMentors({
        branch: branchFilter,
        focusArea: focusArea === 'All Focus Areas' ? '' : focusArea,
        q: searchQuery,
      });
      setMentors(data.mentors);
      setMyMentorProfile(data.myMentorProfile);
      setMyMenteeSessions(data.myMenteeSessions);
      setIncomingRequests(data.incomingMentorRequests);
      if (data.myMentorProfile) {
        setApplyBranch(data.myMentorProfile.branch);
        setApplySemester(data.myMentorProfile.semester);
        setApplyBadge(data.myMentorProfile.cgpaOrRankBadge);
        setApplyFocusAreas(data.myMentorProfile.focusAreas || []);
        setApplyTags((data.myMentorProfile.expertiseTags || []).join(', '));
        setApplyBio(data.myMentorProfile.bio || '');
        setApplySlots((data.myMentorProfile.availableSlots || []).join(', '));
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [branchFilter, focusArea, searchQuery]);

  useEffect(() => {
    void loadMentors();
  }, [loadMentors]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingMentor || !topic.trim() || !selectedSlot || submitting) return;
    setSubmitting(true);
    try {
      await bookMentorSession({
        studentName: currentUser?.name || 'Campus Student',
        studentEmail: currentUser?.email || '',
        mentorId: bookingMentor._id,
        topic: topic.trim(),
        preferredSlot: selectedSlot,
        notes: notes.trim(),
      });
      setBookingMentor(null);
      setTopic('');
      setNotes('');
      showToast(`15-Min Session requested with ${bookingMentor.name}!`);
      await loadMentors();
    } catch (err: any) {
      showToast(err?.message || 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplyMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await applyAsMentor({
        name: currentUser?.name || 'IIIT-NR Senior',
        email: currentUser?.email || '',
        branch: applyBranch,
        semester: applySemester,
        cgpaOrRankBadge: applyBadge,
        focusAreas: applyFocusAreas,
        expertiseTags: applyTags.split(',').map((t) => t.trim()).filter(Boolean),
        bio: applyBio.trim(),
        availableSlots: applySlots.split(',').map((s) => s.trim()).filter(Boolean),
        isActive: true,
      });
      setShowApplySheet(false);
      showToast('Your Verified Mentor Profile is now live!');
      await loadMentors();
    } catch (err: any) {
      showToast(err?.message || 'Failed to register mentor profile');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSessionStatus = async (
    sessionId: string,
    status: 'accepted' | 'completed' | 'declined'
  ) => {
    setSubmitting(true);
    try {
      await updateMentorshipSessionStatus(sessionId, status);
      showToast(
        status === 'accepted'
          ? 'Session accepted & Study Circle 1-on-1 DM linked!'
          : status === 'completed'
          ? 'Session marked completed!'
          : 'Session declined.'
      );
      await loadMentors();
    } catch (err: any) {
      showToast(err?.message || 'Failed to update session');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMessageMentor = async (mentor: PeerMentorDoc) => {
    // Ensure Study Circle connection exists so 1-on-1 DM opens smoothly
    try {
      await sendFriendRequest({
        requesterName: currentUser?.name || 'Campus Student',
        requesterEmail: currentUser?.email || '',
        requesterBranch: currentUser?.department || 'CSE',
        requesterSemester: currentUser?.semester || 3,
        recipient: {
          userKey: mentor.userKey,
          name: mentor.name,
          email: mentor.email,
          handle: `@${mentor.name.toLowerCase().replace(/\s+/g, '')}`,
          branch: mentor.branch,
          semester: mentor.semester,
        },
      }).catch(() => null);
      await respondFriendRequest(mentor.userKey, 'accept').catch(() => null);
    } catch {
      // ignore
    }
    onMessageMentor?.({
      userKey: mentor.userKey,
      name: mentor.name,
      email: mentor.email,
      branch: mentor.branch,
      semester: mentor.semester,
    });
  };

  const totalSessionsCount = myMenteeSessions.length + incomingRequests.length;

  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {toast && (
        <div className="fixed bottom-24 md:bottom-6 right-4 z-50 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-bold shadow-xl border border-white/10 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-lime-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Hero Header */}
      <div className="rounded-2xl sm:rounded-3xl p-5 sm:p-6 bg-gradient-to-br from-indigo-950 via-slate-900 to-cyan-950 dark:bg-none dark:bg-slate-950/85 border border-cyan-400/20 dark:border-white/10 text-white shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/30 text-cyan-300 text-[10px] font-extrabold uppercase tracking-wider">
              <GraduationCap className="w-3 h-3" />
              <span>IIIT-NR Peer Mentorship</span>
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              Connect with Verified IIIT-NR Senior Mentors
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Book 15-min 1-on-1 sessions, message seniors directly in Study Circle DMs, or apply to become a verified mentor.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('directory')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                viewMode === 'directory'
                  ? 'bg-[#84CC16] text-slate-950'
                  : 'bg-white/10 hover:bg-white/15 text-white'
              }`}
            >
              Mentor Directory
            </button>
            <button
              type="button"
              onClick={() => setViewMode('sessions')}
              className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                viewMode === 'sessions'
                  ? 'bg-[#22D3EE] text-slate-950'
                  : 'bg-white/10 hover:bg-white/15 text-white'
              }`}
            >
              My Sessions ({totalSessionsCount})
            </button>
            <button
              type="button"
              onClick={() => setShowApplySheet(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer transition"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{myMentorProfile ? 'Edit Mentor Profile' : 'Become a Mentor'}</span>
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'directory' ? (
        <>
          {/* Filter & Search Bar */}
          <div className="rounded-2xl p-4 bg-white/95 dark:bg-slate-950/85 border border-slate-200/80 dark:border-white/10 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search mentors by name, subject (CS201, VLSI, MA101)..."
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {['', 'CSE', 'DSAI', 'ECE'].map((b) => (
                  <button
                    key={b || 'all'}
                    type="button"
                    onClick={() => setBranchFilter(b)}
                    className={`shrink-0 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition ${
                      branchFilter === b
                        ? 'bg-indigo-600 dark:bg-[#84CC16] text-white dark:text-slate-950'
                        : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {b || 'All Branches'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pb-0.5">
              {FOCUS_AREAS.map((area) => {
                const active = (area === 'All Focus Areas' && !focusArea) || focusArea === area;
                return (
                  <button
                    key={area}
                    type="button"
                    onClick={() => setFocusArea(area === 'All Focus Areas' ? '' : area)}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                      active
                        ? 'bg-cyan-500/15 border-cyan-400 text-indigo-700 dark:text-cyan-300'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {area}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mentor Profile Cards */}
          {loading ? (
            <div className="py-12 text-center text-xs text-slate-500">Loading verified mentors...</div>
          ) : mentors.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500">
              No mentors match your filters. Try clearing the search or focus area.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mentors.map((m) => (
                <div
                  key={m._id}
                  className="rounded-2xl p-5 bg-white/95 dark:bg-slate-950/85 backdrop-blur-md border border-slate-200/80 dark:border-white/10 shadow-sm hover:border-indigo-300 dark:hover:border-cyan-400/50 transition flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-600 to-cyan-500 text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-md">
                          {m.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                              {m.name}
                            </h3>
                            {m.isVerifiedMentor && (
                              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold">
                                <ShieldCheck className="w-3 h-3" />
                                Verified Mentor
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                            <span className="text-[11px] font-bold text-indigo-600 dark:text-cyan-300">
                              {m.branch} • Sem {m.semester}
                            </span>
                            {m.email?.endsWith('@iiitnr.edu.in') && (
                              <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 font-mono">
                                @iiitnr.edu.in
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-500">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          <span>{m.rating.toFixed(1)}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">
                          {m.verifiedAnswersCount} answers
                        </div>
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-400/10 border border-amber-200/70 dark:border-amber-400/25 text-amber-800 dark:text-amber-300 text-[11px] font-bold">
                      <Award className="w-3.5 h-3.5" />
                      <span>{m.cgpaOrRankBadge} • {m.totalSessionsHelped} sessions helped</span>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {m.bio}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {m.expertiseTags.map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-white/10 text-indigo-700 dark:text-cyan-300 text-[10px] font-bold"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                      <Clock className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span>Slots: {m.availableSlots.join(' • ')}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setBookingMentor(m);
                        setSelectedSlot(m.availableSlots[0] || '');
                        setTopic('');
                        setNotes('');
                      }}
                      className="py-2.5 px-3 rounded-xl bg-indigo-600 dark:bg-[#84CC16] hover:opacity-95 text-white dark:text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      <span>Book 15-Min</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleMessageMentor(m)}
                      className="py-2.5 px-3 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/15 text-slate-900 dark:text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Message Mentor</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        /* My Sessions & Mentor Dashboard */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-2xl p-4 sm:p-5 bg-white/95 dark:bg-slate-950/85 border border-slate-200/80 dark:border-white/10 space-y-3">
            <h2 className="text-sm font-extrabold flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
              <span>My Booked Sessions (as Junior)</span>
            </h2>
            {myMenteeSessions.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">No sessions booked yet.</p>
            ) : (
              myMenteeSessions.map((s) => (
                <div
                  key={s._id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-white/10 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold">{s.mentorName}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-indigo-100 dark:bg-cyan-500/20 text-indigo-700 dark:text-cyan-300">
                      {s.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{s.topic}</p>
                  <p className="text-[11px] text-slate-400">{s.preferredSlot}</p>
                </div>
              ))
            )}
          </div>

          <div className="rounded-2xl p-4 sm:p-5 bg-white/95 dark:bg-slate-950/85 border border-slate-200/80 dark:border-white/10 space-y-3">
            <h2 className="text-sm font-extrabold flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-500" />
              <span>Incoming Mentor Requests</span>
            </h2>
            {incomingRequests.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No incoming requests yet. Register as a Mentor to receive bookings!
              </p>
            ) : (
              incomingRequests.map((s) => (
                <div
                  key={s._id}
                  className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/70 dark:border-white/10 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold">{s.menteeName}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300">
                      {s.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{s.topic}</p>
                  <p className="text-[11px] text-slate-400">{s.preferredSlot}</p>
                  <div className="flex items-center gap-2 pt-1">
                    {s.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleSessionStatus(s._id, 'accepted')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Accept &amp; Link DM</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleSessionStatus(s._id, 'declined')}
                          className="px-3 py-1.5 rounded-lg bg-rose-100 text-rose-700 text-xs font-bold cursor-pointer"
                        >
                          Decline
                        </button>
                      </>
                    )}
                    {s.status === 'accepted' && (
                      <button
                        type="button"
                        onClick={() => void handleSessionStatus(s._id, 'completed')}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Mark Completed
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Slide-Up Sheet: Book 15-Min Session */}
      {bookingMentor && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/70 backdrop-blur-sm p-0 md:p-4"
          onClick={() => setBookingMentor(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full md:max-w-md rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#090D16] border border-slate-200 dark:border-white/15 p-5 space-y-4 max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Book 15-Min Session • {bookingMentor.name}</h3>
              <button
                type="button"
                onClick={() => setBookingMentor(null)}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleBook} className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-xs font-bold">Select Time Slot</label>
                <div className="flex flex-wrap gap-2">
                  {bookingMentor.availableSlots.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setSelectedSlot(slot)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                        selectedSlot === slot
                          ? 'bg-[#84CC16] text-slate-950'
                          : 'bg-slate-100 dark:bg-slate-900'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Topic / Doubt (e.g. CS201 DP Recurrence or End-Sem plan)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
              />

              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes or specific PYQ year..."
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
              />

              <button
                type="submit"
                disabled={submitting || !topic.trim()}
                className="w-full py-3 rounded-xl bg-indigo-600 dark:bg-[#84CC16] text-white dark:text-slate-950 text-sm font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submitting ? 'Booking...' : 'Confirm 15-Min Session'}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Slide-Up Sheet: Become a Mentor */}
      {showApplySheet && (
        <div
          className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-slate-950/70 backdrop-blur-sm p-0 md:p-4"
          onClick={() => setShowApplySheet(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full md:max-w-lg rounded-t-3xl md:rounded-3xl bg-white dark:bg-[#090D16] border border-slate-200 dark:border-white/15 p-5 space-y-4 max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold">Become a Verified IIIT-NR Mentor</h3>
              <button
                type="button"
                onClick={() => setShowApplySheet(false)}
                className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleApplyMentor} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={applyBranch}
                  onChange={(e) => setApplyBranch(e.target.value as 'CSE' | 'DSAI' | 'ECE')}
                  className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
                >
                  <option value="CSE">CSE</option>
                  <option value="DSAI">DSAI</option>
                  <option value="ECE">ECE</option>
                </select>
                <select
                  value={applySemester}
                  onChange={(e) => setApplySemester(Number(e.target.value))}
                  className="px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
                >
                  {[3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>Sem {s}</option>
                  ))}
                </select>
              </div>

              <input
                type="text"
                value={applyBadge}
                onChange={(e) => setApplyBadge(e.target.value)}
                placeholder="Rank / CGPA Badge (e.g. 9.2 CGPA • Top 10)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
              />

              <div className="space-y-1.5">
                <span className="text-xs font-bold">Focus Areas</span>
                <div className="flex flex-wrap gap-1.5">
                  {FOCUS_AREAS.slice(1).map((area) => {
                    const selected = applyFocusAreas.includes(area);
                    return (
                      <button
                        key={area}
                        type="button"
                        onClick={() =>
                          setApplyFocusAreas((prev) =>
                            selected ? prev.filter((a) => a !== area) : [...prev, area]
                          )
                        }
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                          selected
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {area}
                      </button>
                    );
                  })}
                </div>
              </div>

              <input
                type="text"
                value={applyTags}
                onChange={(e) => setApplyTags(e.target.value)}
                placeholder="Expertise tags (comma-separated)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
              />

              <textarea
                rows={2}
                required
                value={applyBio}
                onChange={(e) => setApplyBio(e.target.value)}
                placeholder="Short bio: what subjects or exam strategies can you help with?"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
              />

              <input
                type="text"
                value={applySlots}
                onChange={(e) => setApplySlots(e.target.value)}
                placeholder="Available slots (comma-separated)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
              />

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-[#84CC16] text-slate-950 text-sm font-extrabold cursor-pointer"
              >
                {submitting ? 'Saving...' : 'Save & Publish Mentor Profile'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PeerMentorshipView;
