import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  Circle,
  Search,
  Sparkles,
  BookOpen,
  Layers,
  Cpu,
  BrainCircuit,
  Radio,
  Timer,
  Play,
  Pause,
  RotateCcw,
  Flame,
  Plus,
  Trash2,
  ClipboardList,
  CalendarDays,
  CheckSquare,
} from 'lucide-react';
import {
  AcademicBranch,
  AssignmentDeadlineItem,
  ExamTimetableItem,
  HabitItem,
} from '../types.js';
import { getPlannerProgress, savePlannerProgress, pingStudyStreak } from '../services/api.js';

interface PlannerViewProps {
  initialBranch?: string;
  initialSemester?: string;
  onFindUnitPyqs: (params: { branch: string; semester: string; search?: string }) => void;
}

interface SyllabusUnit {
  id: string;
  unitNumber: number;
  title: string;
  topics: string;
  searchHint: string;
}

const BRANCH_UNITS: Record<string, SyllabusUnit[]> = {
  CSE: [
    {
      id: 'unit-1',
      unitNumber: 1,
      title: 'Asymptotic Analysis & Core Data Structures',
      topics: 'Master Theorem, Recurrences, Trees, Heaps & Hashing',
      searchHint: 'Algorithms',
    },
    {
      id: 'unit-2',
      unitNumber: 2,
      title: 'Graph Algorithms & Dynamic Programming',
      topics: 'BFS/DFS, Dijkstra, Bellman-Ford, MST, DP & Greedy',
      searchHint: 'Graph',
    },
    {
      id: 'unit-3',
      unitNumber: 3,
      title: 'Operating Systems: Scheduling & Memory',
      topics: 'CPU Scheduling, Deadlocks, Paging, LRU & Virtual Memory',
      searchHint: 'Operating Systems',
    },
    {
      id: 'unit-4',
      unitNumber: 4,
      title: 'DBMS: Normalization, Transactions & Indexing',
      topics: 'ER Modeling, BCNF, ACID Properties, 2PL & B+ Trees',
      searchHint: 'DBMS',
    },
    {
      id: 'unit-5',
      unitNumber: 5,
      title: 'Computer Networks & Theory of Computation',
      topics: 'TCP/UDP, Routing, Congestion Control, Automata & NP',
      searchHint: 'Networks',
    },
  ],
  DSAI: [
    {
      id: 'unit-1',
      unitNumber: 1,
      title: 'Probability, Distributions & Linear Algebra',
      topics: 'Bayes Theorem, Eigenvalues, SVD & Multivariate Stats',
      searchHint: 'Probability',
    },
    {
      id: 'unit-2',
      unitNumber: 2,
      title: 'Supervised Learning & Optimization',
      topics: 'Linear/Logistic Regression, SVM, Trees & Gradient Descent',
      searchHint: 'Machine Learning',
    },
    {
      id: 'unit-3',
      unitNumber: 3,
      title: 'Neural Networks & Deep Learning',
      topics: 'Backpropagation, CNNs, RNNs, Transformers & Regularization',
      searchHint: 'Deep Learning',
    },
    {
      id: 'unit-4',
      unitNumber: 4,
      title: 'Unsupervised Learning & Data Engineering',
      topics: 'K-Means, PCA, PyTorch Pipelines & Big Data Analytics',
      searchHint: 'PyTorch',
    },
    {
      id: 'unit-5',
      unitNumber: 5,
      title: 'Natural Language Processing & Model Evaluation',
      topics: 'Embeddings, Attention, ROC-AUC, Bias-Variance & Deployment',
      searchHint: 'Data',
    },
  ],
  ECE: [
    {
      id: 'unit-1',
      unitNumber: 1,
      title: 'Signals, Systems & Fourier Analysis',
      topics: 'LTI Systems, Convolution, Fourier & Laplace Transforms',
      searchHint: 'Signals',
    },
    {
      id: 'unit-2',
      unitNumber: 2,
      title: 'Digital Signal Processing & Filter Design',
      topics: 'DFT/FFT, Z-Transform, FIR & IIR Filter Realization',
      searchHint: 'DSP',
    },
    {
      id: 'unit-3',
      unitNumber: 3,
      title: 'Analog Electronics & Network Theorems',
      topics: 'BJT/MOSFET Biasing, Op-Amps, Feedback & Frequency Response',
      searchHint: 'Electronics',
    },
    {
      id: 'unit-4',
      unitNumber: 4,
      title: 'VLSI Design & Digital Logic Circuits',
      topics: 'CMOS Inverter, Combinational/Sequential Logic & Timing',
      searchHint: 'VLSI',
    },
    {
      id: 'unit-5',
      unitNumber: 5,
      title: 'Microprocessors, Embedded Systems & IoT',
      topics: '8086 Architecture, Interrupts, Interfacing & IoT Protocols',
      searchHint: 'Microprocessors',
    },
  ],
};

function getDefaultExamDate(): string {
  const d = new Date(Date.now() + 14 * 86400000);
  return d.toISOString().slice(0, 10);
}

export const PlannerView: React.FC<PlannerViewProps> = ({
  initialBranch,
  initialSemester,
  onFindUnitPyqs,
}) => {
  const [branch, setBranch] = useState<AcademicBranch>(
    initialBranch === 'DSAI' || initialBranch === 'ECE' ? initialBranch : 'CSE'
  );
  const [semester, setSemester] = useState<number>(
    initialSemester && Number(initialSemester) >= 1 && Number(initialSemester) <= 8
      ? Number(initialSemester)
      : 4
  );
  const [examType, setExamType] = useState<'Mid-Sem' | 'End-Sem'>('End-Sem');
  const [examDate, setExamDate] = useState<string>(getDefaultExamDate);
  const [completedUnits, setCompletedUnits] = useState<string[]>([]);
  const [habits, setHabits] = useState<HabitItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentDeadlineItem[]>([]);
  const [examTimetable, setExamTimetable] = useState<ExamTimetableItem[]>([]);
  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [newAssignTitle, setNewAssignTitle] = useState('');
  const [newAssignSubject, setNewAssignSubject] = useState('');
  const [newAssignDue, setNewAssignDue] = useState(getDefaultExamDate);
  const [newExamCode, setNewExamCode] = useState('');
  const [newExamName, setNewExamName] = useState('');
  const [newExamDate, setNewExamDate] = useState(getDefaultExamDate);
  const [newExamTime, setNewExamTime] = useState('09:30 AM - 12:30 PM');
  const [newExamRoom, setNewExamRoom] = useState('Block A • LH-1');
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);

  const todayKey = new Date().toISOString().slice(0, 10);

  const DEFAULT_HABITS: HabitItem[] = [
    { id: 'hab-pyq', title: 'Solve 1 Previous Year Question Paper', streak: 0, lastCompletedDate: '' },
    { id: 'hab-pomo', title: 'Complete 25m Deep Focus Sprint', streak: 0, lastCompletedDate: '' },
    { id: 'hab-quiz', title: 'Attempt Daily Mixed AI Quiz', streak: 0, lastCompletedDate: '' },
  ];

  useEffect(() => {
    let active = true;
    setLoading(true);
    getPlannerProgress(branch, semester)
      .then((data) => {
        if (!active) return;
        setExamType(data.examType === 'Mid-Sem' ? 'Mid-Sem' : 'End-Sem');
        setExamDate(data.examDate || getDefaultExamDate());
        setCompletedUnits(Array.isArray(data.completedUnits) ? data.completedUnits : []);
        setHabits(
          Array.isArray(data.habits) && data.habits.length > 0 ? data.habits : DEFAULT_HABITS
        );
        setAssignments(Array.isArray(data.assignments) ? data.assignments : []);
        setExamTimetable(Array.isArray(data.examTimetable) ? data.examTimetable : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [branch, semester]);

  const units = BRANCH_UNITS[branch];
  const completedCount = units.filter((u) => completedUnits.includes(u.id)).length;
  const progressPercent = Math.round((completedCount / units.length) * 100);

  const countdown = useMemo(() => {
    if (!examDate) return { days: 0, hours: 0, passed: false };
    const target = new Date(`${examDate}T09:00:00`);
    const diffMs = target.getTime() - Date.now();
    if (diffMs <= 0) return { days: 0, hours: 0, passed: true };
    const days = Math.floor(diffMs / 86400000);
    const hours = Math.floor((diffMs % 86400000) / 3600000);
    return { days, hours, passed: false };
  }, [examDate]);

  const persistUpdate = async (
    nextExamType: 'Mid-Sem' | 'End-Sem',
    nextExamDate: string,
    nextUnits: string[],
    nextHabits: HabitItem[] = habits,
    nextAssignments: AssignmentDeadlineItem[] = assignments,
    nextTimetable: ExamTimetableItem[] = examTimetable
  ) => {
    setSaving(true);
    try {
      await savePlannerProgress({
        branch,
        semester,
        examType: nextExamType,
        examDate: nextExamDate,
        completedUnits: nextUnits,
        habits: nextHabits,
        assignments: nextAssignments,
        examTimetable: nextTimetable,
      });
    } finally {
      setSaving(false);
    }
  };

  const toggleHabitToday = (habitId: string) => {
    const next = habits.map((h) => {
      if (h.id !== habitId) return h;
      const doneToday = h.lastCompletedDate === todayKey;
      return {
        ...h,
        lastCompletedDate: doneToday ? '' : todayKey,
        streak: doneToday ? Math.max(0, h.streak - 1) : h.streak + 1,
      };
    });
    setHabits(next);
    void persistUpdate(examType, examDate, completedUnits, next, assignments, examTimetable);
  };

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitTitle.trim()) return;
    const next: HabitItem[] = [
      ...habits,
      { id: `hab-${Date.now()}`, title: newHabitTitle.trim(), streak: 0, lastCompletedDate: '' },
    ];
    setHabits(next);
    setNewHabitTitle('');
    void persistUpdate(examType, examDate, completedUnits, next, assignments, examTimetable);
  };

  const handleDeleteHabit = (habitId: string) => {
    const next = habits.filter((h) => h.id !== habitId);
    setHabits(next);
    void persistUpdate(examType, examDate, completedUnits, next, assignments, examTimetable);
  };

  const handleAddAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAssignTitle.trim()) return;
    const next: AssignmentDeadlineItem[] = [
      ...assignments,
      {
        id: `asg-${Date.now()}`,
        title: newAssignTitle.trim(),
        subjectCode: newAssignSubject.trim().toUpperCase() || 'COURSE',
        dueDate: newAssignDue,
        completed: false,
      },
    ];
    setAssignments(next);
    setNewAssignTitle('');
    setNewAssignSubject('');
    void persistUpdate(examType, examDate, completedUnits, habits, next, examTimetable);
  };

  const toggleAssignment = (id: string) => {
    const next = assignments.map((a) => (a.id === id ? { ...a, completed: !a.completed } : a));
    setAssignments(next);
    void persistUpdate(examType, examDate, completedUnits, habits, next, examTimetable);
  };

  const deleteAssignment = (id: string) => {
    const next = assignments.filter((a) => a.id !== id);
    setAssignments(next);
    void persistUpdate(examType, examDate, completedUnits, habits, next, examTimetable);
  };

  const handleAddExamRow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExamCode.trim() || !newExamName.trim()) return;
    const next: ExamTimetableItem[] = [
      ...examTimetable,
      {
        id: `exam-${Date.now()}`,
        subjectCode: newExamCode.trim().toUpperCase(),
        subjectName: newExamName.trim(),
        examDate: newExamDate,
        timeSlot: newExamTime.trim() || '09:30 AM - 12:30 PM',
        room: newExamRoom.trim() || 'Academic Block A',
      },
    ].sort((a, b) => a.examDate.localeCompare(b.examDate));
    setExamTimetable(next);
    setNewExamCode('');
    setNewExamName('');
    void persistUpdate(examType, examDate, completedUnits, habits, assignments, next);
  };

  const deleteExamRow = (id: string) => {
    const next = examTimetable.filter((item) => item.id !== id);
    setExamTimetable(next);
    void persistUpdate(examType, examDate, completedUnits, habits, assignments, next);
  };

  const toggleUnit = (unitId: string) => {
    const isAdding = !completedUnits.includes(unitId);
    const nextUnits = isAdding
      ? [...completedUnits, unitId]
      : completedUnits.filter((u) => u !== unitId);
    setCompletedUnits(nextUnits);
    void persistUpdate(examType, examDate, nextUnits);
    if (isAdding) {
      void pingStudyStreak('syllabus').then(() => {
        window.dispatchEvent(new Event('academia-streak-updated'));
      });
    }
  };

  // Lightweight 25m Study / 5m Break Pomodoro Timer
  const [pomoMode, setPomoMode] = useState<'study' | 'break'>('study');
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [pomoRunning, setPomoRunning] = useState<boolean>(false);
  const [sessionsDone, setSessionsDone] = useState<number>(() => {
    try {
      return Number(localStorage.getItem('academia_pomo_sessions') || '0');
    } catch {
      return 0;
    }
  });
  const [pomoNote, setPomoNote] = useState<string>('');

  useEffect(() => {
    if (!pomoRunning) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setPomoRunning(false);
          if (pomoMode === 'study') {
            setSessionsDone((s) => {
              const next = s + 1;
              try {
                localStorage.setItem('academia_pomo_sessions', String(next));
              } catch {
                // ignore
              }
              return next;
            });
            void pingStudyStreak('pomodoro').then((res) => {
              window.dispatchEvent(new Event('academia-streak-updated'));
              setPomoNote(
                res.awardedPoints > 0
                  ? `Focus session logged! +${res.awardedPoints} daily streak pts`
                  : 'Focus session logged to your daily streak!'
              );
            });
            setPomoMode('break');
            return 5 * 60;
          }
          setPomoNote('Break complete! Ready for another 25m sprint.');
          setPomoMode('study');
          return 25 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [pomoRunning, pomoMode]);

  const switchPomoMode = (mode: 'study' | 'break') => {
    setPomoRunning(false);
    setPomoMode(mode);
    setSecondsLeft(mode === 'study' ? 25 * 60 : 5 * 60);
    setPomoNote('');
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60)
      .toString()
      .padStart(2, '0');
    const s = (sec % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const handleExamTypeChange = (nextType: 'Mid-Sem' | 'End-Sem') => {
    setExamType(nextType);
    void persistUpdate(nextType, examDate, completedUnits);
  };

  const handleDateChange = (nextDate: string) => {
    setExamDate(nextDate);
    void persistUpdate(examType, nextDate, completedUnits);
  };

  const branchOptions: { id: AcademicBranch; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'CSE', label: 'CSE', icon: Cpu },
    { id: 'DSAI', label: 'DSAI', icon: BrainCircuit },
    { id: 'ECE', label: 'ECE', icon: Radio },
  ];

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* 1. Exam Countdown Hero Bar */}
      <div className="rounded-2xl sm:rounded-3xl p-4 sm:p-6 bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 dark:bg-none dark:bg-slate-950/85 dark:backdrop-blur-md text-white border border-indigo-800/40 dark:border-white/10 shadow-xl flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/20 dark:bg-[#22D3EE]/15 text-indigo-200 dark:text-[#22D3EE] border border-indigo-400/30 dark:border-[#22D3EE]/40 text-[11px] font-bold">
            <CalendarClock className="w-3.5 h-3.5" />
            <span>Syllabus &amp; Exam Countdown Planner</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {branch} • Semester {semester} ({examType})
          </h1>
          <p className="text-xs sm:text-sm text-indigo-200/85 dark:text-[#CBD5E1]">
            Track Unit 1–5 syllabus completion and jump directly to matching PYQs for any unit.
          </p>
        </div>

        {/* Countdown Controls */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 bg-white/10 dark:bg-[#090D16] border border-white/15 dark:border-[#334155] rounded-2xl p-3 sm:p-3.5 shrink-0">
          <div className="flex items-center gap-1 bg-black/25 rounded-xl p-1">
            {(['Mid-Sem', 'End-Sem'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => handleExamTypeChange(t)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                  examType === t
                    ? 'bg-[#84CC16] text-[#0F172A]'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <input
            type="date"
            value={examDate}
            onChange={(e) => handleDateChange(e.target.value)}
            aria-label="Target exam date"
            className="px-2.5 py-1.5 rounded-xl bg-white/15 dark:bg-[#111827] border border-white/20 dark:border-[#334155] text-xs font-semibold text-white focus:outline-none focus:ring-2 focus:ring-[#22D3EE]"
          />

          <div className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-extrabold font-mono tabular-nums">
            {countdown.passed
              ? 'Exam Day!'
              : `${countdown.days}d ${countdown.hours}h left`}
          </div>
        </div>
      </div>

      {/* 1b. Lightweight Focus / Pomodoro Timer */}
      <div className="bg-white/95 dark:bg-slate-950/80 backdrop-blur-md rounded-xl sm:rounded-2xl px-4 py-3.5 sm:px-5 border border-sky-100 dark:border-white/10 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-cyan-500/15 text-indigo-600 dark:text-cyan-400 flex items-center justify-center shrink-0">
            <Timer className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-[#F8FAFC]">
                Focus Pomodoro Timer
              </h2>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                <Flame className="w-3 h-3" />
                <span>{sessionsDone} logged</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-[#CBD5E1]">
              {pomoNote || 'Complete a 25m sprint to log study activity toward your daily streak.'}
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <div className="flex items-center rounded-xl bg-slate-100 dark:bg-[#090D16] p-1 border border-slate-200/80 dark:border-[#334155]">
            <button
              type="button"
              onClick={() => switchPomoMode('study')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                pomoMode === 'study'
                  ? 'bg-indigo-600 dark:bg-cyan-500 text-white dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              25m Study
            </button>
            <button
              type="button"
              onClick={() => switchPomoMode('break')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                pomoMode === 'break'
                  ? 'bg-emerald-600 dark:bg-lime-400 text-white dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              5m Break
            </button>
          </div>

          <span className="px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-[#090D16] text-white dark:text-[#22D3EE] border border-slate-800 dark:border-[#334155] font-mono text-sm font-extrabold tabular-nums">
            {formatTimer(secondsLeft)}
          </span>

          <button
            type="button"
            onClick={() => setPomoRunning((r) => !r)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 dark:bg-[#84CC16] dark:hover:opacity-90 text-white dark:text-[#0F172A] text-xs font-bold transition cursor-pointer"
          >
            {pomoRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{pomoRunning ? 'Pause' : 'Start'}</span>
          </button>

          <button
            type="button"
            onClick={() => switchPomoMode(pomoMode)}
            title="Reset Timer"
            aria-label="Reset Pomodoro Timer"
            className="p-1.5 rounded-xl border border-slate-200 dark:border-[#334155] text-slate-500 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#111827] transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Branch & Semester Filter + Completion Progress Bar */}
      <div className="bg-white/95 dark:bg-slate-950/80 backdrop-blur-md rounded-xl sm:rounded-2xl p-4 sm:p-5 border border-sky-100 dark:border-white/10 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          {/* Branch Switcher */}
          <div className="flex flex-wrap items-center gap-2 pb-1">
            <span className="shrink-0 text-[11px] font-bold text-slate-400 dark:text-[#94A3B8] mr-1 inline-flex items-center gap-1">
              <Layers className="w-3.5 h-3.5" />
              Branch:
            </span>
            {branchOptions.map((b) => {
              const Icon = b.icon;
              const active = branch === b.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBranch(b.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                    active
                      ? 'bg-indigo-600 dark:bg-gradient-to-r dark:from-[#4F46E5] dark:to-[#2563EB] text-white border-transparent shadow-xs'
                      : 'bg-slate-50 dark:bg-[#090D16] text-slate-700 dark:text-[#CBD5E1] border-slate-200 dark:border-[#334155] hover:border-indigo-300'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{b.label}</span>
                </button>
              );
            })}
          </div>

          {/* Semester Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pb-1">
            <span className="shrink-0 text-[11px] font-bold text-slate-400 dark:text-[#94A3B8] mr-1">
              Sem:
            </span>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
              <button
                key={sem}
                type="button"
                onClick={() => setSemester(sem)}
                className={`shrink-0 w-8 h-8 sm:w-7 sm:h-7 rounded-lg text-[11px] font-mono font-bold border transition cursor-pointer ${
                  semester === sem
                    ? 'bg-indigo-600 dark:bg-[#22D3EE] text-white dark:text-[#0F172A] border-transparent'
                    : 'bg-slate-50 dark:bg-[#090D16] text-slate-600 dark:text-[#CBD5E1] border-slate-200 dark:border-[#334155]'
                }`}
              >
                {sem}
              </button>
            ))}
          </div>
        </div>

        {/* Live Progress Bar */}
        <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-white/10">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 dark:text-[#F8FAFC] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-[#22D3EE]" />
              Syllabus Completion ({completedCount} / {units.length} Units)
            </span>
            <span className="font-mono font-extrabold text-indigo-600 dark:text-[#84CC16]">
              {saving ? 'Saving...' : `${progressPercent}%`}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-[#090D16] overflow-hidden border border-slate-200/70 dark:border-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-600 via-cyan-500 to-emerald-500 dark:from-[#22D3EE] dark:to-[#84CC16] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* 3. Unit-by-Unit Checklist (Unit 1 to Unit 5) */}
      <div className="space-y-3">
        {loading ? (
          <div className="p-8 text-center rounded-2xl bg-white/95 dark:bg-slate-950/80 border border-sky-100 dark:border-white/10 text-xs font-semibold text-slate-500 dark:text-[#94A3B8]">
            Loading your {branch} Sem {semester} syllabus checklist...
          </div>
        ) : (
          units.map((unit) => {
            const done = completedUnits.includes(unit.id);
            return (
              <div
                key={unit.id}
                className={`rounded-xl sm:rounded-2xl p-3.5 sm:p-4 border backdrop-blur-md transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  done
                    ? 'bg-emerald-50/80 dark:bg-emerald-950/35 border-emerald-200 dark:border-emerald-500/40'
                    : 'bg-white/95 dark:bg-slate-950/80 border-sky-100 dark:border-white/10 hover:border-indigo-300 dark:hover:border-[#22D3EE]/50'
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleUnit(unit.id)}
                  className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                >
                  <span className="mt-0.5 shrink-0">
                    {done ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-[#84CC16]" />
                    ) : (
                      <Circle className="w-5 h-5 text-slate-300 dark:text-[#475569]" />
                    )}
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-[#2563EB]/20 text-indigo-700 dark:text-[#22D3EE] border border-indigo-200 dark:border-[#22D3EE]/35">
                        Unit {unit.unitNumber}
                      </span>
                      <h3
                        className={`text-sm font-bold ${
                          done
                            ? 'line-through text-slate-500 dark:text-[#94A3B8]'
                            : 'text-slate-900 dark:text-[#F8FAFC]'
                        }`}
                      >
                        {unit.title}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-[#CBD5E1] flex items-center gap-1.5">
                      <BookOpen className="w-3 h-3 shrink-0 opacity-70" />
                      <span>{unit.topics}</span>
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onFindUnitPyqs({
                      branch,
                      semester: String(semester),
                      search: unit.searchHint,
                    })
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 dark:bg-[#090D16] hover:bg-indigo-700 dark:hover:border-[#22D3EE] text-white dark:text-[#22D3EE] border border-transparent dark:border-[#22D3EE]/40 transition shrink-0 cursor-pointer"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>Find PYQs for this Unit</span>
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* 3. Daily Habit Tracker + Assignment Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Daily Study Habit Tracker */}
        <div className="rounded-2xl sm:rounded-3xl p-4 sm:p-5 bg-white/95 dark:bg-slate-950/80 border border-sky-100 dark:border-white/10 shadow-sm space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-emerald-600 dark:text-[#84CC16]" />
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                Daily Study Habit Tracker
              </h2>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              {habits.filter((h) => h.lastCompletedDate === todayKey).length}/{habits.length} today
            </span>
          </div>

          <div className="space-y-2">
            {habits.map((h) => {
              const doneToday = h.lastCompletedDate === todayKey;
              return (
                <div
                  key={h.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 transition ${
                    doneToday
                      ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-500/40'
                      : 'bg-slate-50/80 dark:bg-slate-900/60 border-slate-200/70 dark:border-white/10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleHabitToday(h.id)}
                    className="flex items-center gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    {doneToday ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-[#84CC16] shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                    <span
                      className={`text-xs sm:text-sm font-semibold truncate ${
                        doneToday ? 'line-through text-slate-500' : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {h.title}
                    </span>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] font-bold text-amber-600 dark:text-amber-300">
                      🔥 {h.streak}d
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteHabit(h.id)}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                      title="Remove habit"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleAddHabit} className="flex gap-2">
            <input
              type="text"
              value={newHabitTitle}
              onChange={(e) => setNewHabitTitle(e.target.value)}
              placeholder="Add daily habit (e.g. 30m Algo practice)..."
              className="flex-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
            />
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-indigo-600 dark:bg-[#84CC16] text-white dark:text-slate-950 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </form>
        </div>

        {/* Assignment Deadlines */}
        <div className="rounded-2xl sm:rounded-3xl p-4 sm:p-5 bg-white/95 dark:bg-slate-950/80 border border-sky-100 dark:border-white/10 shadow-sm space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-indigo-600 dark:text-cyan-400" />
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                Assignment Deadlines
              </h2>
            </div>
            <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-cyan-500/15 text-indigo-700 dark:text-cyan-300">
              {assignments.filter((a) => !a.completed).length} pending
            </span>
          </div>

          <div className="space-y-2 max-h-56 overflow-y-auto">
            {assignments.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">
                No assignment deadlines added yet for {branch} Sem {semester}.
              </p>
            ) : (
              assignments.map((a) => (
                <div
                  key={a.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                    a.completed
                      ? 'bg-emerald-50/60 dark:bg-emerald-950/25 border-emerald-200/70 dark:border-emerald-500/30'
                      : 'bg-slate-50/80 dark:bg-slate-900/60 border-slate-200/70 dark:border-white/10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleAssignment(a.id)}
                    className="flex items-start gap-2.5 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    {a.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Circle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div
                        className={`text-xs sm:text-sm font-bold truncate ${
                          a.completed ? 'line-through text-slate-500' : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {a.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {a.subjectCode} • Due {a.dueDate}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteAssignment(a.id)}
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddAssignment} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={newAssignTitle}
              onChange={(e) => setNewAssignTitle(e.target.value)}
              placeholder="Assignment title..."
              className="sm:col-span-5 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
            />
            <input
              type="text"
              value={newAssignSubject}
              onChange={(e) => setNewAssignSubject(e.target.value)}
              placeholder="Code (CS201)"
              className="sm:col-span-3 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
            />
            <input
              type="date"
              value={newAssignDue}
              onChange={(e) => setNewAssignDue(e.target.value)}
              className="sm:col-span-4 px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
            />
            <button
              type="submit"
              className="sm:col-span-12 py-2 rounded-xl bg-indigo-600 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Assignment Deadline</span>
            </button>
          </form>
        </div>
      </div>

      {/* 4. Multi-Subject Examination Timetable */}
      <div className="rounded-2xl sm:rounded-3xl p-4 sm:p-5 bg-white/95 dark:bg-slate-950/80 border border-sky-100 dark:border-white/10 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-amber-500" />
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
              {branch} Sem {semester} Examination Timetable
            </h2>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {examTimetable.length} scheduled paper(s)
          </span>
        </div>

        {examTimetable.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-[11px] uppercase text-slate-500">
                  <th className="py-2 pr-3">Code</th>
                  <th className="py-2 pr-3">Subject</th>
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Time</th>
                  <th className="py-2 pr-3">Room</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {examTimetable.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-slate-100 dark:border-white/5"
                  >
                    <td className="py-2.5 pr-3 font-mono font-bold text-indigo-600 dark:text-cyan-300">
                      {row.subjectCode}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-slate-900 dark:text-white">
                      {row.subjectName}
                    </td>
                    <td className="py-2.5 pr-3 font-mono">{row.examDate}</td>
                    <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{row.timeSlot}</td>
                    <td className="py-2.5 pr-3 text-slate-600 dark:text-slate-300">{row.room}</td>
                    <td className="py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => deleteExamRow(row.id)}
                        className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <form onSubmit={handleAddExamRow} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
          <input
            type="text"
            value={newExamCode}
            onChange={(e) => setNewExamCode(e.target.value)}
            placeholder="Code (CS201)"
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
          />
          <input
            type="text"
            value={newExamName}
            onChange={(e) => setNewExamName(e.target.value)}
            placeholder="Subject Name"
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
          />
          <input
            type="date"
            value={newExamDate}
            onChange={(e) => setNewExamDate(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
          />
          <input
            type="text"
            value={newExamTime}
            onChange={(e) => setNewExamTime(e.target.value)}
            placeholder="Time Slot"
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
          />
          <input
            type="text"
            value={newExamRoom}
            onChange={(e) => setNewExamRoom(e.target.value)}
            placeholder="Room"
            className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-white/15 text-base"
          />
          <button
            type="submit"
            className="py-2 px-3 rounded-xl bg-[#84CC16] text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Exam</span>
          </button>
        </form>
      </div>
    </div>
  );
};
