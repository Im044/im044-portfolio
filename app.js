let PROFILE = null;
let ALL_REPOS = [];
let activeSkillFilter = "all";
let activeRepoFilter = "all";

const termOut = document.getElementById("terminalOutput");
const termInput = document.getElementById("terminalInput");
const toastEl = document.getElementById("toast");

const STATION_LABELS = [
  "01 DISPATCH",
  "02 SOC L2",
  "03 IDENTITY",
  "04 EXPERIENCE",
  "05 INTERVIEW",
  "06 PROJECTS",
  "07 ARRIVAL"
];

const QA_ANSWERS = {
  strength:
    "Tier-2 Incident & Identity Specialist: I diagnose complex Entra ID / AD DS Kerberos/NTLM, Intune MDM, Defender, and AWS VPC issues under strict 98%+ SLAs—and write PowerShell/Python automation so repeat tickets disappear.",
  impact:
    "Cut onsite physical interventions by 30%+ via secure RMM & N-able diagnostics, reclaimed unused O365 licenses to optimize tenant spend, and built local-first SOC triage & AI agent tools.",
  stack:
    "Rare blend of Enterprise IT + SOC L2 Security + AI Automation: I don't just monitor alerts—I harden endpoints, automate containment playbooks, and ship production Docker/CI tooling."
};

const SIM_SCENARIOS = {
  powershell:
    "[CRITICAL] T1059.001 — Encoded PowerShell Execution\n" +
    "Host: WS-FIN-04 | User: jdoe | Event: Sysmon ID 1\n" +
    "1. Triage: Decode Base64 payload & inspect parent process (WinWord/Outlook -> powershell.exe).\n" +
    "2. Containment: Isolate WS-FIN-04 in Microsoft Defender for Endpoint; revoke Entra ID refresh tokens.\n" +
    "3. Root Cause: Block unsigned script execution via Intune ASR rules & review mail gateway logs.",
  bruteforce:
    "[HIGH] T1110 — Credential Brute Force\n" +
    "Host: WIN-SRV-01 | Source IP: 185.220.101.4 | Event ID: 4625 (12+ failures)\n" +
    "1. Triage: Correlate source IP reputation, check AD lockout events & Entra Conditional Access logs.\n" +
    "2. Containment: Block IP at perimeter/WAF, enforce MFA + impossible-travel Conditional Access.\n" +
    "3. Root Cause: Disable legacy NTLM/basic auth protocols and audit privileged AD groups.",
  exfil:
    "[HIGH] T1041 — Potential C2 Data Exfiltration\n" +
    "Host: WS-FIN-04 | Dest: 45.83.22.11 | Outbound: 85.0 MB\n" +
    "1. Triage: Inspect NetFlow/DNS queries, process socket owner, and Sophos/Zorus firewall telemetry.\n" +
    "2. Containment: Quarantine host, sinkhole destination IP/domain, preserve memory/disk artifacts.\n" +
    "3. Root Cause: Patch egress policy gaps and update SIEM correlation threshold."
};

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  setTimeout(() => toastEl.classList.remove("show"), 2200);
}

function appendTerminal(text) {
  termOut.textContent += (termOut.textContent ? "\n" : "") + text;
  termOut.scrollTop = termOut.scrollHeight;
}

function initWireframeCanvas() {
  const canvas = document.getElementById("wireframeCanvas");
  const ctx = canvas.getContext("2d");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let w = (canvas.width = window.innerWidth);
  let h = (canvas.height = window.innerHeight);
  window.addEventListener("resize", () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  });

  const nodes = Array.from({ length: 42 }, (_, i) => ({
    x: ((i % 7) - 3) * 260,
    y: (Math.sin(i * 1.7) * 140) - 40,
    z: (Math.floor(i / 7) * 320) + 120,
    size: 16 + (i % 4) * 10
  }));

  let t = 0;
  function draw() {
    ctx.clearRect(0, 0, w, h);
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const scrollRatio = window.scrollY / maxScroll;
    const camZ = scrollRatio * 1400;
    const cx = w * 0.5;
    const cy = h * 0.52;

    // Perspective grid horizon
    ctx.strokeStyle = "rgba(240, 196, 138, 0.08)";
    ctx.lineWidth = 1;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 28, cy + 40);
      ctx.lineTo(cx + i * 260, h);
      ctx.stroke();
    }
    for (let r = 1; r <= 8; r++) {
      const y = cy + 40 + (r * r * 6);
      if (y > h) break;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Wireframe cyber-nodes
    for (const n of nodes) {
      const relZ = ((n.z - camZ) % 1920 + 1920) % 1920 + 80;
      const scale = 420 / relZ;
      const px = cx + n.x * scale;
      const py = cy + n.y * scale;
      const s = n.size * scale;

      ctx.strokeStyle = `rgba(240, 196, 138, ${Math.min(0.45, scale * 0.35)})`;
      ctx.strokeRect(px - s, py - s, s * 2, s * 2);

      ctx.fillStyle = `rgba(56, 189, 248, ${Math.min(0.55, scale * 0.4)})`;
      ctx.beginPath();
      ctx.arc(px, py - s, Math.max(1.2, 2.5 * scale), 0, Math.PI * 2);
      ctx.fill();
    }

    if (!reducedMotion) {
      t += 0.01;
      requestAnimationFrame(draw);
    }
  }
  draw();
}

function initTelemetryAndStations() {
  const clockEl = document.getElementById("telemClock");
  const progEl = document.getElementById("telemProgress");
  const stEl = document.getElementById("telemStation");
  const nodes = Array.from(document.querySelectorAll(".st-node"));
  const sections = Array.from(document.querySelectorAll(".station"));

  const updateClock = () => {
    clockEl.textContent = new Date().toLocaleTimeString([], { hour12: false });
  };
  updateClock();
  setInterval(updateClock, 1000);

  nodes.forEach((btn) => {
    btn.addEventListener("click", () => {
      document.getElementById(btn.dataset.target)?.scrollIntoView({ behavior: "smooth" });
    });
  });

  const onScroll = () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.round((window.scrollY / maxScroll) * 100);
    progEl.textContent = `${pct}%`;

    let activeIdx = 0;
    sections.forEach((sec, idx) => {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= window.innerHeight * 0.42) activeIdx = idx;
    });
    stEl.textContent = STATION_LABELS[activeIdx] || STATION_LABELS[0];
    nodes.forEach((n, i) => n.classList.toggle("active", i === activeIdx));
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
}

function startTypingRoles() {
  const roles = [
    "SOC ANALYST L2 // THREAT TRIAGE & INCIDENT RESPONSE",
    "SENIOR IT SYSTEMS ADMIN // M365, ENTRA ID, INTUNE & AWS",
    "AI & MULTI-AGENT BUILDER // PYTHON, TYPESCRIPT & OLLAMA"
  ];
  const el = document.getElementById("typingRole");
  let idx = 0;
  let charIdx = 0;
  let deleting = false;

  function tick() {
    const current = roles[idx];
    if (!deleting) {
      el.textContent = current.slice(0, ++charIdx);
      if (charIdx === current.length) {
        deleting = true;
        setTimeout(tick, 1700);
        return;
      }
      setTimeout(tick, 34);
    } else {
      el.textContent = current.slice(0, --charIdx);
      if (charIdx === 0) {
        deleting = false;
        idx = (idx + 1) % roles.length;
        setTimeout(tick, 280);
        return;
      }
      setTimeout(tick, 18);
    }
  }
  tick();
}

function inferCategory(name, desc) {
  const hay = `${name} ${desc || ""}`.toLowerCase();
  if (/soc|security|hardening|triage|log|mitre/.test(hay)) return "soc";
  if (/ai|agent|llm|embed|mcp/.test(hay)) return "ai";
  return "it";
}

function renderSkills() {
  const grid = document.getElementById("skillsGrid");
  const cats = PROFILE.skillCategories.filter(
    (c) => activeSkillFilter === "all" || c.id === activeSkillFilter
  );
  grid.innerHTML = cats
    .map(
      (cat) => `
      <article class="bento-card">
        <h3>${cat.title}</h3>
        <div class="tag-list">
          ${cat.items.map((item) => `<span class="tag">${item}</span>`).join("")}
        </div>
      </article>`
    )
    .join("");
}

function renderExperience() {
  const list = document.getElementById("experienceList");
  list.innerHTML = PROFILE.experience
    .map(
      (exp) => `
      <article class="bento-card">
        <div class="exp-header">
          <div>
            <h3>${exp.role}</h3>
            <div class="exp-company">${exp.company} • ${exp.location}</div>
          </div>
          <span class="exp-period">${exp.period}</span>
        </div>
        <ul class="exp-list">
          ${exp.highlights.map((h) => `<li>${h}</li>`).join("")}
        </ul>
      </article>`
    )
    .join("");
}

function renderProjects() {
  const query = document.getElementById("repoSearch").value.trim().toLowerCase();
  const filtered = ALL_REPOS.filter((r) => {
    const matchesCat = activeRepoFilter === "all" || r.category === activeRepoFilter;
    const matchesQuery =
      !query ||
      r.name.toLowerCase().includes(query) ||
      (r.desc || "").toLowerCase().includes(query) ||
      (r.lang || "").toLowerCase().includes(query);
    return matchesCat && matchesQuery;
  });

  document.getElementById("repoCountBadge").textContent = `(${filtered.length})`;
  const grid = document.getElementById("projectsGrid");
  grid.innerHTML = filtered
    .map(
      (r) => `
      <article class="bento-card repo-card">
        <div>
          <a href="${r.url}" target="_blank" rel="noreferrer">${r.name}</a>
          <p>${r.desc || "Open-source engineering & automation project."}</p>
        </div>
        <div class="repo-meta">
          <span>${r.lang || "Multi-stack"}</span>
          <span>${r.category.toUpperCase()} • ★ ${r.stars ?? 0}</span>
        </div>
      </article>`
    )
    .join("");
}

async function syncLiveGithub() {
  try {
    const resp = await fetch(
      `https://api.github.com/users/${PROFILE.handle}/repos?sort=updated&per_page=18`
    );
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const repos = await resp.json();
    const mapped = repos
      .filter((r) => !r.fork && r.name !== PROFILE.handle)
      .map((r) => ({
        name: r.name,
        desc: r.description || "",
        lang: r.language || "Code",
        stars: r.stargazers_count,
        url: r.html_url,
        category: inferCategory(r.name, r.description),
      }));

    if (mapped.length > 0) {
      ALL_REPOS = mapped;
      renderProjects();
      showToast(`Synced ${mapped.length} live repos from @${PROFILE.handle}`);
      appendTerminal(`[ok] Synced ${mapped.length} live repositories from GitHub API.`);
    }
  } catch (err) {
    appendTerminal(`[warn] Using cached profile repos (${err.message}).`);
  }
}

function handleTerminalCommand(raw) {
  const cmd = raw.trim().toLowerCase();
  if (!cmd) return;
  appendTerminal(`$ ${raw}`);

  if (cmd === "clear") { termOut.textContent = ""; return; }
  if (cmd === "help") {
    appendTerminal("Commands: whoami | skills | soc | experience | projects | certs | contact | sync | clear");
    return;
  }
  if (cmd === "whoami") {
    appendTerminal(`${PROFILE.name} (@${PROFILE.handle}) — ${PROFILE.location}\n${PROFILE.headline}`);
    return;
  }
  if (cmd === "skills") {
    appendTerminal(PROFILE.skillCategories.map((c) => `* ${c.title}: ${c.items.join(", ")}`).join("\n"));
    return;
  }
  if (cmd === "soc") {
    const soc = PROFILE.skillCategories.find((c) => c.id === "soc");
    appendTerminal(`SOC L2 Arsenal: ${soc ? soc.items.join(" | ") : ""}`);
    return;
  }
  if (cmd === "experience") {
    appendTerminal(PROFILE.experience.map((e) => `- ${e.role} @ ${e.company} (${e.period})`).join("\n"));
    return;
  }
  if (cmd === "projects") {
    appendTerminal(ALL_REPOS.slice(0, 6).map((r) => `- ${r.name} [${r.lang}]: ${r.url}`).join("\n"));
    return;
  }
  if (cmd === "certs") {
    appendTerminal(PROFILE.certifications.map((c) => `- ${c}`).join("\n"));
    return;
  }
  if (cmd === "contact") {
    appendTerminal(`Email: ${PROFILE.email}\nPhone: ${PROFILE.phone}\nGitHub: ${PROFILE.github}\nLinkedIn: ${PROFILE.linkedin}`);
    return;
  }
  if (cmd === "sync") { syncLiveGithub(); return; }
  appendTerminal(`Unknown command: '${cmd}'. Type 'help' for available commands.`);
}

async function init() {
  setTimeout(() => document.getElementById("preloader")?.classList.add("done"), 680);
  initWireframeCanvas();
  initTelemetryAndStations();
  startTypingRoles();

  const spotlight = document.getElementById("spotlight");
  document.addEventListener("mousemove", (e) => {
    spotlight.style.setProperty("--mx", `${e.clientX}px`);
    spotlight.style.setProperty("--my", `${e.clientY}px`);
  });

  const resp = await fetch("data/profile.json");
  PROFILE = await resp.json();

  document.getElementById("heroSummary").textContent = PROFILE.summary;
  document.getElementById("githubLink").href = PROFILE.github;
  document.getElementById("linkedinLink").href = PROFILE.linkedin;

  document.getElementById("metricsGrid").innerHTML = PROFILE.metrics
    .map(
      (m) => `
      <div class="metric-box">
        <div class="metric-val">${m.value}</div>
        <div class="metric-lbl">${m.label}</div>
      </div>`
    )
    .join("");

  document.getElementById("educationList").innerHTML = PROFILE.education
    .map(
      (ed) => `
      <div>
        <strong>${ed.degree}</strong> (${ed.year})<br/>
        <span class="exp-period">${ed.school} — ${ed.focus}</span>
      </div>`
    )
    .join("");

  document.getElementById("certsList").innerHTML = PROFILE.certifications
    .map((c) => `<li>${c}</li>`)
    .join("");

  document.getElementById("qaAnswer").textContent = QA_ANSWERS.strength;
  document.getElementById("simOutput").textContent = SIM_SCENARIOS.powershell;

  document.querySelectorAll(".qa-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".qa-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("qaAnswer").textContent = QA_ANSWERS[btn.dataset.qa];
    });
  });

  document.querySelectorAll(".sim-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".sim-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("simOutput").textContent = SIM_SCENARIOS[btn.dataset.sim];
    });
  });

  ALL_REPOS = PROFILE.featuredRepos.map((r) => ({ ...r, stars: 0 }));
  renderSkills();
  renderExperience();
  renderProjects();

  appendTerminal(`Welcome to ${PROFILE.name}'s interactive portfolio. Type 'help' to explore.`);
  syncLiveGithub();

  document.getElementById("copyEmailBtn").addEventListener("click", async () => {
    await navigator.clipboard.writeText(PROFILE.email);
    showToast(`Copied ${PROFILE.email}`);
  });
  document.getElementById("copyPhoneBtn").addEventListener("click", async () => {
    await navigator.clipboard.writeText(PROFILE.phone);
    showToast(`Copied ${PROFILE.phone}`);
  });
  document.getElementById("printBtn").addEventListener("click", () => window.print());

  document.getElementById("refreshGithubBtn").addEventListener("click", syncLiveGithub);
  document.getElementById("repoSearch").addEventListener("input", renderProjects);

  document.querySelectorAll(".filter-pills").forEach((group) => {
    group.addEventListener("click", (e) => {
      const btn = e.target.closest(".pill");
      if (!btn) return;
      group.querySelectorAll(".pill").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      if (group.dataset.target === "skills") {
        activeSkillFilter = btn.dataset.filter;
        renderSkills();
      } else {
        activeRepoFilter = btn.dataset.filter;
        renderProjects();
      }
    });
  });

  document.getElementById("terminalForm").addEventListener("submit", (e) => {
    e.preventDefault();
    handleTerminalCommand(termInput.value);
    termInput.value = "";
  });

  const focusTerminal = () => {
    document.getElementById("terminalSection").scrollIntoView({ behavior: "smooth" });
    termInput.focus();
  };
  document.getElementById("openTerminalBtn").addEventListener("click", focusTerminal);
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      focusTerminal();
    }
  });
}

init();
