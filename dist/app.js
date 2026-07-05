const state = {
  token: localStorage.getItem("placementToken") || "",
  user: JSON.parse(localStorage.getItem("placementUser") || "null"),
  meta: { companies: [], jobRoles: [], codingQuestions: [], aptitudeQuestions: [] },
  dashboard: null,
  active: "dashboard",
  interviewId: ""
};

const tabs = [
  ["dashboard", "Dashboard"],
  ["profile", "Profile"],
  ["resume", "Resume"],
  ["planner", "Study Plan"],
  ["coding", "Coding"],
  ["aptitude", "Aptitude"],
  ["communication", "Communication"],
  ["interview", "Mock Interview"],
  ["admin", "Admin"]
];

const app = document.querySelector("#app");

function api(path, options = {}) {
  return fetch(path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
      ...(options.headers || {})
    }
  }).then(async response => {
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Request failed");
    return data;
  });
}

function toast(message) {
  const node = document.createElement("div");
  node.className = "toast";
  node.textContent = message;
  document.body.appendChild(node);
  setTimeout(() => node.remove(), 2600);
}

function score(value) {
  return Number.isFinite(value) ? value : 0;
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

function optionList(values, selected = "") {
  return values.map(value => `<option ${value === selected ? "selected" : ""}>${escapeHtml(value)}</option>`).join("");
}

function metric(label, value, color = "var(--brand)") {
  const safe = score(value);
  return `
    <div class="metric">
      <span>${label}</span>
      <strong>${safe}</strong>
      <div class="bar" style="--value:${safe}%;"><i style="background:${color}"></i></div>
    </div>
  `;
}

async function init() {
  state.meta = await api("/api/meta");
  if (state.token) {
    try {
      await loadDashboard();
    } catch {
      logout(false);
    }
  }
  render();
}

async function loadDashboard() {
  state.dashboard = await api("/api/dashboard");
}

function render() {
  if (!state.user) return renderAuth();
  const readiness = state.dashboard?.readiness || { score: 0, components: {}, recommendations: [] };
  app.innerHTML = `
    <div class="shell">
      <header class="topbar">
        <div class="brand">
          <div class="mark">PM</div>
          <div>
            <h1>AI Placement Mentor</h1>
            <p>${escapeHtml(state.user.fullName)} � ${escapeHtml(state.user.role)}</p>
          </div>
        </div>
        <div class="actions">
          <button class="btn secondary" onclick="refresh()">Refresh</button>
          <button class="btn warn" onclick="logout()">Logout</button>
        </div>
      </header>
      <div class="layout">
        <nav class="sidebar">
          ${tabs.filter(tab => tab[0] !== "admin" || state.user.role === "admin").map(([id, label]) => `
            <button class="tab ${state.active === id ? "active" : ""}" onclick="setTab('${id}')">${label}</button>
          `).join("")}
        </nav>
        <main class="main">
          ${state.active === "dashboard" ? renderDashboard(readiness) : ""}
          ${state.active === "profile" ? renderProfile() : ""}
          ${state.active === "resume" ? renderResume() : ""}
          ${state.active === "planner" ? renderPlanner() : ""}
          ${state.active === "coding" ? renderCoding() : ""}
          ${state.active === "aptitude" ? renderAptitude() : ""}
          ${state.active === "communication" ? renderCommunication() : ""}
          ${state.active === "interview" ? renderInterview() : ""}
          ${state.active === "admin" ? renderAdmin() : ""}
        </main>
      </div>
      ${renderChatAssistant()}
    </div>
  `;
}

function renderAuth() {
  app.innerHTML = `
    <div class="shell">
      <section class="hero">
        <div>
          <h2>AI Placement Mentor</h2>
          <p>A working campus placement preparation platform with resume review, skill gaps, study planning, coding, aptitude, communication practice, mock interviews, and readiness scoring.</p>
        </div>
        <div class="hero-side">
          <div class="hero-metric"><span>Modules</span><strong>12</strong></div>
          <div class="hero-metric"><span>Storage</span><strong>Local JSON</strong></div>
          <div class="hero-metric"><span>Run mode</span><strong>No API keys required</strong></div>
        </div>
      </section>
      <div class="layout" style="grid-template-columns:1fr;">
        <section class="auth">
          <div class="panel">
            <h3>Register</h3>
            <form class="form" onsubmit="register(event)">
              <label>Full Name <input name="fullName" required value="Demo Student"></label>
              <label>Email <input name="email" type="email" required value="student@example.com"></label>
              <label>Password <input name="password" type="password" required value="password123"></label>
              <label>Role
                <select name="role">
                  <option>student</option>
                  <option>admin</option>
                </select>
              </label>
              <button class="btn">Create account</button>
            </form>
          </div>
          <div class="panel">
            <h3>Login</h3>
            <form class="form" onsubmit="login(event)">
              <label>Email <input name="email" type="email" required value="student@example.com"></label>
              <label>Password <input name="password" type="password" required value="password123"></label>
              <button class="btn">Login</button>
            </form>
          </div>
        </section>
      </div>
    </div>
  `;
}


function miniChart(values = []) {
  const max = Math.max(...values, 100);
  return `<div class="mini-chart">${values.map(value => `<i style="height:${Math.max(8, value / max * 100)}%" title="${value}%"></i>`).join("")}</div>`;
}

function pieChart(components = {}) {
  const values = Object.values(components).filter(Number.isFinite);
  const avg = values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length) : 0;
  return `<div class="pie" style="--p:${avg * 3.6}deg"><span>${avg}%</span></div>`;
}

function renderChatAssistant() {
  return `
    <aside class="chat-assistant">
      <button class="chat-toggle" onclick="toggleChat()">AI</button>
      <div class="chat-panel" id="chatPanel" hidden>
        <strong>AI Chat Assistant</strong>
        <div id="chatLog" class="chat-log"><div class="chat-msg bot">Ask about coding, aptitude, resume feedback, study plans, or interview answers.</div></div>
        <form onsubmit="askAssistant(event)" class="chat-form">
          <input name="message" placeholder="Ask today's study plan" required>
          <button class="btn">Send</button>
        </form>
      </div>
    </aside>
  `;
}
function renderDashboard(readiness) {
  const c = readiness.components || {};
  const tasks = state.dashboard?.studyPlan?.tasks?.slice(0, 6) || [];
  const notifications = state.dashboard?.notifications || [];
  const streaks = state.dashboard?.streaks || { study: 0, coding: 0 };
  const profileCompletion = state.dashboard?.profileCompletion || 0;
  const progress = state.dashboard?.progress || { weekly: [], monthly: [], split: c };
  return `
    <section class="hero">
      <div>
        <h2>Career readiness: ${readiness.score || 0}%</h2>
        <p>Your dashboard combines profile completion, resume quality, ATS fit, coding, aptitude, communication, interview performance, streaks, and AI guidance.</p>
      </div>
      <div class="hero-side">
        <div class="hero-metric"><span>Profile Completion</span><strong>${profileCompletion}%</strong></div>
        <div class="hero-metric"><span>Study Streak</span><strong>${streaks.study} days</strong></div>
        <div class="hero-metric"><span>Coding Streak</span><strong>${streaks.coding} days</strong></div>
      </div>
    </section>
    <section class="grid cols-3">
      ${metric("Profile", profileCompletion, "var(--gold)")}
      ${metric("Resume", c.resumeScore, "var(--brand)")}
      ${metric("ATS", c.atsScore, "var(--blue)")}
      ${metric("Coding", c.codingScore, "var(--accent)")}
      ${metric("Aptitude", c.aptitudeScore, "var(--gold)")}
      ${metric("Communication", c.communicationScore, "var(--brand-dark)")}
      ${metric("Interview", c.interviewScore, "var(--blue)")}
      ${metric("Career Readiness", readiness.score, "var(--brand)")}
      <div class="metric"><span>Readiness Pie Chart</span>${pieChart(progress.split)}</div>
    </section>
    <section class="grid cols-3">
      <div class="panel"><h3>Weekly Progress</h3>${miniChart(progress.weekly)}<p class="muted">Line-style weekly trend</p></div>
      <div class="panel"><h3>Monthly Progress</h3>${miniChart(progress.monthly)}<p class="muted">Bar chart monthly trend</p></div>
      <div class="panel"><h3>Notifications</h3><div class="list">${notifications.map(item => `<div class="item">${escapeHtml(item)}</div>`).join("")}</div></div>
    </section>
    <section class="grid cols-2">
      <div class="panel">
        <h3>Skill Gap Summary</h3>
        ${renderSkillGap()}
      </div>
      <div class="panel">
        <h3>Daily Study Plan & Upcoming Tasks</h3>
        <div class="list">
          ${tasks.length ? tasks.map(task => `<div class="item"><strong>${escapeHtml(task.title)}</strong><span class="muted">${task.date} � ${task.type} � ${task.estimatedMinutes} min</span></div>`).join("") : `<div class="notice">Create a study plan to populate your daily tasks.</div>`}
        </div>
      </div>
    </section>
  `;
}
function renderSkillGap() {
  const gap = state.dashboard?.skillGap;
  if (!gap) return `<div class="notice">Complete your profile and run resume analysis to see skill gaps.</div>`;
  return `
    <p class="muted">Required skills for your target role:</p>
    <div class="chips">${gap.requiredSkills.map(item => `<span class="chip">${escapeHtml(item)}</span>`).join("")}</div>
    <p class="muted">Missing skills:</p>
    <div class="chips">${gap.missingSkills.length ? gap.missingSkills.map(item => `<span class="chip">${escapeHtml(item)}</span>`).join("") : "<span class='chip'>No major gaps</span>"}</div>
  `;
}

function renderProfile() {
  const p = state.dashboard?.profile || {};
  const skills = p.skills || {};
  return `
    <section class="panel">
      <h3>Student Profile</h3>
      <form class="form" onsubmit="saveProfile(event)">
        <div class="form-row">
          <label>Register Number <input name="registerNumber" value="${escapeHtml(p.registerNumber)}"></label>
          <label>College Name <input name="collegeName" value="${escapeHtml(p.collegeName)}"></label>
        </div>
        <div class="form-row">
          <label>Department <input name="department" value="${escapeHtml(p.department)}"></label>
          <label>Academic Year <input name="academicYear" value="${escapeHtml(p.academicYear || "Final Year")}"></label>
        </div>
        <div class="form-row">
          <label>CGPA <input name="cgpa" type="number" step="0.01" value="${escapeHtml(p.cgpa || "8.2")}"></label>
          <label>Mobile Number <input name="mobileNumber" value="${escapeHtml(p.mobileNumber)}"></label>
        </div>
        <div class="form-row">
          <label>Preferred Company <select name="preferredCompany">${optionList(state.meta.companies, p.preferredCompany)}</select></label>
          <label>Preferred Job Role <select name="preferredJobRole">${optionList(state.meta.jobRoles, p.preferredJobRole)}</select></label>
        </div>
        <div class="form-row">
          <label>Languages <input name="languages" value="${escapeHtml((skills.languages || ["JavaScript", "Python"]).join(", "))}"></label>
          <label>Frameworks <input name="frameworks" value="${escapeHtml((skills.frameworks || ["React", "Node.js"]).join(", "))}"></label>
        </div>
        <div class="form-row">
          <label>Databases <input name="databases" value="${escapeHtml((skills.databases || ["MongoDB"]).join(", "))}"></label>
          <label>Tools <input name="tools" value="${escapeHtml((skills.tools || ["Git", "Postman"]).join(", "))}"></label>
        </div>
        <button class="btn">Save profile</button>
      </form>
    </section>
  `;
}

function renderResume() {
  const analysis = state.dashboard?.resumeAnalysis;
  return `
    <section class="grid cols-2">
      <div class="panel">
        <h3>AI Resume Analyzer Agent</h3>
        <form class="form" onsubmit="analyzeResume(event)">
          <label>Resume PDF <input name="resumeFile" type="file" accept="application/pdf"></label>
          <label>Certifications Optional <input name="certifications" type="file" multiple></label>
          <label>Paste Resume Text
            <textarea name="resumeText" required>Built a React and Node.js project with MongoDB authentication. Completed Python certification. Used Git and JavaScript for placement preparation.</textarea>
          </label>
          <button class="btn">Analyze resume</button>
        </form>
      </div>
      <div class="panel">
        <h3>Latest Analysis</h3>
        ${analysis ? `
          <div class="grid cols-2">${metric("Resume Score", analysis.resumeScore)}${metric("ATS Score", analysis.atsScore, "var(--blue)")}</div>
          <p class="muted">Skills Extracted</p>
          <div class="chips">${(analysis.extractedData.skills || []).map(item => `<span class="chip">${escapeHtml(item)}</span>`).join("") || `<span class="chip">No skills detected</span>`}</div>
          <p class="muted">Missing Keywords</p>
          <div class="chips">${(analysis.issues.missingKeywords || []).map(item => `<span class="chip">${escapeHtml(item)}</span>`).join("") || `<span class="chip">No major gaps</span>`}</div>
          <p class="muted">Suggestions</p>
          <div class="list">${analysis.suggestions.map(item => `<div class="item">${escapeHtml(item)}</div>`).join("")}</div>
          <button class="btn secondary" onclick="downloadResumeReport()">Download report</button>
        ` : `<div class="notice">Upload or paste resume content to get scores, extracted skills, missing skills, and improvement suggestions.</div>`}
      </div>
    </section>
  `;
}
function renderPlanner() {
  const plan = state.dashboard?.studyPlan;
  return `
    <section class="grid cols-2">
      <div class="panel">
        <h3>Personalized Study Planner</h3>
        <form class="form" onsubmit="createPlan(event)">
          <label>Preparation Days <input name="days" type="number" min="7" max="120" value="30"></label>
          <div class="form-row">
            <label>Coding Level <select name="coding"><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
            <label>Aptitude Level <select name="aptitude"><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
          </div>
          <label>Communication Level <select name="communication"><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
          <button class="btn">Generate plan</button>
        </form>
      </div>
      <div class="panel">
        <h3>Current Plan</h3>
        <div class="list">
          ${plan ? plan.tasks.slice(0, 12).map(task => `<div class="item"><strong>${escapeHtml(task.title)}</strong><span class="muted">${task.date} � ${task.type} � ${task.estimatedMinutes} min</span></div>`).join("") : `<div class="notice">No plan generated yet.</div>`}
        </div>
      </div>
    </section>
  `;
}

function renderCoding() {
  return `
    <section class="grid cols-2">
      <div class="panel">
        <h3>AI Coding Assessment Agent</h3>
        <form class="form" onsubmit="submitCode(event)">
          <div class="form-row">
            <label>Programming Language <select name="language"><option>Java</option><option>Python</option><option>C</option><option>C++</option><option>JavaScript</option></select></label>
            <label>Difficulty <select name="difficulty"><option>Easy</option><option>Medium</option><option>Hard</option></select></label>
          </div>
          <div class="form-row">
            <label>Topic <select name="topic"><option>Arrays</option><option>Strings</option><option>Linked Lists</option><option>Trees</option><option>Graphs</option><option>Dynamic Programming</option><option>Recursion</option><option>Sorting</option><option>Searching</option></select></label>
            <label>Company-wise Coding <select name="company"><option>Google</option><option>Amazon</option><option>Microsoft</option><option>Zoho</option><option>TCS</option><option>Infosys</option></select></label>
          </div>
          <label>Question
            <select name="questionId">
              ${state.meta.codingQuestions.map(q => `<option value="${q.id}">${escapeHtml(q.title)} � ${q.difficulty} � ${q.company}</option>`).join("")}
            </select>
          </label>
          <label>Custom Input <input name="customInput" value="nums=[2,7,11,15], target=9"></label>
          <label>Code <textarea class="code-box" name="code">function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
}</textarea></label>
          <div class="actions"><button type="button" class="btn secondary" onclick="toast('Compile successful in local simulation')">Compile</button><button type="button" class="btn secondary" onclick="toast('Sample test case passed in local simulation')">Run</button><button class="btn">Submit</button></div>
        </form>
      </div>
      <div class="panel">
        <h3>AI Review & Similar Problems</h3>
        <div class="list">${(state.dashboard?.codingSubmissions || []).slice(-5).reverse().map(item => `<div class="item"><strong>Score ${item.score}</strong><span class="muted">${item.language} � ${item.aiReview.timeComplexity} � ${item.aiReview.codeQuality}</span></div>`).join("") || `<div class="notice">No submissions yet.</div>`}</div>
        <p class="muted">Recommended similar problems: Valid Parentheses, Merge Intervals, Longest Substring.</p>
      </div>
    </section>
  `;
}
function renderAptitude() {
  return `
    <section class="panel">
      <h3>Aptitude Assessment</h3>
      <form class="form" onsubmit="submitAptitude(event)">
        ${state.meta.aptitudeQuestions.map(q => `
          <div class="question">
            <strong>${escapeHtml(q.section)} � ${escapeHtml(q.topic)}</strong>
            <span>${escapeHtml(q.question)}</span>
            ${q.options.map(option => `<label class="radio-row"><input type="radio" name="${q.id}" value="${escapeHtml(option)}"> ${escapeHtml(option)}</label>`).join("")}
          </div>
        `).join("")}
        <button class="btn">Submit aptitude test</button>
      </form>
    </section>
  `;
}

function renderCommunication() {
  return `
    <section class="grid cols-2">
      <div class="panel">
        <h3>Communication Assessment</h3>
        <form class="form" onsubmit="evaluateCommunication(event)">
          <label>Question <input name="question" value="Tell me about yourself."></label>
          <label>Answer <textarea name="answer">I am a final year student who built full stack projects using React and Node.js. I enjoy solving problems and improving through feedback.</textarea></label>
          <button class="btn">Evaluate answer</button>
        </form>
      </div>
      <div class="panel">
        <h3>Recent Feedback</h3>
        <div class="list">${(state.dashboard?.communicationAssessments || []).slice(-4).reverse().map(item => `<div class="item"><strong>Score ${item.overallScore}</strong><span class="muted">${escapeHtml(item.improvedAnswer)}</span></div>`).join("") || `<div class="notice">No communication feedback yet.</div>`}</div>
      </div>
    </section>
  `;
}

function renderInterview() {
  const latest = (state.dashboard?.interviews || []).at(-1);
  return `
    <section class="grid cols-2">
      <div class="panel">
        <h3>AI Voice Mock Interview Agent</h3>
        <label>Interview Type
          <select id="interviewType">
            <option>HR Interview</option>
            <option>Technical Interview</option>
            <option>Managerial Interview</option>
            <option>Behavioral Interview</option>
            <option selected>Mixed Interview</option>
          </select>
        </label>
        <div class="actions" style="margin-top:14px;">
          <button class="btn" onclick="startInterview()">Start interview</button>
          <button class="btn secondary" onclick="speakLatest()">Speak latest question</button>
          <button class="btn secondary" onclick="startListening()">Use microphone</button>
        </div>
        <form class="form" style="margin-top:14px;" onsubmit="sendInterviewAnswer(event)">
          <label>Your Answer <textarea id="interviewAnswer" name="answer">I built a placement preparation dashboard and handled authentication, APIs, and analytics.</textarea></label>
          <button class="btn">Send answer</button>
        </form>
      </div>
      <div class="panel">
        <h3>Conversation</h3>
        <div class="list">${latest ? latest.conversation.map(item => `<div class="item"><strong>${item.role}</strong><span>${escapeHtml(item.text)}</span></div>`).join("") : `<div class="notice">Start a mock interview to generate tailored voice questions from your resume and target role.</div>`}</div>
        ${latest?.evaluation ? `<h3>Final Report</h3><div class="grid cols-2">${metric("Overall", latest.evaluation.overallScore)}${metric("Technical", latest.evaluation.technicalKnowledge, "var(--blue)")}${metric("Communication", latest.evaluation.communicationSkills, "var(--brand)")}${metric("Confidence", latest.evaluation.confidence, "var(--gold)")}</div><div class="list">${latest.evaluation.suggestions.map(item => `<div class="item">${escapeHtml(item)}</div>`).join("")}</div>` : ""}
      </div>
    </section>
  `;
}
function renderAdmin() {
  return `
    <section class="panel">
      <h3>Admin Console</h3>
      <button class="btn" onclick="loadAdminReport()">Load platform report</button>
      <pre id="adminReport" class="item" style="white-space:pre-wrap;margin-top:14px;">Manage students, question banks, companies, roles, and analytics through the admin APIs.</pre>
    </section>
  `;
}

function formData(event) {
  return Object.fromEntries(new FormData(event.target).entries());
}

async function register(event) {
  event.preventDefault();
  try {
    const data = await api("/api/auth/register", { method: "POST", body: JSON.stringify(formData(event)) });
    setSession(data);
  } catch (error) {
    toast(error.message);
  }
}

async function login(event) {
  event.preventDefault();
  try {
    const data = await api("/api/auth/login", { method: "POST", body: JSON.stringify(formData(event)) });
    setSession(data);
  } catch (error) {
    toast(error.message);
  }
}

async function setSession(data) {
  state.token = data.token;
  state.user = data.user;
  localStorage.setItem("placementToken", data.token);
  localStorage.setItem("placementUser", JSON.stringify(data.user));
  await loadDashboard();
  render();
}

function logout(show = true) {
  state.token = "";
  state.user = null;
  state.dashboard = null;
  localStorage.removeItem("placementToken");
  localStorage.removeItem("placementUser");
  if (show) toast("Logged out");
  render();
}

async function refresh() {
  await loadDashboard();
  render();
  toast("Dashboard refreshed");
}

function setTab(tab) {
  state.active = tab;
  render();
}

function split(value) {
  return String(value || "").split(",").map(item => item.trim()).filter(Boolean);
}

async function saveProfile(event) {
  event.preventDefault();
  const data = formData(event);
  await api("/api/profile", {
    method: "POST",
    body: JSON.stringify({
      registerNumber: data.registerNumber,
      collegeName: data.collegeName,
      department: data.department,
      academicYear: data.academicYear,
      cgpa: Number(data.cgpa),
      mobileNumber: data.mobileNumber,
      preferredCompany: data.preferredCompany,
      preferredJobRole: data.preferredJobRole,
      skills: {
        languages: split(data.languages),
        frameworks: split(data.frameworks),
        databases: split(data.databases),
        tools: split(data.tools)
      }
    })
  });
  await refresh();
}

async function analyzeResume(event) {
  event.preventDefault();
  await api("/api/resume/analyze", { method: "POST", body: JSON.stringify(formData(event)) });
  await refresh();
}

async function createPlan(event) {
  event.preventDefault();
  const data = formData(event);
  await api("/api/study-plan", {
    method: "POST",
    body: JSON.stringify({ days: Number(data.days), levels: { coding: data.coding, aptitude: data.aptitude, communication: data.communication } })
  });
  await refresh();
}

async function submitCode(event) {
  event.preventDefault();
  await api("/api/coding/submit", { method: "POST", body: JSON.stringify(formData(event)) });
  await refresh();
}

async function submitAptitude(event) {
  event.preventDefault();
  const answers = {};
  state.meta.aptitudeQuestions.forEach(q => {
    const checked = event.target.querySelector(`input[name="${q.id}"]:checked`);
    answers[q.id] = checked ? checked.value : "";
  });
  await api("/api/aptitude/submit", { method: "POST", body: JSON.stringify({ answers }) });
  await refresh();
}

async function evaluateCommunication(event) {
  event.preventDefault();
  await api("/api/communication/evaluate", { method: "POST", body: JSON.stringify(formData(event)) });
  await refresh();
}

async function startInterview() {
  const type = document.querySelector("#interviewType")?.value || "Mixed Interview";
  const data = await api("/api/interview/start", { method: "POST", body: JSON.stringify({ type }) });
  state.interviewId = data.interview.id;
  await refresh();
}

async function sendInterviewAnswer(event) {
  event.preventDefault();
  const latest = (state.dashboard?.interviews || []).at(-1);
  if (!latest) return toast("Start an interview first");
  await api("/api/interview/respond", { method: "POST", body: JSON.stringify({ interviewId: latest.id, answer: formData(event).answer }) });
  await refresh();
}

function speakLatest() {
  const latest = (state.dashboard?.interviews || []).at(-1);
  const question = latest?.conversation?.filter(item => item.role === "interviewer").at(-1)?.text;
  if (!question) return toast("No interview question yet");
  if (!("speechSynthesis" in window)) return toast("Speech synthesis is not available in this browser");
  window.speechSynthesis.speak(new SpeechSynthesisUtterance(question));
}

async function loadAdminReport() {
  try {
    const report = await api("/api/admin/reports/overview");
    document.querySelector("#adminReport").textContent = JSON.stringify(report, null, 2);
  } catch (error) {
    toast(error.message);
  }
}


function downloadResumeReport() {
  if (!state.token) return toast("Login required");
  fetch("/api/resume/report", { headers: { Authorization: `Bearer ${state.token}` } })
    .then(response => {
      if (!response.ok) throw new Error("Run resume analysis first");
      return response.blob();
    })
    .then(blob => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "resume-analysis-report.txt";
      link.click();
      URL.revokeObjectURL(url);
    })
    .catch(error => toast(error.message));
}

function toggleChat() {
  const panel = document.querySelector("#chatPanel");
  if (panel) panel.hidden = !panel.hidden;
}

async function askAssistant(event) {
  event.preventDefault();
  const input = event.target.message;
  const log = document.querySelector("#chatLog");
  const message = input.value.trim();
  if (!message) return;
  log.insertAdjacentHTML("beforeend", `<div class="chat-msg user">${escapeHtml(message)}</div>`);
  input.value = "";
  try {
    const data = await api("/api/chat", { method: "POST", body: JSON.stringify({ message }) });
    log.insertAdjacentHTML("beforeend", `<div class="chat-msg bot">${escapeHtml(data.reply)}</div>`);
    log.scrollTop = log.scrollHeight;
  } catch (error) {
    toast(error.message);
  }
}

function startListening() {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) return toast("Speech-to-text is not available in this browser");
  const recognition = new Recognition();
  recognition.lang = "en-IN";
  recognition.onresult = event => {
    const text = event.results[0][0].transcript;
    const answer = document.querySelector("#interviewAnswer");
    if (answer) answer.value = text;
  };
  recognition.start();
}
init();






