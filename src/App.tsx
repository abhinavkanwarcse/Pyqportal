import React, { useState, useEffect, useCallback, lazy, Suspense } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Navbar, NavSection } from "./components/Navbar.js";
import { SidebarDrawer } from "./components/SidebarDrawer.js";
import { ResourceBrowser } from "./components/ResourceBrowser.js";
import { RoleSelectionModal } from "./components/RoleSelectionModal.js";
import { UploadModal } from "./components/UploadModal.js";
import { QuizModal } from "./components/QuizModal.js";
import { LandingPage } from "./components/LandingPage.js";
import { AuthPage, AuthSuccessPayload } from "./components/AuthPage.js";
import { LoginGateTransition } from "./components/LoginGateTransition.js";
import { ThemeOceanBackground } from "./components/ThemeOceanBackground.js";
import { ApkUpdateChecker } from "./components/ApkUpdateChecker.js";
import { ResourceDoc, UserDoc, ServerStatus, UserAccessStatus } from "./types.js";
import {
  getResources,
  getUsers,
  getServerStatus,
  upvoteResource,
  getUserAccessStatus,
  getStudentProfile,
  pingServerHealth,
} from "./services/api.js";
import {
  Sparkles,
  GraduationCap,
  Mail,
  Phone,
  Compass,
  LayoutGrid,
  Trophy,
  Upload,
  Loader2,
  CalendarCheck,
  Users,
} from "lucide-react";

const Dashboard = lazy(() =>
  import("./components/Dashboard.js").then((m) => ({ default: m.Dashboard }))
);
const UploadForm = lazy(() =>
  import("./components/UploadForm.js").then((m) => ({ default: m.UploadForm }))
);
const AiStudyHelper = lazy(() =>
  import("./components/AiStudyHelper.js").then((m) => ({ default: m.AiStudyHelper }))
);
const LeaderboardView = lazy(() =>
  import("./components/LeaderboardView.js").then((m) => ({ default: m.LeaderboardView }))
);
const BackendDocs = lazy(() =>
  import("./components/BackendDocs.js").then((m) => ({ default: m.BackendDocs }))
);
const AdminDashboard = lazy(() =>
  import("./components/AdminDashboard.js").then((m) => ({ default: m.AdminDashboard }))
);
const PlannerView = lazy(() =>
  import("./components/PlannerView.js").then((m) => ({ default: m.PlannerView }))
);
const ProfileView = lazy(() =>
  import("./components/ProfileView.js").then((m) => ({ default: m.ProfileView }))
);
const SocialCircleView = lazy(() =>
  import("./components/SocialCircleView.js").then((m) => ({ default: m.SocialCircleView }))
);
const PeerMentorshipView = lazy(() =>
  import("./components/PeerMentorshipView.js").then((m) => ({ default: m.PeerMentorshipView }))
);
const SettingsView = lazy(() =>
  import("./components/SettingsView.js").then((m) => ({ default: m.SettingsView }))
);
import { QrShareModal } from "./components/QrShareModal.js";
import { EducationalSponsorsStrip } from "./components/EducationalSponsorsStrip.js";
import { DoubtThreadDrawer } from "./components/DoubtThreadDrawer.js";
import { QrScannerModal } from "./components/QrScannerModal.js";
import { BrainChallengeModal } from "./components/BrainChallengeModal.js";
import { ProSubscriptionModal } from "./components/ProSubscriptionModal.js";
import { getOfflineResources } from "./services/offlineVault.js";
import { WifiOff } from "lucide-react";

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>("browse");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [resources, setResources] = useState<ResourceDoc[]>([]);
  const [users, setUsers] = useState<UserDoc[]>([]);
  const [activeProfile, setActiveProfile] = useState<UserDoc | null>(null);
  const [status, setStatus] = useState<ServerStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [qrShareResource, setQrShareResource] = useState<ResourceDoc | null>(null);
  const [doubtResource, setDoubtResource] = useState<ResourceDoc | null>(null);
  const [quizFocusTopic, setQuizFocusTopic] = useState<string | null>(null);
  const [isQrScannerOpen, setIsQrScannerOpen] = useState(false);
  const [brainChallengeResource, setBrainChallengeResource] = useState<ResourceDoc | null>(null);
  const [isProModalOpen, setIsProModalOpen] = useState(false);
  const [accessStatus, setAccessStatus] = useState<UserAccessStatus>({
    unlockedResourceIds: [],
    brainGameWins: 0,
    isProSubscriber: false,
    proExpiryDate: null,
  });

  useEffect(() => {
    void pingServerHealth();
    getUserAccessStatus().then(setAccessStatus).catch(() => null);
  }, []);

  // Automatically expire Pro Pass right at proExpiryDate even if tab stays open
  useEffect(() => {
    if (!accessStatus.isProSubscriber || !accessStatus.proExpiryDate) return;
    const msLeft = new Date(accessStatus.proExpiryDate).getTime() - Date.now();
    if (!Number.isFinite(msLeft) || msLeft <= 0) {
      setAccessStatus((prev) => ({
        ...prev,
        isProSubscriber: false,
        proPlan: null,
        proExpiryDate: null,
      }));
      return;
    }
    const maxDelay = Math.min(msLeft, 2147483647);
    const timer = window.setTimeout(() => {
      void getUserAccessStatus().then(setAccessStatus).catch(() => null);
    }, maxDelay);
    return () => window.clearTimeout(timer);
  }, [accessStatus.isProSubscriber, accessStatus.proExpiryDate]);
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== "undefined" ? !navigator.onLine : false
  );

  useEffect(() => {
    const goOffline = () => {
      setIsOffline(true);
      getOfflineResources().then((offlineDocs) => {
        if (offlineDocs.length > 0) {
          setResources((prev) => (prev.length > 0 ? prev : offlineDocs));
        }
      });
    };
    const goOnline = () => setIsOffline(false);
    window.addEventListener("offline", goOffline);
    window.addEventListener("online", goOnline);
    return () => {
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("online", goOnline);
    };
  }, []);

  // Role-Based Access Control State
  const [userRole, setUserRole] = useState<"student" | "admin" | null>(() => {
    const savedRole = (sessionStorage.getItem("academia_user_role") ||
      localStorage.getItem("academia_user_role")) as "student" | "admin" | null;
    const savedAdminKey =
      sessionStorage.getItem("academia_admin_key") ||
      localStorage.getItem("academia_admin_key");
    if (savedRole === "admin" && savedAdminKey) {
      return "admin";
    }
    if (savedRole === "student") {
      return "student";
    }
    return null;
  });

  const [adminKey, setAdminKey] = useState<string>(() => {
    return (
      sessionStorage.getItem("academia_admin_key") ||
      localStorage.getItem("academia_admin_key") ||
      ""
    );
  });

  // Entry View State: LandingPage -> AuthPage -> Main Portal
  const [entryView, setEntryView] = useState<"landing" | "auth" | "portal">(() => {
    const hasRole =
      sessionStorage.getItem("academia_user_role") ||
      localStorage.getItem("academia_user_role");
    return hasRole ? "portal" : "landing";
  });

  // Portal Dark Mode State (Night Obsidian design for all post-login pages; Landing & Auth stay independent)
  const [portalTheme, setPortalTheme] = useState<"dark" | "light">(() => {
    try {
      const saved = localStorage.getItem("academia_portal_theme");
      return saved === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });

  const handleTogglePortalTheme = () => {
    const next = portalTheme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("academia_portal_theme", next);
    } catch {
      // ignore storage errors
    }
    setPortalTheme(next);
  };

  // Modal is opened automatically on root visit if role is not chosen yet
  const [isRoleModalOpen, setIsRoleModalOpen] = useState<boolean>(false);
  const [showLoginGate, setShowLoginGate] = useState<boolean>(false);

  const handleLandingGetStarted = () => {
    setEntryView("auth");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAuthBack = () => {
    setEntryView("landing");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleAuthSuccess = (payload: AuthSuccessPayload) => {
    setUserRole("student");
    setAdminKey("");
    sessionStorage.setItem("academia_user_role", "student");
    sessionStorage.removeItem("academia_admin_key");
    if (payload.rememberMe) {
      localStorage.setItem("academia_user_role", "student");
    } else {
      localStorage.removeItem("academia_user_role");
    }
    setBranch(payload.branch);
    setSemester(String(payload.semester));
    void getStudentProfile().then((p) => {
      setActiveProfile({
        _id: 'active',
        name: p.name,
        email: p.email,
        role: 'student',
        department: p.department || p.branch,
        semester: p.semester,
      });
    });
    setIsRoleModalOpen(false);
    setActiveSection("browse");
    setEntryView("portal");
    setShowLoginGate(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const [roleModalInitialView, setRoleModalInitialView] = useState<
    "select" | "admin-login"
  >("select");

  useEffect(() => {
    if (entryView !== "portal") return;
    getStudentProfile()
      .then((p) => {
        if (p.semester) {
          setSemester((prev) => prev || String(p.semester));
        }
        setActiveProfile({
          _id: "active",
          name: p.name,
          email: p.email,
          role: userRole === "admin" ? "admin" : "student",
          department: p.department || p.branch,
          semester: p.semester,
        });
      })
      .catch(() => null);
  }, [entryView, userRole]);

  const handleProfileSavedSync = (p: { name: string; email: string; branch: string; semester: number; department?: string }) => {
    if (p.branch) setBranch(p.branch);
    if (p.semester) setSemester(String(p.semester));
    setActiveProfile({
      _id: "active",
      name: p.name,
      email: p.email,
      role: userRole === "admin" ? "admin" : "student",
      department: p.department || p.branch,
      semester: p.semester,
    });
  };
  const [search, setSearch] = useState("");
  const [branch, setBranch] = useState("");
  const [semester, setSemester] = useState("");
  const [subjectCode, setSubjectCode] = useState("");
  const [category, setCategory] = useState("");
  const [year, setYear] = useState("");
  const [courseType, setCourseType] = useState("");
  const [sort, setSort] = useState("latest");

  // Context for AI Assistant & AI Quiz
  const [aiContextResource, setAiContextResource] =
    useState<ResourceDoc | null>(null);
  const [quizResource, setQuizResource] = useState<ResourceDoc | null>(null);

  // Handle Student Role Selection
  const handleSelectStudent = () => {
    setUserRole("student");
    setAdminKey("");
    sessionStorage.setItem("academia_user_role", "student");
    sessionStorage.removeItem("academia_admin_key");
    setIsRoleModalOpen(false);
    setActiveSection("browse");
  };

  // Handle Admin Role Authentication Success
  const handleAdminAuthenticated = (verifiedKey: string) => {
    setUserRole("admin");
    setAdminKey(verifiedKey);
    sessionStorage.setItem("academia_user_role", "admin");
    sessionStorage.setItem("academia_admin_key", verifiedKey);
    setIsRoleModalOpen(false);
    setActiveSection("admin");
  };

  // Role Switcher Handlers
  const handleOpenRoleSwitcher = () => {
    setRoleModalInitialView("select");
    setIsRoleModalOpen(true);
  };

  const handleOpenAdminLogin = () => {
    setRoleModalInitialView("admin-login");
    setIsRoleModalOpen(true);
  };

  // Handle Logout (Clears all session/local credentials and returns user to landing page)
  const handleLogout = () => {
    setUserRole(null);
    setAdminKey("");
    sessionStorage.removeItem("academia_user_role");
    sessionStorage.removeItem("academia_admin_key");
    sessionStorage.removeItem("academia_auth_token");
    localStorage.removeItem("academia_user_role");
    localStorage.removeItem("academia_admin_key");
    localStorage.removeItem("academia_auth_token");
    setActiveSection("browse");
    setRoleModalInitialView("select");
    setIsRoleModalOpen(false);
    setIsSidebarOpen(false);
    setEntryView("landing");
  };

  // Fetch Server status
  const fetchStatus = async () => {
    try {
      const data = await getServerStatus();
      setStatus(data);
    } catch (e) {
      console.warn("Status endpoint error:", e);
    }
  };

  // Fetch Users
  const fetchUsers = async () => {
    try {
      const data = await getUsers();
      setUsers(data);
    } catch (e) {
      console.warn("Users endpoint error:", e);
    }
  };

  // Fetch Resources with current filters
  const fetchResourcesData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getResources({
        branch,
        semester,
        subjectCode,
        category,
        sort,
        year,
        courseType,
      });
      setResources(data);
    } catch (err) {
      console.error("Error fetching resources:", err);
    } finally {
      setLoading(false);
    }
  }, [branch, semester, subjectCode, category, sort, year, courseType]);

  useEffect(() => {
    fetchStatus();
    fetchUsers();
  }, []);

  useEffect(() => {
    fetchResourcesData();
  }, [fetchResourcesData]);

  // Handle Upvote action
  const handleUpvote = async (id: string) => {
    try {
      const updated = await upvoteResource(id);
      setResources((prev) =>
        prev.map((item) => (item._id === id ? updated : item)),
      );
    } catch (err) {
      console.error("Error upvoting resource:", err);
      throw err;
    }
  };

  // Reset Filters (keep user's own semester active)
  const handleResetFilters = () => {
    setSearch("");
    setBranch("");
    setSemester(activeProfile?.semester ? String(activeProfile.semester) : "");
    setSubjectCode("");
    setCategory("");
    setYear("");
    setCourseType("");
    setSort("latest");
  };

  // Navigate from Dashboard to Browse or AI
  const handleDashboardNavigate = (
    section: "browse" | "upload" | "ai-helper",
    filterParams?: { branch?: string; semester?: string; category?: string },
  ) => {
    if (filterParams?.branch !== undefined) {
      setBranch(filterParams.branch);
    }
    if (filterParams?.semester) {
      setSemester(filterParams.semester);
    }
    if (filterParams?.category) {
      setCategory(filterParams.category);
    }
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Pre-load AI Assistant with selected Resource
  const handleAskAi = (resource: ResourceDoc) => {
    setAiContextResource(resource);
    setActiveSection("ai-helper");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <AnimatePresence mode="wait">
      {entryView === "landing" && (
        <motion.div
          key="landing"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="overflow-x-hidden max-w-full"
        >
          <LandingPage onGetStarted={handleLandingGetStarted} />
        </motion.div>
      )}

      {entryView === "auth" && (
        <motion.div
          key="auth"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.25 }}
          className="overflow-x-hidden max-w-full"
        >
          <AuthPage onBack={handleAuthBack} onAuthSuccess={handleAuthSuccess} />
        </motion.div>
      )}

      {entryView === "portal" && (
        <motion.div
          key="portal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className={`relative min-h-screen flex flex-col font-sans bg-transparent overflow-x-hidden max-w-full ${
            portalTheme === "dark"
              ? "dark text-[#F8FAFC] selection:bg-[#84CC16] selection:text-[#0F172A]"
              : "text-slate-900 selection:bg-indigo-100 selection:text-indigo-800"
          }`}
        >
      {/* Live Dual-Horizon Ocean Tide Background (Day & Night Mode) */}
      <ThemeOceanBackground theme={portalTheme} />

      {/* Starboard Emerald Wingtip Edge Glow on Right Viewport Edge (Night Mode) */}
      <div
        aria-hidden="true"
        className="hidden dark:block pointer-events-none fixed right-0 inset-y-0 w-px bg-gradient-to-b from-transparent via-emerald-400/40 to-transparent z-30"
      />
      {/* Cyber-Gate Opening Transition (Unmounts completely after 0.75s) */}
      {showLoginGate && (
        <LoginGateTransition
          isOpen={showLoginGate}
          theme={portalTheme}
          onComplete={() => setShowLoginGate(false)}
        />
      )}

      {/* Slide-Out Sidebar Drawer */}
      <SidebarDrawer
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        userRole={userRole}
        onLogout={handleLogout}
        onOpenAdminLogin={handleOpenAdminLogin}
        onReplayIntro={() => setShowLoginGate(true)}
        onBiometricUnlock={() => setShowLoginGate(true)}
        branch={branch}
        setBranch={setBranch}
        category={category}
        setCategory={setCategory}
        status={status}
        totalResourcesCount={resources.length}
      />

      {/* Minimalist Top Application Navbar */}
      <Navbar
        onOpenSidebar={() => setIsSidebarOpen(true)}
        search={search}
        setSearch={setSearch}
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        branch={branch}
        semester={semester}
        userRole={userRole}
        themeMode={portalTheme === "dark" ? "exam" : "day"}
        onToggleTheme={handleTogglePortalTheme}
        onOpenRoleSwitcher={() => setIsRoleModalOpen(true)}
        onOpenUploadModal={() => setIsModalOpen(true)}
        onOpenQrScanner={() => setIsQrScannerOpen(true)}
        isProSubscriber={accessStatus.isProSubscriber}
        onOpenProModal={() => setIsProModalOpen(true)}
      />

      {/* Automatic Offline Mode Status Banner */}
      {isOffline && (
        <div className="relative z-20 bg-amber-500/95 dark:bg-amber-950/90 text-slate-950 dark:text-amber-200 border-b border-amber-600/30 dark:border-amber-400/30 px-4 py-2 text-xs font-bold flex items-center justify-center gap-2">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Offline Mode — Viewing Saved PYQs</span>
        </div>
      )}

      {/* Main Content Area with Smooth Section Transitions & Lazy Suspense */}
      <main className="relative z-10 flex-1 max-w-7xl w-full min-w-0 overflow-x-hidden mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 pb-24 pb-safe md:pb-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeSection}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            <Suspense
              fallback={
                <div className="py-20 flex flex-col items-center justify-center gap-2 text-xs font-semibold text-slate-500 dark:text-cyan-300">
                  <Loader2 className="w-6 h-6 animate-spin" />
                  <span>Loading view...</span>
                </div>
              }
            >
              {activeSection === "dashboard" && (
                <Dashboard
                  resources={resources}
                  users={users}
                  onNavigate={handleDashboardNavigate}
                  onUpvote={handleUpvote}
                  onAskAi={handleAskAi}
                  onStartQuiz={(res) => {
                    setQuizFocusTopic(null);
                    setQuizResource(res);
                  }}
                  onDrillWeakTopic={(res, topic) => {
                    setQuizFocusTopic(topic);
                    setQuizResource(res);
                  }}
                  onShareQr={(res) => setQrShareResource(res)}
                  onOpenDoubts={(res) => setDoubtResource(res)}
                  accessStatus={accessStatus}
                  onUnlockMilestone={(res) => setBrainChallengeResource(res)}
                  onOpenProModal={() => setIsProModalOpen(true)}
                  onOpenLeaderboard={() => setActiveSection("leaderboard")}
                  onOpenCircles={() => setActiveSection("circles")}
                />
              )}

              {activeSection === "browse" && (
                <div className="space-y-5">
                  <EducationalSponsorsStrip
                    bannerOnly
                    isProSubscriber={accessStatus.isProSubscriber}
                    onOpenProModal={() => setIsProModalOpen(true)}
                    onBrowsePyqs={() => setActiveSection("browse")}
                    onOpenCircles={() => setActiveSection("circles")}
                    onOpenScanner={() => setActiveSection("upload")}
                    onOpenLeaderboard={() => setActiveSection("leaderboard")}
                    onPlayGames={() => {
                      const lockedMilestone = resources.find((r) => r.accessTier === "milestone");
                      if (lockedMilestone) setBrainChallengeResource(lockedMilestone);
                    }}
                  />
                  <ResourceBrowser
                  resources={resources}
                  loading={loading}
                  search={search}
                  setSearch={setSearch}
                  branch={branch}
                  setBranch={setBranch}
                  semester={semester}
                  setSemester={setSemester}
                  subjectCode={subjectCode}
                  setSubjectCode={setSubjectCode}
                  category={category}
                  setCategory={setCategory}
                  year={year}
                  setYear={setYear}
                  courseType={courseType}
                  setCourseType={setCourseType}
                  sort={sort}
                  setSort={setSort}
                  onReset={handleResetFilters}
                  onUpvote={handleUpvote}
                  onAskAi={handleAskAi}
                  onStartQuiz={(res) => {
                    setQuizFocusTopic(null);
                    setQuizResource(res);
                  }}
                  onShareQr={(res) => setQrShareResource(res)}
                  onOpenDoubts={(res) => setDoubtResource(res)}
                  onOpenQrScanner={() => setIsQrScannerOpen(true)}
                  accessStatus={accessStatus}
                  onUnlockMilestone={(res) => setBrainChallengeResource(res)}
                  onOpenProModal={() => setIsProModalOpen(true)}
                  onOpenUpload={() => setActiveSection("upload")}
                />
                </div>
              )}

              {activeSection === "upload" && (
                <div className="space-y-6">
                  <UploadForm
                    users={users}
                    onSuccess={() => {
                      fetchResourcesData();
                      setActiveSection("browse");
                    }}
                    onCancel={() => setActiveSection("browse")}
                  />
                </div>
              )}

              {activeSection === "ai-helper" && (
                <AiStudyHelper
                  initialResource={aiContextResource}
                  resources={resources}
                  onClearContext={() => setAiContextResource(null)}
                  onUpvote={handleUpvote}
                />
              )}

              {activeSection === "leaderboard" && <LeaderboardView />}

              {activeSection === "profile" && (
                <ProfileView
                  accessStatus={accessStatus}
                  portalTheme={portalTheme}
                  onToggleTheme={handleTogglePortalTheme}
                  onOpenProModal={() => setIsProModalOpen(true)}
                  onLogout={handleLogout}
                  onProfileSaved={handleProfileSavedSync}
                />
              )}

              {activeSection === "planner" && (
                <PlannerView
                  initialBranch={branch}
                  initialSemester={semester}
                  onFindUnitPyqs={({ branch: b, semester: s, search: q }) => {
                    setBranch(b);
                    setSemester(s);
                    if (q) setSearch(q);
                    setActiveSection("browse");
                  }}
                />
              )}

              {activeSection === "circles" && (
                <SocialCircleView
                  currentUser={activeProfile}
                  userRole={userRole}
                  adminKey={adminKey}
                  initialBranch={branch}
                  initialSemester={semester}
                  resources={resources}
                  onOpenAdminLogin={handleOpenAdminLogin}
                  onStartQuiz={(res) => setQuizResource(res)}
                />
              )}

              {activeSection === "mentors" && (
                <PeerMentorshipView
                  currentUser={activeProfile}
                  onMessageMentor={() => setActiveSection("circles")}
                />
              )}

              {activeSection === "docs" && <BackendDocs status={status} />}

              {activeSection === "settings" && (
                <SettingsView
                  themeMode={portalTheme === "dark" ? "exam" : "day"}
                  onToggleTheme={handleTogglePortalTheme}
                  currentUser={activeProfile}
                  userRole={userRole}
                  accessStatus={accessStatus}
                  onOpenProfile={() => setActiveSection("profile")}
                  onOpenProModal={() => setIsProModalOpen(true)}
                  onSwitchRole={() => {
                    setRoleModalInitialView("select");
                    setIsRoleModalOpen(true);
                  }}
                />
              )}

              {activeSection === "admin" && (
                <AdminDashboard
                  adminKey={adminKey}
                  onResourceDeleted={() => {
                    fetchResourcesData();
                    fetchStatus();
                  }}
                  onNavigateToUpload={() => setActiveSection("upload")}
                  onPromptAdminKey={handleOpenAdminLogin}
                  onReturnToStudent={() => {
                    setUserRole("student");
                    setActiveSection("dashboard");
                  }}
                />
              )}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Role Selection Gate / Switcher Modal */}
      <RoleSelectionModal
        isOpen={isRoleModalOpen}
        canDismiss={userRole !== null}
        onClose={
          userRole !== null ? () => setIsRoleModalOpen(false) : undefined
        }
        onSelectStudent={handleSelectStudent}
        onAdminAuthenticated={handleAdminAuthenticated}
        initialView={roleModalInitialView}
      />

      {/* Global Quick Upload Modal (if triggered from anywhere) */}
      <UploadModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          fetchResourcesData();
        }}
        users={users}
      />

      {/* 5-Min AI Quiz Modal */}
      <QuizModal
        resource={quizResource}
        focusTopic={quizFocusTopic}
        onClose={() => {
          setQuizResource(null);
          setQuizFocusTopic(null);
        }}
        onOpenLeaderboard={() => setActiveSection("leaderboard")}
        onDrillWeakTopic={(res, topic) => {
          setQuizFocusTopic(topic);
          setQuizResource(res);
        }}
      />

      {/* Instant QR Code Share Modal */}
      <QrShareModal
        resource={qrShareResource}
        onClose={() => setQrShareResource(null)}
      />

      {/* Peer Mentorship Q&A (PYQ Doubt Threads) Drawer */}
      <DoubtThreadDrawer
        resource={doubtResource}
        currentUser={activeProfile}
        onClose={() => setDoubtResource(null)}
        onPointsAwarded={() => fetchResourcesData()}
      />

      {/* Mobile QR Camera Scanner Modal */}
      <QrScannerModal
        isOpen={isQrScannerOpen}
        onClose={() => setIsQrScannerOpen(false)}
        onDetectedUrl={(rawUrl) => {
          if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) {
            window.open(rawUrl, "_blank", "noopener,noreferrer");
            return;
          }
          setSearch(rawUrl);
          setActiveSection("browse");
        }}
      />

      {/* Brain Games Arena Modal (Play to Unlock) */}
      <BrainChallengeModal
        resource={brainChallengeResource}
        onClose={() => setBrainChallengeResource(null)}
        onUnlocked={(next) => {
          setAccessStatus(next);
          fetchResourcesData();
        }}
      />

      {/* AcademiaPYQ Pro Monthly Subscription Modal */}
      <ProSubscriptionModal
        isOpen={isProModalOpen}
        isProSubscriber={accessStatus.isProSubscriber}
        proExpiryDate={accessStatus.proExpiryDate}
        proPlan={accessStatus.proPlan}
        currentUser={users[0] || null}
        onClose={() => setIsProModalOpen(false)}
        onSubscribed={(next) => setAccessStatus(next)}
      />

      {/* Modern Footer */}
      <footer className="relative z-10 border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#04070F]/85 dark:backdrop-blur-xl py-8 pb-24 lg:pb-8 mt-16 text-slate-500 dark:text-[#94A3B8] text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="flex items-center space-x-3">
            <div className="w-9 h-9 rounded-xl bg-linear-to-tr from-indigo-600 to-indigo-500 dark:from-[#4F46E5] dark:to-[#2563EB] flex items-center justify-center text-white shadow-sm shadow-indigo-200 dark:shadow-[#2563EB]/30">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-slate-800 dark:text-[#F8FAFC] text-sm tracking-tight">
                AcademiaPYQ
              </span>
              <p className="text-[11px] text-slate-400 dark:text-[#94A3B8]">
                Academic Resource & Previous Year Question Repository for
                College Students
              </p>
            </div>
          </div>

          <div
            id="creator-attribution"
            className="flex flex-col sm:flex-row items-center sm:items-center gap-3.5 text-slate-700 dark:text-[#CBD5E1] text-xs text-center sm:text-left"
          >
            <div className="flex flex-wrap items-center justify-center gap-1.5 text-slate-600 dark:text-[#CBD5E1]">
              <span className="text-slate-400 dark:text-[#94A3B8] font-medium">Created by</span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-[#2563EB]/20 text-indigo-700 dark:text-[#F8FAFC] font-medium border border-indigo-100 dark:border-[#22D3EE]/35 text-[11px]">
                Anurag Dewangan
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-[#2563EB]/20 text-indigo-700 dark:text-[#F8FAFC] font-medium border border-indigo-100 dark:border-[#22D3EE]/35 text-[11px]">
                Sudeeshna
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-[#2563EB]/20 text-indigo-700 dark:text-[#F8FAFC] font-medium border border-indigo-100 dark:border-[#22D3EE]/35 text-[11px]">
                Abhinav Kanwar
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-[#2563EB]/20 text-indigo-700 dark:text-[#F8FAFC] font-medium border border-indigo-100 dark:border-[#22D3EE]/35 text-[11px]">
                Pavani Yadav
              </span>
              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-[#2563EB]/20 text-indigo-700 dark:text-[#F8FAFC] font-medium border border-indigo-100 dark:border-[#22D3EE]/35 text-[11px]">
                Dimple Stylee
              </span>
            </div>

            <div className="flex flex-col items-center sm:items-end gap-1.5">
              <span className="text-[11px] font-medium text-slate-500 dark:text-[#94A3B8]">
                Need help, have a PYQ request, or found a bug?
              </span>
              <div className="flex flex-wrap items-center justify-center sm:justify-end gap-2">
                <a
                  id="author-email-link"
                  href="mailto:anuragdewangan06@gmail.com"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 font-medium transition border border-slate-200 dark:border-white/10 text-xs"
                  title="Contact Anurag Dewangan via Email"
                >
                  <Mail className="w-3.5 h-3.5 text-slate-500 dark:text-[#22D3EE]" />
                  <span>Anurag Dewangan</span>
                </a>
                <a
                  id="abhinav-email-link"
                  href="mailto:abhinavkamal889@gmail.com"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 font-medium transition border border-slate-200 dark:border-white/10 text-xs"
                  title="Contact Abhinav Kanwar (abhinavkamal889@gmail.com)"
                >
                  <Mail className="w-3.5 h-3.5 text-slate-500 dark:text-[#22D3EE]" />
                  <span>Abhinav Kanwar</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Thumb-Zone Mobile Bottom Navigation Bar (md:hidden) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/90 dark:bg-[#04070F]/90 backdrop-blur-xl border-t border-sky-100 dark:border-white/10 px-2 pt-1.5 pb-[calc(0.35rem+env(safe-area-inset-bottom))] grid grid-cols-5 items-end gap-1 shadow-[0_-8px_30px_rgba(15,23,42,0.08)]"
      >
        {[
          { id: "dashboard" as NavSection, label: "Overview", icon: LayoutGrid },
          { id: "browse" as NavSection, label: "Browse", icon: Compass },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveSection(item.id);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center py-1 rounded-xl text-[10px] font-semibold transition cursor-pointer ${
                isActive
                  ? "text-indigo-600 dark:text-cyan-300 bg-indigo-50/80 dark:bg-cyan-500/15"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span>{item.label}</span>
            </button>
          );
        })}

        {/* Raised Central Electric-Lime + Upload Button */}
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          aria-label="Upload Notes or PYQ"
          className="min-h-[44px] min-w-[44px] flex flex-col items-center justify-center -mt-4 cursor-pointer"
        >
          <span className="w-12 h-12 rounded-2xl bg-[#84CC16] text-[#0F172A] shadow-lg shadow-[#84CC16]/35 flex items-center justify-center border-2 border-white dark:border-[#04070F] active:scale-95 transition">
            <Upload className="w-5 h-5 stroke-[2.4]" />
          </span>
          <span className="text-[10px] font-bold text-slate-700 dark:text-lime-300 mt-0.5">
            Upload
          </span>
        </button>

        {[
          { id: "planner" as NavSection, label: "Planner", icon: CalendarCheck },
          { id: "circles" as NavSection, label: "Circles", icon: Users },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveSection(item.id);
                window.scrollTo({ top: 0, behavior: "smooth" });
              }}
              className={`min-h-[44px] min-w-[44px] flex flex-col items-center justify-center py-1 rounded-xl text-[10px] font-semibold transition cursor-pointer ${
                isActive
                  ? "text-indigo-600 dark:text-cyan-300 bg-indigo-50/80 dark:bg-cyan-500/15"
                  : "text-slate-500 dark:text-slate-400"
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
      <ApkUpdateChecker />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
