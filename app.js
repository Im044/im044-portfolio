let PROFILE = null;
let ALL_REPOS = [];
let activeRepoFilter = "all";

const visibleWaves = { soc: true, it: true, ai: true, aiLine: true };
const termOut = document.getElementById("terminalOutput");
const termInput = document.getElementById("terminalInput");
const toastEl = document.getElementById("toast");

const SIM_SCENARIOS = {
  powershell:
    "[CRITICAL] T1059.001 — Encoded PowerShell Execution\n" +
    "Host: WS-FIN-04 | User: jdoe | Event: Sysmon ID 1\n" +
    "1. Triage: Decode Base64 payload & inspect parent process.\n" +
    "2. Containment: Isolate WS-FIN-04 in Defender; revoke Entra tokens.\n" +
    "3. RCA: Enforce Intune ASR rules & audit mail gateway.",
  bruteforce:
    "[HIGH] T1110 — Credential Brute Force\n" +
    "Host: WIN-SRV-01 | Source: 185.220.101.4 | Event ID: 4625\n" +
    "1. Triage: Correlate IP reputation & Entra Conditional Access logs.\n" +
    "2. Containment: Block IP at perimeter/WAF & enforce MFA.\n" +
    "3. RCA: Disable legacy NTLM auth & audit privileged AD groups.",
  exfil:
    "[HIGH] T1041 — Potential C2 Data Exfiltration\n" +
    "Host: WS-FIN-04 | Dest: 45.83.22.11 | Outbound: 85.0 MB\n" +
    "1. Triage: Inspect NetFlow/DNS & Sophos/Zorus firewall telemetry.\n" +
    "2. Containment: Quarantine host & sinkhole destination IP.\n" +
    "3. RCA: Tighten egress policy & update SIEM alert threshold."
};

const ACCORDION_ITEMS = [
  {
    title: "60-Second Interview Pitch — Why Hire Muhammed Muffasil?",
    body: "4+ years of hands-on enterprise IT & SOC L2 experience sustaining 98%+ SLA compliance across Microsoft 365, Entra ID, Active Directory, Intune, Defender, Sophos, Zorus, and AWS VPCs—paired with Python, PowerShell, and local AI automation that cut onsite interventions by 30%+."
  },
  {
    title: "Microsoft, Cisco, CompTIA & AI Certifications",
    body: "Enhance Endpoint Security with Microsoft Intune & Security Copilot (Microsoft) • Manage Microsoft Entra Application Access (Microsoft) • Cisco Networking Basics (Cisco) • Windows Server Administration (AD DS & GPO) • Network+ Essentials • Cybersecurity Fundamentals • Prompt Engineering & Generative AI Integration (AlmaBetter)."
  },
  {
    title: "Education — MBA (2024) & B.Com (2021)",
    body: "Master of Business Administration (MBA, 2024) in Operations & Information Systems Management from Apoorva Institute of Management and Science, Hyderabad • Bachelor of Commerce (B.Com, 2021) in Business Computing from Trinity Degree College, Telangana."
  },
  {
    title: "Forkable Template — How Anyone Can Reuse This Portfolio",
    body: "Click 'Fork This Template' in the footer, edit data/profile.json with your own resume and GitHub username, and enable GitHub Pages (GitHub Actions) to deploy your own 6minded-inspired interactive portfolio in 2 minutes."
  }
];

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  setTimeout(() => toastEl.classList.remove("show"), 2200);
}

function appendTerminal(text) {
  termOut.textContent += (termOut.textContent ? "\n" : "") + text;
  termOut.scrollTop = termOut.scrollHeight;
}

function runPreloader() {
  const el = document.getElementById("preloader");
  const pct = document.getElementById("preloaderPct");
  let val = 0;
  const timer = setInterval(() => {
    val = Math.min(100, val + 20);
    pct.textContent = `${val}%`;
    if (val >= 100) {
      clearInterval(timer);
      setTimeout(() => el.classList.add("done"), 180);
    }
  }, 85);
}

function drawWaveChart() {
  const canvas = document.getElementById("waveChart");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = (canvas.width = canvas.parentElement.clientWidth);
  const h = (canvas.height = 280);
  ctx.clearRect(0, 0, w, h);

  // Subtle horizontal gridlines
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 1;
  for (let y = 40; y < h; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const drawCurve = (points, color, fillAlpha) => {
    ctx.beginPath();
    ctx.moveTo(0, h);
    points.forEach((p, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = h - p * (h - 36);
      if (i === 0) ctx.lineTo(x, y);
      else {
        const prevX = ((i - 1) / (points.length - 1)) * w;
        const prevY = h - points[i - 1] * (h - 36);
        const cx = (prevX + x) / 2;
        ctx.bezierCurveTo(cx, prevY, cx, y, x, y);
      }
    });
    ctx.lineTo(w, h);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, fillAlpha);
    grad.addColorStop(1, "rgba(5,2,18,0)");
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.beginPath();
    points.forEach((p, i) => {
      const x = (i / (points.length - 1)) * w;
      const y = h - p * (h - 36);
      if (i === 0) ctx.moveTo(x, y);
      else {
        const prevX = ((i - 1) / (points.length - 1)) * w;
        const prevY = h - points[i - 1] * (h - 36);
        const cx = (prevX + x) / 2;
        ctx.bezierCurveTo(cx, prevY, cx, y, x, y);
      }
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.stroke();
  };

  if (visibleWaves.soc) drawCurve([0.28, 0.52, 0.68, 0.78, 0.9], "#00B4D8", "rgba(0, 180, 216, 0.25)");
  if (visibleWaves.it) drawCurve([0.42, 0.48, 0.62, 0.74, 0.84], "#7B4DFF", "rgba(123, 77, 255, 0.22)");
  if (visibleWaves.ai) drawCurve([0.18, 0.34, 0.56, 0.82, 0.94], "#7ED321", "rgba(126, 211, 33, 0.20)");

  if (visibleWaves.aiLine) {
    const pts = [0.22, 0.38, 0.6, 0.85, 0.96];
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    pts.forEach((p, i) => {
      const x = (i / (pts.length - 1)) * w;
      const y = h - p * (h - 36);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
}

function initScrollRevealsAndCounters() {
  const reveals = document.querySelectorAll("[data-reveal]");
  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("revealed");
          e.target.querySelectorAll(".count-up").forEach((numEl) => {
            if (numEl.dataset.counted) return;
            numEl.dataset.counted = "1";
            const target = Number(numEl.dataset.target);
            let cur = 0;
            const step = Math.max(1, Math.ceil(target / 24));
            const t = setInterval(() => {
              cur = Math.min(target, cur + step);
              numEl.textContent = String(cur);
              if (cur >= target) clearInterval(t);
            }, 24);
          });
          obs.unobserve(e.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  reveals.forEach((el) => obs.observe(el));
}

function inferCategory(name, desc) {
  const hay = `${name} ${desc || ""}`.toLowerCase();
  if (/soc|security|hardening|triage|log|mitre/.test(hay)) return "soc";
  if (/ai|agent|llm|embed|mcp/.test(hay)) return "ai";
  return "it";
}

function renderExperience() {
  const list = document.getElementById("experienceList");
  list.innerHTML = PROFILE.experience
    .map(
      (e) => `
      <article class="exp-card">
        <h4>${e.role}</h4>
        <div class="exp-meta">${e.company} • ${e.period}</div>
        <ul>${e.highlights.slice(0, 2).map((h) => `<li>${h}</li>`).join("")}</ul>
      </article>`
    )
    .join("");
}

function renderAccordion() {
  const list = document.getElementById("accordionList");
  list.innerHTML = ACCORDION_ITEMS.map(
    (item, idx) => `
    <div class="acc-row ${idx % 2 === 1 ? "dark-row" : ""} ${idx === 0 ? "open" : ""}">
      <button class="acc-btn">
        <span>${item.title}</span>
        <span class="acc-plus">${idx === 0 ? "−" : "+"}</span>
      </button>
      <div class="acc-panel">${item.body}</div>
    </div>`
  ).join("");

  list.querySelectorAll(".acc-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const row = btn.parentElement;
      const isOpen = row.classList.toggle("open");
      btn.querySelector(".acc-plus").textContent = isOpen ? "−" : "+";
    });
  });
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
  document.getElementById("projectsGrid").innerHTML = filtered
    .map(
      (r) => `
      <article class="repo-card">
        <div>
          <span class="repo-tag">${r.category.toUpperCase()} • ${r.lang || "Multi-stack"}</span>
          <h4>${r.name}</h4>
          <p>${r.desc || "Enterprise security & automation repository."}</p>
        </div>
        <a href="${r.url}" target="_blank" rel="noreferrer" class="repo-link">View project ↗</a>
      </article>`
    )
    .join("");
}

async function syncLiveGithub() {
  try {
    const resp = await fetch(`https://api.github.com/users/${PROFILE.handle}/repos?sort=updated&per_page=18`);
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
        category: inferCategory(r.name, r.description)
      }));
    if (mapped.length > 0) {
      ALL_REPOS = mapped;
      renderProjects();
      showToast(`Synced ${mapped.length} live repos from @${PROFILE.handle}`);
      appendTerminal(`[ok] Synced ${mapped.length} live repositories.`);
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
  if (cmd === "help") { appendTerminal("Commands: whoami | skills | soc | projects | contact | sync | clear"); return; }
  if (cmd === "whoami") { appendTerminal(`${PROFILE.name} (@${PROFILE.handle}) — ${PROFILE.location}\n${PROFILE.headline}`); return; }
  if (cmd === "skills") { appendTerminal(PROFILE.skillCategories.map((c) => `* ${c.title}: ${c.items.join(", ")}`).join("\n")); return; }
  if (cmd === "soc") { appendTerminal(PROFILE.skillCategories[0].items.join(" | ")); return; }
  if (cmd === "projects") { appendTerminal(ALL_REPOS.slice(0, 6).map((r) => `- ${r.name}: ${r.url}`).join("\n")); return; }
  if (cmd === "contact") { appendTerminal(`Email: ${PROFILE.email}\nPhone: ${PROFILE.phone}\nGitHub: ${PROFILE.github}`); return; }
  if (cmd === "sync") { syncLiveGithub(); return; }
  appendTerminal(`Unknown command '${cmd}'. Type 'help'.`);
}

async function init() {
  runPreloader();
  const resp = await fetch("data/profile.json");
  PROFILE = await resp.json();

  document.getElementById("heroSummary").textContent = PROFILE.summary;
  ALL_REPOS = PROFILE.featuredRepos.map((r) => ({ ...r, stars: 0 }));

  renderExperience();
  renderAccordion();
  renderProjects();
  drawWaveChart();
  window.addEventListener("resize", drawWaveChart);
  initScrollRevealsAndCounters();

  document.querySelectorAll(".wave-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.wave;
      visibleWaves[k] = !visibleWaves[k];
      btn.classList.toggle("active", visibleWaves[k]);
      drawWaveChart();
    });
  });

  document.getElementById("simOutput").textContent = SIM_SCENARIOS.powershell;
  document.querySelectorAll(".sim-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".sim-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("simOutput").textContent = SIM_SCENARIOS[btn.dataset.sim];
    });
  });

  appendTerminal(`Welcome to ${PROFILE.name}'s CLI. Type 'help'.`);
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

  document.querySelectorAll(".filter-pills .pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-pills .pill").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      activeRepoFilter = btn.dataset.filter;
      renderProjects();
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
