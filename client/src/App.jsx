
import { useMemo, useState, useEffect } from "react";
import {
  Home01Icon,
  Task01Icon,
  Clock01Icon,
  File01Icon,
  Search01Icon,
  Logout01Icon,
  Menu01Icon,
  Cancel01Icon,
  Folder01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import "./App.css";
import Auth from "./Auth";
import StudySessions from "./components/StudySessions";
import BrowseCourses, { MaterialCard } from "./components/BrowseCourses";
import downloadMaterial from "./downloadFile";
import PreviewModal from "./components/PreviewModal";

// Reading the library is public, so these requests only carry a token
// when there is one. Sending "Bearer null" is worse than sending none.
function readHeaders() {
  const token = localStorage.getItem("hilcoelearn-token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// What the sign-in screen promises to open, per page a guest asked for.
const PAGE_REASONS = {
  Dashboard: "your dashboard",
  "My Tasks": "your tasks",
  "Study Sessions": "your study sessions",
};

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState("");
  const [isLoading, setIsLoading] = useState(false); 
  // The dashboard is the landing page for everyone; the library sits
  // right below it in the sidebar.
  const [activePage, setActivePage] = useState("Dashboard");
  const [browseCourse, setBrowseCourse] = useState("");
  // Set when a guest asks for something that needs an account, so the
  // sign-in screen can be shown without throwing away the library.
  const [authPrompt, setAuthPrompt] = useState(false);
  // The page a guest asked for before the sign-in screen appeared; it
  // is opened once they are signed in.
  const [pendingPage, setPendingPage] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState( () => window.innerWidth >= 768);
  // The dashboard quick search seeds the query Browse courses opens
  // with; "Share" bumps uploadRequest so Browse opens its upload form.
  const [heroQuery, setHeroQuery] = useState("");
  const [browseQuery, setBrowseQuery] = useState("");
  const [uploadRequest, setUploadRequest] = useState(0);
  // The signed-in student's sessions, for the "Your week" block.
  const [sessions, setSessions] = useState([]);
  // The material whose file is open in the preview dialog, if any.
  const [previewMaterial, setPreviewMaterial] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [courses, setCourses] = useState([]);
  const [newTask, setNewTask] = useState("");
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [newDescription, setNewDescription] = useState("");
  const [newDueDate, setNewDueDate] = useState("");
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [theme, setTheme] = useState(() => {
  const savedTheme = localStorage.getItem("hilcoelearn-theme");
  return savedTheme || "light";
  });

useEffect(() => {
  localStorage.setItem("hilcoelearn-theme", theme);
}, [theme]);

useEffect(() => {
  async function checkAuth() {
    console.log("Checking authentication...");
    const token = localStorage.getItem("hilcoelearn-token");

    if (!token) {
      setIsCheckingAuth(false);
      return;
    }

    try {
      const response = await fetch(
        "http://localhost:5000/api/users/profile",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error("Session expired");
      }

      const data = await response.json();

      setUser(data.user);
      setIsAuthenticated(true);

    } catch {
      localStorage.removeItem("hilcoelearn-token");
      setUser(null);
      setIsAuthenticated(false);

    } finally {
      setIsCheckingAuth(false);
    }
  }

  checkAuth();
}, []);

  useEffect(() => {
    if (!isAuthenticated) return;

    async function fetchTasks() {
     try {
      const token = localStorage.getItem("hilcoelearn-token");

      const response = await fetch("http://localhost:5000/api/tasks", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to fetch tasks");
      }

      const data = await response.json();

      const formattedTasks = data.tasks.map((task) => ({
        id: task._id,
        title: task.title,
        description: task.description || "",
        dueDate: task.dueDate || "",
        done: task.completed,
        }));

      setTasks(formattedTasks);

     } catch (error) {
      console.error("Error fetching tasks:", error);
     }
   }

   fetchTasks();
 }, [isAuthenticated]);

  useEffect(() => {
    async function fetchMaterials() {
      try {
        const response = await fetch(
          "http://localhost:5000/api/study-materials",
          { headers: readHeaders() }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch study materials");
        }

        const data = await response.json();

        setMaterials(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Error fetching materials:", error);
      }
    }

    fetchMaterials();
  }, []);

  useEffect(() => {
    async function fetchCourses() {
      try {
        const response = await fetch("http://localhost:5000/api/courses", {
          headers: readHeaders(),
        });

        if (!response.ok) {
          throw new Error("Failed to fetch courses");
        }

        const data = await response.json();

        setCourses(Array.isArray(data.courses) ? data.courses : []);
      } catch (error) {
        console.error("Error fetching courses:", error);
      }
    }

    fetchCourses();
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;

    async function fetchSessions() {
      try {
        const token = localStorage.getItem("hilcoelearn-token");

        const response = await fetch(
          "http://localhost:5000/api/study-sessions",
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error("Failed to fetch study sessions");
        }

        setSessions(
          Array.isArray(data.studySessions) ? data.studySessions : []
        );
      } catch (error) {
        console.error("Error fetching sessions:", error);
      }
    }

    fetchSessions();
  }, [isAuthenticated]);

  const recentMaterials = useMemo(
    () =>
      [...materials]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 3),
    [materials]
  );

  async function toggleTask(taskId) {
  const selectedTask = tasks.find((task) => task.id === taskId);

  if (!selectedTask) return;

  try {
    const token = localStorage.getItem("hilcoelearn-token");

    const response = await fetch(
      `http://localhost:5000/api/tasks/${taskId}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          completed: !selectedTask.done,
        }),
      }
    );
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to update task");
    }

    setTasks((currentTasks) =>
      currentTasks.map((task) =>
        task.id === taskId
          ? { ...task, done: data.task.completed }
          : task
      )
    );

  } catch (error) {
    console.error("Error updating task:", error);
    alert(error.message);
  }
}

async function deleteTask(taskId) {
  try {
    const token = localStorage.getItem("hilcoelearn-token");

    const response = await fetch(
      `http://localhost:5000/api/tasks/${taskId}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to delete task");
    }

    setTasks((currentTasks) =>
      currentTasks.filter((task) => task.id !== taskId)
    );

  } catch (error) {
    console.error("Error deleting task:", error);
    alert(error.message);
  }
}
function startEditTask(task) {
  setNewTask(task.title);
  setNewDescription(task.description || "");
  setNewDueDate(
    task.dueDate ? task.dueDate.slice(0, 10) : ""
  );

  setEditingTaskId(task.id);
  setShowTaskForm(true);
}

 
async function addTask(event) {
  event.preventDefault();

  if (!newTask.trim()) return;

  try {
    const token = localStorage.getItem("hilcoelearn-token");

    const isEditing = editingTaskId !== null;

    const url = isEditing
      ? `http://localhost:5000/api/tasks/${editingTaskId}`
      : "http://localhost:5000/api/tasks";

    const response = await fetch(url, {
      method: isEditing ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        title: newTask.trim(),
        description: newDescription.trim(),
        dueDate: newDueDate || null,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.message || "Failed to save task"
      );
    }

    const formattedTask = {
      id: data.task._id,
      title: data.task.title,
      description: data.task.description || "",
      dueDate: data.task.dueDate || "",
      done: data.task.completed,
    };

    if (isEditing) {
      setTasks((currentTasks) =>
        currentTasks.map((task) =>
          task.id === editingTaskId
            ? formattedTask
            : task
        )
      );
    } else {
      setTasks((currentTasks) => [
        formattedTask,
        ...currentTasks,
      ]);
    }

    setNewTask("");
    setNewDescription("");
    setNewDueDate("");
    setEditingTaskId(null);
    setShowTaskForm(false);

  } catch (error) {
    console.error("Error saving task:", error);
    alert(error.message);
  }
}


  // "Your week": everything logged since Monday morning, local time.
  const now = new Date();
  const weekStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - ((now.getDay() + 6) % 7)
  );
  const weekSessions = sessions.filter(
    (session) => new Date(session.date) >= weekStart
  );
  const weekMinutes = weekSessions.reduce(
    (total, session) => total + Number(session.duration || 0),
    0
  );

  // Courses nobody has shared for yet — the dashboard's invitation to
  // contribute.
  const emptyCourses = courses.filter(
    (course) => course.materialCount === 0
  );

  const todayLabel = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const firstName = user?.name?.split(" ")[0] || "there";

  // The dashboard is the landing page and comes first in the sidebar.
  // The library is open to everyone; only the two purely personal
  // pages ask a guest to sign in, while the dashboard shows a
  // sign-in card where its personal data would be.
  const isGuest = !isAuthenticated;
  const navItems = [
    ["Dashboard", Home01Icon, false],
    ["Browse courses", Folder01Icon, false],
    ["My Tasks", Task01Icon, true],
    ["Study Sessions", Clock01Icon, true],
  ];

  const currentPage = activePage;

  // Why the sign-in screen is up, in the guest's own words.
  const authReason = PAGE_REASONS[pendingPage]
    ? `Sign in to open ${PAGE_REASONS[pendingPage]}.`
    : "";

  if (isCheckingAuth) {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <p>Checking your session...</p>
    </div>
  );
}

// Reading the library never needs an account, so the sign-in screen is
// only shown when a guest asks for something that actually does — and
// it says what they are signing in for.
if (authPrompt) {
  return (
    <Auth
      onSubmit={handleAuthSubmit}
      error={authError}
      loading={isLoading}
      reason={authReason}
      onBack={() => {
        setAuthError("");
        setPendingPage("");
        setAuthPrompt(false);
      }}
    />
  );
}
async function handleAuthSubmit(formData) {
  setAuthError("");
  setIsLoading(true);

  try {
    const endpoint = formData.isSignUp ? "register" : "login";

    // Send registration or login request
    const response = await fetch(
      `http://localhost:5000/api/users/${endpoint}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(
          formData.isSignUp
            ? {
                name: formData.name,
                email: formData.email,
                password: formData.password,
              }
            : {
                email: formData.email,
                password: formData.password,
              }
        ),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Authentication failed");
    }

    let loginData = data;

    // Registration does not return a token,
    // so sign in automatically after registration.
    if (formData.isSignUp) {
      const loginResponse = await fetch(
        "http://localhost:5000/api/users/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: formData.email,
            password: formData.password,
          }),
        }
      );

      loginData = await loginResponse.json();

      if (!loginResponse.ok) {
        throw new Error(
          loginData.message || "Account created, but login failed."
        );
      }
    }

    // Save the token
    localStorage.setItem("hilcoelearn-token", loginData.token);
    // Save the user's information
    setUser(loginData.user);

    setIsAuthenticated(true);
    setAuthPrompt(false);
    setAuthError("");
    // Open the page the guest asked for. Prompts that came from the
    // library itself (like "sign in to upload") carry no pending page,
    // so the student stays right where they were.
    if (pendingPage) {
      setActivePage(pendingPage);
    }
    setPendingPage("");

  } catch (error) {
    setAuthError(error.message);
  } finally {
    setIsLoading(false);
  }
}
function handleLogout() {
  localStorage.removeItem("hilcoelearn-token");
  setUser(null);
  setIsAuthenticated(false);
  // Personal data leaves with the student: nothing of theirs stays on
  // screen for a guest or the next account signed in on this device.
  setTasks([]);
  setSessions([]);
  setAuthError("");
  setPendingPage("");
  setAuthPrompt(false);
  // Signing out drops you at the library, not at a personal page that
  // is no longer yours.
  setUploadRequest(0);
  setActivePage("Browse courses");
}

  // Every trip to Browse courses from the dashboard starts clean; only
  // the quick search carries a query over.
  function goBrowse(courseCode = "") {
    setBrowseQuery("");
    setBrowseCourse(courseCode);
    setUploadRequest(0);
    setActivePage("Browse courses");
  }

  // "Share" on an empty course: open that course and its upload form.
  // A guest gets the sign-in prompt instead of a form they cannot use,
  // and stays in the library once signed in.
  function shareCourse(courseCode) {
    if (isGuest) {
      setPendingPage("");
      setAuthError("");
      setAuthPrompt(true);
      return;
    }

    setBrowseQuery("");
    setBrowseCourse(courseCode);
    setUploadRequest((count) => count + 1);
    setActivePage("Browse courses");
  }
  return (
    <div className="app-shell" data-theme={theme}>
<aside
  className={`fixed inset-y-0 left-0 z-50 flex w-[220px] flex-col
    bg-[var(--color-sidebar)] px-[15px] pt-[30px] pb-5
    text-[var(--color-text)] transition-transform duration-300
    md:flex min-[1101px]:w-[250px] min-[1101px]:px-5
    ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
    md:translate-x-0`}
>
  <button
  type="button"
  onClick={() => setSidebarOpen(false)}
  aria-label="Close sidebar"
  className="mb-5 self-end rounded-lg p-2 text-[var(--color-text)] hover:bg-[var(--color-sidebar-hover)] md:hidden"
>
  <HugeiconsIcon icon={Cancel01Icon} size={20} strokeWidth={1.8} />
</button>
  <a
    className="mb-12 ml-[5px] flex items-center gap-3 text-[var(--color-text)]  no-underline"
    href="#dashboard"
    onClick={() => setActivePage("Browse courses")}
  >
   <span className="grid size-[42px] shrink-0 place-items-center rounded-[13px] bg-[var(--color-primary)] text-[23px] font-extrabold text-white">
    H
  </span>

    <span>
      <h1 className="font-['Manrope',sans-serif] text-base font-extrabold tracking-[-0.4px]">
        HilcoeLearn
      </h1>
    </span>
  </a>

  <p className="mb-[13px] ml-3 text-[10px] font-bold tracking-[1.5px] text-[#8d9ab5]">
    WORKSPACE
  </p>

  <nav className="grid gap-2">
    {navItems.map(([page, icon, needsAccount]) => (
      <button
        key={page}
        className={`flex w-full items-center gap-[13px] rounded-[10px] border-0 px-[14px] py-[13px] text-left text-[13px] transition-colors ${
          currentPage === page
            ? "bg-[var(--color-primary)] font-semibold text-[var(--color-background)]"
            :"bg-transparent text-[var(--color-text-secondary)] hover:bg-[var(--color-sidebar-hover)] hover:text-[var(--color-text)]"
        }`}
        onClick={() => {
          // The library and the dashboard are open to everyone; the
          // personal pages open the sign-in screen and continue there
          // once the student is signed in.
          if (isGuest && needsAccount) {
            setPendingPage(page);
            setAuthError("");
            setAuthPrompt(true);

            if (window.innerWidth < 768) {
              setSidebarOpen(false);
            }
            return;
          }

          setActivePage(page);
          // Re-entering through the sidebar is a fresh visit to the
          // section, so drop any course picked from the dashboard chips
          // and any query the quick search carried over.
          setBrowseCourse("");
          setBrowseQuery("");
          setUploadRequest(0);

          if (window.innerWidth < 768) {
              setSidebarOpen(false);
                 }
}}
      >
        <span className="grid w-5 shrink-0 place-items-center">
        <HugeiconsIcon icon={icon} size={20} strokeWidth={1.8} />
        </span>
        {page}
      </button>
    ))}
  </nav>

  <div className="mt-auto">
    {isGuest ? (
      // Guests can read everything; only writing needs an account.
      // Signing in lands on the dashboard, where their own data waits.
      <button
        type="button"
        onClick={() => {
          setPendingPage("Dashboard");
          setAuthError("");
          setAuthPrompt(true);
        }}
        className="flex w-full items-center justify-center rounded-xl border border-[var(--color-border)] px-3 py-2.5 text-sm font-semibold text-[var(--color-text-secondary)] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
      >
        Sign in
      </button>
    ) : (
      <>
   <div className="flex items-center gap-[11px] border-t border-[var(--color-border)] px-[2px] pt-4">
  <div className="grid size-[37px] shrink-0 place-items-center rounded-full bg-[var(--color-primary-light)] font-bold text-[var(--color-primary)]">
   {user?.name?.charAt(0).toUpperCase() || "S"}
  </div>
  <div>
    <strong className="block text-xs">
  {user?.name || "Student"}
</strong>
   </div>
   </div>
   <button
  onClick={handleLogout}
  className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[var(--color-text-secondary)] transition-all duration-200 hover:bg-red-500/10 hover:text-red-500"
>
  <span className="text-base">
    <HugeiconsIcon icon={Logout01Icon} size={18} strokeWidth={1.8} />
  </span>
  <span>Sign out</span>
</button>
      </>
    )}
  </div>
</aside>
 {sidebarOpen && (
  <button
    type="button"
    aria-label="Close sidebar overlay"
    onClick={() => setSidebarOpen(false)}
    className="fixed inset-0 z-40 cursor-default bg-black/40 md:hidden"
  />
)}

      <main className="main-content">
        <header className="topbar">
          <button
            type="button"
            onClick={() => setSidebarOpen((open) => !open)}
            aria-label="Toggle sidebar"
             className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-2 text-[var(--color-text)] hover:bg-[var(--color-sidebar-hover)] md:hidden"
            >
             <HugeiconsIcon icon={Menu01Icon} size={20} strokeWidth={1.8} />
            </button>
          <div className="mobile-brand">
            <span className="brand-mark bg-[var(--color-primary)]">H</span>
            <strong>HilcoeLearn</strong>
          </div>

          <button
             type="button"
             className="theme-toggle"
            onClick={() =>
              setTheme((currentTheme) =>
             currentTheme === "light" ? "dark" : "light"
          )
        }
      >
            {theme === "light" ? " Dark mode" : " Light mode"}
      </button>
        </header>
        <div className="page-content">
          {currentPage === "Dashboard" && (
            <>
              <section className="welcome-section">
                <div>
                  <p className="eyebrow">{todayLabel}</p>
                  <h1>Hi, {firstName}</h1>
                </div>
              </section>

              {/* The library is the product, so the first thing on the
                  page is a way into it: type, press Enter, see matches
                  from every course. */}
              <section className="hero-search-section">
                <form
                  className="hero-search"
                  onSubmit={(event) => {
                    event.preventDefault();
                    setBrowseQuery(heroQuery.trim());
                    setBrowseCourse("");
                    setHeroQuery("");
                    setActivePage("Browse courses");
                  }}
                >
                  <HugeiconsIcon
                    icon={Search01Icon}
                    size={18}
                    strokeWidth={1.8}
                  />
                  <input
                    type="search"
                    value={heroQuery}
                    onChange={(event) => setHeroQuery(event.target.value)}
                    placeholder="Search notes, slides, past exams..."
                    aria-label="Search the library"
                  />
                  <button type="submit">Search</button>
                </form>
              </section>

              <section className="about-section">
                <p>
              HilcoeLearn holds your coursework in one place: share lecture
              notes and past exams with your classmates, find them again by
              course or course code, and keep track of your tasks and study
              sessions.
              </p>
               </section>

              {courses.length > 0 && (
                <section className="course-jump">
                  <div className="section-heading">
                    <h2>Explore courses</h2>

                    <button
                      type="button"
                      className="text-button"
                      onClick={() => goBrowse()}
                    >
                      All courses <span>→</span>
                    </button>
                  </div>

                  <div className="course-jump-grid">
                    {courses.slice(0, 8).map((course) => (
                      <button
                        type="button"
                        key={course.code}
                        className={`course-jump-card ${
                          course.materialCount > 0 ? "" : "is-empty"
                        }`}
                        onClick={() => goBrowse(course.code)}
                      >
                        <span className="course-jump-code">{course.code}</span>
                        <span className="course-jump-name">{course.name}</span>
                        <span className="course-jump-meta">
                          {course.materialCount > 0
                            ? `${course.materialCount} material${
                                course.materialCount === 1 ? "" : "s"
                              }`
                            : "No materials yet"}
                        </span>
                      </button>
                    ))}

                    {courses.length > 8 && (
                      <button
                        type="button"
                        className="course-jump-card is-more"
                        onClick={() => goBrowse()}
                      >
                        <span className="course-jump-code">
                          +{courses.length - 8}
                        </span>
                        <span className="course-jump-name">more courses</span>
                        <span className="course-jump-meta">View all →</span>
                      </button>
                    )}
                  </div>
                </section>
              )}

              <section className="content-section">
                <div className="section-heading">
                  <div>
                    <h2>Recently shared materials</h2>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => goBrowse()}
                  >
                    Browse all <span>→</span>
                  </button>
                </div>

                {recentMaterials.length === 0 ? (
                  <div className="empty-state">
                    <span>
                      <HugeiconsIcon
                        icon={Search01Icon}
                        size={30}
                        strokeWidth={1.6}
                      />
                    </span>
                    <h3>No study materials yet</h3>
                    <p>Materials shared by students will appear here.</p>
                  </div>
                ) : (
                  <div className="resource-grid">
                    {recentMaterials.map((material) => (
                      <MaterialCard
                        key={material._id}
                        material={material}
                        onPreview={setPreviewMaterial}
                        onDownload={downloadMaterial}
                      />
                    ))}
                  </div>
                )}

                <PreviewModal
                  material={previewMaterial}
                  onClose={() => setPreviewMaterial(null)}
                />
              </section>

              {/* An empty course is an open invitation: the student who
                  has the slides sees exactly where they are missing. */}
              {emptyCourses.length > 0 && (
                <section className="content-section waiting-section">
                  <div className="section-heading">
                    <div>
                      <h2>Waiting for materials</h2>
                      <p className="section-sub">
                        {emptyCourses.length === 1
                          ? "1 course still has nothing shared."
                          : `${emptyCourses.length} courses still have nothing shared.`}
                      </p>
                    </div>
                  </div>

                  <div className="waiting-grid">
                    {emptyCourses.slice(0, 4).map((course) => (
                      <article key={course.code} className="waiting-card">
                        <span className="course-jump-code">{course.code}</span>
                        <span className="course-jump-name">{course.name}</span>
                        <button
                          type="button"
                          className="share-button"
                          onClick={() => shareCourse(course.code)}
                        >
                          Share something
                        </button>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {/* A quiet answer to "am I actually studying?" — real
                  minutes from this week's logged sessions. */}
              {!isGuest && (
                <section className="content-section week-section">
                  <div className="section-heading">
                    <div>
                      <h2>Your week</h2>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => setActivePage("Study Sessions")}
                    >
                      Study sessions <span>→</span>
                    </button>
                  </div>

                  <div className="week-grid">
                    <article className="week-card">
                      <HugeiconsIcon
                        icon={Clock01Icon}
                        size={19}
                        strokeWidth={1.8}
                      />
                      <strong>
                        {Math.floor(weekMinutes / 60)}h {weekMinutes % 60}m
                      </strong>
                      <p>studied since Monday</p>
                    </article>

                    <article className="week-card">
                      <HugeiconsIcon
                        icon={File01Icon}
                        size={19}
                        strokeWidth={1.8}
                      />
                      <strong>{weekSessions.length}</strong>
                      <p>
                        session{weekSessions.length === 1 ? "" : "s"} logged
                      </p>
                    </article>
                  </div>
                </section>
              )}

              {/* The public half ends here for everyone; the personal
                  half — tasks and study minutes — lives in an account,
                  so a guest gets one door into it instead. */}
              {isGuest ? (
                <section className="content-section auth-card">
                  <div>
                    <h2>Make it yours</h2>
                    <p>
                      Sign in to track your tasks and study sessions —
                      the library stays open either way.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingPage("");
                      setAuthError("");
                      setAuthPrompt(true);
                    }}
                  >
                    Sign in
                  </button>
                </section>
              ) : (
                <section className="content-section tasks-section">
                  <div className="section-heading">
                    <div>
                      <h2>Your study tasks</h2>
                    </div>
                    <button
                      className="text-button"
                      onClick={() => setActivePage("My Tasks")}
                    >
                      All tasks <span>→</span>
                    </button>
                  </div>

                  <TaskList
                    tasks={tasks.slice(0, 3)}
                    newTask={newTask}
                    setNewTask={setNewTask}
                    addTask={addTask}
                    toggleTask={toggleTask}
                    deleteTask={deleteTask}
                    newDescription={newDescription}
                   setNewDescription={setNewDescription}
                   newDueDate={newDueDate}
                   setNewDueDate={setNewDueDate}
                   showTaskForm={showTaskForm}
                   setShowTaskForm={setShowTaskForm}
                   startEditTask={startEditTask}
                   editingTaskId={editingTaskId}
                  />
                </section>
              )}
            </>
          )}

          {currentPage === "Browse courses" && (
            <BrowseCourses
              selectedCode={browseCourse}
              onSelect={setBrowseCourse}
              initialQuery={browseQuery}
              uploadRequest={uploadRequest}
              canUpload={!isGuest}
              onRequireAuth={() => {
                // Signing in from inside the library keeps the student
                // in the library, right where they clicked.
                setPendingPage("");
                setAuthError("");
                setAuthPrompt(true);
              }}
            />
          )}
          {currentPage === "Study Sessions" && <StudySessions />}
          {currentPage === "My Tasks" && (
            <section className="content-section page-section">
              <h1>My study tasks</h1>
              <p className="welcome-text">
                Keep track of what you need to study next.
              </p>

              <TaskList
                tasks={tasks}
                newTask={newTask}
                setNewTask={setNewTask}
                newDescription={newDescription}
                setNewDescription={setNewDescription}
                newDueDate={newDueDate}
                setNewDueDate={setNewDueDate}
                showTaskForm={showTaskForm}
                setShowTaskForm={setShowTaskForm}
                addTask={addTask}
                toggleTask={toggleTask}
                deleteTask={deleteTask}
                startEditTask={startEditTask}
                editingTaskId={editingTaskId}
              />
            </section>
          )}

          <footer className="footer">
            <span>HilcoeLearn</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

function TaskList({
  tasks,
  newTask,
  setNewTask,
  newDescription,
  setNewDescription,
  newDueDate,
  setNewDueDate,
  showTaskForm,
  setShowTaskForm,
  addTask,
  toggleTask,
  deleteTask,
  startEditTask,
  editingTaskId,
}) {
     const [taskFilter, setTaskFilter] = useState("All");

    const filteredTasks = tasks.filter((task) => {
  if (taskFilter === "To do") return !task.done;
  if (taskFilter === "Completed") return task.done;

  return true;
     });
  return (
    <div className="task-panel">
      <div className="add-task-form">
{!showTaskForm ? (
  <button
    type="button"
    className="show-task-form-button"
    onClick={() => setShowTaskForm(true)}
  >
    + Add a task
  </button>
) : (
  <div className="task-modal-overlay">
    <form className="task-create-form" onSubmit={addTask}>
      <div className="task-form-header">
        <h3>{editingTaskId ? "Edit task" : "New task"}</h3>

        <button
          type="button"
          onClick={() => setShowTaskForm(false)}
          aria-label="Close form"
        >
          <HugeiconsIcon icon={Cancel01Icon} size={20} strokeWidth={1.8} />
        </button>
      </div>

      <input
        type="text"
        placeholder="Task title"
        value={newTask}
        onChange={(event) => setNewTask(event.target.value)}
        required
      />

      <textarea
        placeholder="Description (optional)"
        value={newDescription}
        onChange={(event) => setNewDescription(event.target.value)}
        rows="3"
      />

      <label className="task-date-label">Due date</label>

     <input
         type="date"
         value={newDueDate}
         min={new Date().toLocaleDateString("en-CA")}
         onChange={(event) => setNewDueDate(event.target.value)}
         />

      <div className="task-form-actions">
        <button
          type="button"
          onClick={() => setShowTaskForm(false)}
        >
          Cancel
        </button>

        <button type="submit">
              {editingTaskId ? "Update task" : "Save task"}
        </button>
      </div>
    </form>
  </div>
)}
</div>
      <div className="task-filters">
   {["All", "To do", "Completed"].map((filter) => (
    <button
      key={filter}
      type="button"
      className={taskFilter === filter ? "active" : ""}
      onClick={() => setTaskFilter(filter)}
    >
      {filter}
    </button>
     ))}
    </div>
      <div className="task-list">
        {filteredTasks.map((task) => (
    <div className="task-row" key={task.id}>
     <label className="task-checkbox">
    <input
      type="checkbox"
      checked={task.done}
      onChange={() => toggleTask(task.id)}
    />

    <div className="task-details">
   <span className={task.done ? "task-done" : ""}>
     {task.title}
   </span>

     {task.description && (
      <p className="task-description">{task.description}</p>
    )}

  {task.dueDate && (
    <p className="task-due-date">
      Due: {new Date(task.dueDate).toLocaleDateString()}
    </p>
     )}
  </div>
   </label>

    <span className="task-status">
     {task.done ? "Completed" : "To do"}
    </span>
   
   <button
   type="button"
   className="edit-task-button"
   onClick={() => startEditTask(task)}
   >
    Edit
  </button>
  <button
    type="button"
    className="delete-task-button"
    onClick={() => deleteTask(task.id)}
    aria-label={`Delete ${task.title}`}
  >
      Delete
     </button>
  </div>
        ))}
      </div>

      {filteredTasks.length === 0 && (
        <p className="empty-tasks">No tasks yet. Add your first study task!</p>
      )}
    </div>
  );
}

export default App;
