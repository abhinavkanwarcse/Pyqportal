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
import { ResourceDoc, UserDoc, ServerStatus } from "./types.js";
import {
  getResources,
  getUsers,
  getServerStatus,
  upvoteResource,
} from "./services/api.js";
import {
  Sparkles,
  GraduationCap,
  Linkedin,
  Mail,
  ExternalLink,
  Compass,
  LayoutGrid,
  Trophy,
  Upload,
  Loader2,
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

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>("browse");
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [resources, setResources] = useState<ResourceDoc[]>([]);
  const [users, setUsers] = useState<UserDoc[]>([]);
  const [status, setStatus] = useState<ServerStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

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
    setIsRoleModalOpen(false);
    setActiveSection("browse");
    setEntryView("portal");
    setShowLoginGate(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const [roleModalInitialView, setRoleModalInitialView] = useState<
    "select" | "admin-login"
  >("select");

  // Filters State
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

  // Reset Filters
  const handleResetFilters = () => {
    setSearch("");
    setBranch("");
    setSemester("");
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
          className={`relative min-h-screen flex flex-col font-sans bg-transparent ${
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
      />

      {/* Main Content Area with Smooth Section Transitions & Lazy Suspense */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8">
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
                />
              )}

              {activeSection === "browse" && (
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
                  onStartQuiz={(res) => setQuizResource(res)}
                  onOpenUpload={() => setActiveSection("upload")}
                />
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
                  onClearContext={() => setAiContextResource(null)}
                  onUpvote={handleUpvote}
                />
              )}

              {activeSection === "leaderboard" && <LeaderboardView />}

              {activeSection === "docs" && <BackendDocs status={status} />}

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
        onClose={() => setQuizResource(null)}
        onOpenLeaderboard={() => setActiveSection("leaderboard")}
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
              <span className="font-semibold text-slate-900 dark:text-[#F8FAFC] bg-slate-100 dark:bg-[#111827] px-2 py-0.5 rounded-md border border-slate-200/80 dark:border-[#334155]">
                Anurag Dewangan
              </span>
              <span className="text-slate-300 dark:text-[#334155] mx-1 hidden sm:inline">•</span>
              <span className="text-slate-400 dark:text-[#94A3B8] font-medium">Team:</span>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-[#2563EB]/20 text-indigo-700 dark:text-[#F8FAFC] font-medium border border-indigo-100 dark:border-[#22D3EE]/35 text-[11px]">
                  Sudeeshna
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-[#2563EB]/20 text-indigo-700 dark:text-[#F8FAFC] font-medium border border-indigo-100 dark:border-[#22D3EE]/35 text-[11px]">
                  Abhinav Kanwar
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-[#2563EB]/20 text-indigo-700 dark:text-[#F8FAFC] font-medium border border-indigo-100 dark:border-[#22D3EE]/35 text-[11px]">
                  Dimple Stylee
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-[#2563EB]/20 text-indigo-700 dark:text-[#F8FAFC] font-medium border border-indigo-100 dark:border-[#22D3EE]/35 text-[11px]">
                  Pavani Yadav
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <a
                id="author-linkedin-link"
                href="https://www.linkedin.com/in/anurag-dewangan-builds"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 hover:bg-blue-100 font-medium transition border border-blue-200 text-xs shadow-2xs"
                title="Connect with Anurag Dewangan on LinkedIn"
              >
                <Linkedin className="w-3.5 h-3.5 fill-current" />
                <span>LinkedIn</span>
                <ExternalLink className="w-3 h-3 opacity-70" />
              </a>

              <a
                id="author-email-link"
                href="mailto:anuragdewangan06@gmail.com"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 font-medium transition border border-slate-200 text-xs"
                title="Contact Anurag Dewangan via Email"
              >
                <Mail className="w-3.5 h-3.5 text-slate-500" />
                <span>Contact</span>
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Mobile 1-Tap Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-[#04070F]/95 backdrop-blur-xl border-t border-sky-100 dark:border-white/10 px-1.5 py-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] grid grid-cols-5 gap-0.5"
      >
        {[
          { id: "browse" as NavSection, label: "Browse", icon: Compass },
          { id: "dashboard" as NavSection, label: "Overview", icon: LayoutGrid },
          { id: "ai-helper" as NavSection, label: "AI Study", icon: Sparkles },
          { id: "leaderboard" as NavSection, label: "Ranks", icon: Trophy },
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
              className={`flex flex-col items-center justify-center py-1 rounded-xl text-[10px] font-semibold transition cursor-pointer ${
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
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="flex flex-col items-center justify-center py-1 rounded-xl text-[10px] font-bold text-[#0F172A] bg-[#84CC16] shadow-xs cursor-pointer"
        >
          <Upload className="w-4 h-4 mb-0.5" />
          <span>Upload</span>
        </button>
      </nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
