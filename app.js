let PROFILE = null;
let ALL_REPOS = [];
let activeSkillFilter = "all";
let activeRepoFilter = "all";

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

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("show");
  setTimeout(() => toastEl.classList.remove("show"), 2200);
}

function appendTerminal(text) {
  termOut.textContent += (termOut.textContent ? "\n" : "") + text;
  termOut.scrollTop = termOut.scrollHeight;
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
      <div class="skill-group">
        <h4>${cat.title}</h4>
        <div class="tag-wrap">
          ${cat.items.map((item) => `<span class="tag">${item}</span>`).join("")}
        </div>
      </div>`
    )
    .join("");
}

function renderExperience() {
  document.getElementById("experienceList").innerHTML = PROFILE.experience
    .map(
      (e) => `
      <article class="exp-item">
        <div class="exp-top">
          <div>
            <strong>${e.role}</strong>
            <div class="exp-company">${e.company} • ${e.location}</div>
          </div>
          <span class="exp-period">${e.period}</span>
        </div>
        <ul>${e.highlights.map((h) => `<li>${h}</li>`).join("")}</ul>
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
  document.getElementById("projectsGrid").innerHTML = filtered
    .map(
      (r) => `
      <article class="repo-tile">
        <div>
          <a href="${r.url}" target="_blank" rel="noreferrer">${r.name}</a>
          <p>${r.desc || "Enterprise security & automation repository."}</p>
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
  const resp = await fetch("data/profile.json");
  PROFILE = await resp.json();

  document.getElementById("heroSummary").textContent = PROFILE.summary;
  document.getElementById("metricsGrid").innerHTML = PROFILE.metrics
    .map(
      (m) => `
      <div class="kpi-box">
        <div class="kpi-val">${m.value}</div>
        <div class="kpi-lbl">${m.label}</div>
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

  ALL_REPOS = PROFILE.featuredRepos.map((r) => ({ ...r, stars: 0 }));
  renderSkills();
  renderExperience();
  renderProjects();

  document.getElementById("simOutput").textContent = SIM_SCENARIOS.powershell;
  document.querySelectorAll(".tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("simOutput").textContent = SIM_SCENARIOS[btn.dataset.sim];
    });
  });

  appendTerminal(`Welcome to ${PROFILE.name}'s workstation. Type 'help'.`);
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

  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      document.getElementById("terminalSection").scrollIntoView({ behavior: "smooth" });
      termInput.focus();
    }
  });
}

init();
