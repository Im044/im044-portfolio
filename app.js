let PROFILE = null;
let ALL_REPOS = [];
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

const INTERVIEW_FAQS = [
  {
    q: "Tell me about yourself in 60 seconds.",
    a: "I'm Muhammed Muffasil, an enterprise IT & SOC L2 specialist in Hyderabad with 4+ years of hands-on experience across Microsoft 365, Entra ID, Active Directory, Intune, Defender, Sophos, Zorus, and AWS VPCs. I sustain 98%+ SLA compliance and build PowerShell, Python, and local AI automation that cut onsite interventions by 30%+."
  },
  {
    q: "How do you handle a Tier-2 security or identity incident?",
    a: "I correlate endpoint telemetry (Defender/Sophos/Sysmon) with identity logs (Entra ID / AD DS Kerberos & NTLM), isolate affected hosts or revoke sessions immediately, perform root-cause analysis, and codify prevention via GPOs, Conditional Access, or Intune compliance policies."
  },
  {
    q: "What makes your background stand out for SOC L2 or Senior IT?",
    a: "Most candidates only monitor tickets or only write scripts. I combine 4+ years of production enterprise support (Cameo Global, Tech Mahindra/Verizon B2B, Foundever) with real open-source AI & SOC tooling—including my MITRE ATT&CK triage agent and automated server hardening baselines."
  },
  {
    q: "How can someone fork this portfolio website for themselves?",
    a: "Click 'Fork This Template' in the footer, edit data/profile.json with your own resume and GitHub handle, enable GitHub Pages (GitHub Actions), and your site deploys automatically in under 2 minutes."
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

function inferCategory(name, desc) {
  const hay = `${name} ${desc || ""}`.toLowerCase();
  if (/soc|security|hardening|triage|log|mitre/.test(hay)) return "soc";
  if (/ai|agent|llm|embed|mcp/.test(hay)) return "ai";
  return "it";
}

function initFloatingNote() {
  const note = document.getElementById("floatingNote");
  const head = document.getElementById("noteHeader");
  document.getElementById("noteCollapse").addEventListener("click", () => note.classList.toggle("collapsed"));
  document.getElementById("noteClose").addEventListener("click", () => note.remove());

  let dragging = false, ox = 0, oy = 0;
  head.addEventListener("mousedown", (e) => {
    if (e.target.tagName === "BUTTON") return;
    dragging = true;
    const rect = note.getBoundingClientRect();
    ox = e.clientX - rect.left;
    oy = e.clientY - rect.top;
    note.style.right = "auto";
    note.style.bottom = "auto";
    note.style.left = `${rect.left}px`;
    note.style.top = `${rect.top}px`;
  });
  document.addEventListener("mousemove", (e) => {
    if (!dragging) return;
    note.style.left = `${e.clientX - ox}px`;
    note.style.top = `${e.clientY - oy}px`;
  });
  document.addEventListener("mouseup", () => { dragging = false; });
}

function renderExperienceMatrix() {
  const box = document.getElementById("experienceMatrix");
  const expCards = PROFILE.experience.map(
    (e) => `
    <article class="ascii-card">
      <pre>+----------------------------------+
| ${e.role.slice(0, 32).padEnd(32, " ")} |
| ${e.company.slice(0, 32).padEnd(32, " ")} |
| ${e.period.slice(0, 32).padEnd(32, " ")} |
+----------------------------------+</pre>
      <ul>${e.highlights.map((h) => `<li>${h}</li>`).join("")}</ul>
    </article>`
  );

  const eduCard = `
    <article class="ascii-card">
      <pre>+----------------------------------+
| EDUCATION &amp; CERTIFICATIONS       |
| MBA (2024) • B.Com (2021)        |
+----------------------------------+</pre>
      <ul>${PROFILE.certifications.slice(0, 6).map((c) => `<li>${c}</li>`).join("")}</ul>
    </article>`;

  box.innerHTML = expCards.join("") + eduCard;
}

function renderFaqs() {
  const list = document.getElementById("faqList");
  list.innerHTML = INTERVIEW_FAQS.map(
    (item, i) => `
    <div class="faq-item ${i === 0 ? "open" : ""}">
      <button class="faq-q"><span>${item.q}</span><span>${i === 0 ? "−" : "+"}</span></button>
      <div class="faq-a">${item.a}</div>
    </div>`
  ).join("");

  list.querySelectorAll(".faq-q").forEach((btn) => {
    btn.addEventListener("click", () => {
      const parent = btn.parentElement;
      const open = parent.classList.toggle("open");
      btn.lastElementChild.textContent = open ? "−" : "+";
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
  const grid = document.getElementById("projectsGrid");
  grid.innerHTML = filtered
    .map(
      (r) => `
      <article class="repo-card">
        <div>
          <div class="repo-date">${r.lang || "Multi-stack"} · ★ ${r.stars ?? 0}</div>
          <a href="${r.url}" target="_blank" rel="noreferrer" class="repo-title">${r.name}</a>
          <p>${r.desc || "Open-source security & automation repository."}</p>
        </div>
        <div><span class="repo-pill">${r.category.toUpperCase()}</span></div>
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
      showToast(`Synced ${mapped.length} live repos`);
      appendTerminal(`[ok] Synced ${mapped.length} live repositories from @${PROFILE.handle}.`);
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

function initAnimations() {
  // Staggered highlight sweep on hero load
  const highlights = document.querySelectorAll(".hero-serif .hl");
  highlights.forEach((el, idx) => {
    setTimeout(() => el.classList.add("revealed"), 180 + idx * 190);
  });

  // Scroll-triggered reveal for editorial sections, cards, and FAQ items
  const targets = document.querySelectorAll(
    ".editorial-section, .foot-item, .agent-col, .cream-studio, .ascii-card, .faq-item, .repo-card"
  );
  targets.forEach((el) => el.classList.add("reveal"));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  targets.forEach((el) => observer.observe(el));

  // Auto-play Studio SOC L2 walkthrough until user clicks
  let userInteracted = false;
  const keys = ["powershell", "bruteforce", "exfil"];
  let step = 0;
  const simBtns = document.querySelectorAll(".sim-btn");
  simBtns.forEach((b) => b.addEventListener("click", () => { userInteracted = true; }));

  setInterval(() => {
    if (userInteracted) return;
    step = (step + 1) % keys.length;
    const key = keys[step];
    simBtns.forEach((b) => b.classList.toggle("active", b.dataset.sim === key));
    document.getElementById("simOutput").textContent = SIM_SCENARIOS[key];
  }, 4200);
}

async function init() {
  initFloatingNote();
  const resp = await fetch("data/profile.json");
  PROFILE = await resp.json();

  document.getElementById("heroSummary").textContent = PROFILE.summary;
  ALL_REPOS = PROFILE.featuredRepos.map((r) => ({ ...r, stars: 0 }));

  renderExperienceMatrix();
  renderFaqs();
  renderProjects();
  initAnimations();

  document.getElementById("simOutput").textContent = SIM_SCENARIOS.powershell;
  document.querySelectorAll(".sim-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".sim-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("simOutput").textContent = SIM_SCENARIOS[btn.dataset.sim];
    });
  });

  appendTerminal(`Welcome to ${PROFILE.name}'s interactive studio. Type 'help'.`);
  syncLiveGithub();

  const copyEmail = async () => {
    await navigator.clipboard.writeText(PROFILE.email);
    showToast(`Copied ${PROFILE.email}`);
  };
  document.getElementById("reachOutBtn").addEventListener("click", copyEmail);
  document.getElementById("copyEmailPill").addEventListener("click", copyEmail);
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
      activeRepoFilter = btn.dataset.filter;
      renderProjects();
    });
  });

  document.getElementById("askForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const q = document.getElementById("askInput").value.trim().toLowerCase();
    const reply = document.getElementById("askReply");
    if (!q) return;
    if (/sla|metric|impact/.test(q)) reply.textContent = "Sustained 98%+ SLA across ConnectWise & Freshdesk, and reduced onsite interventions by 30%+ via RMM.";
    else if (/entra|ad|intune|m365/.test(q)) reply.textContent = "4+ yrs managing Entra ID, AD DS/GPO, Hybrid Entra Connect, Intune MDM/Autopilot, RBAC, MFA & Conditional Access.";
    else if (/aws|cloud|linux|docker/.test(q)) reply.textContent = "Configured AWS VPCs (subnets, IGW, NAT, NACLs), hardened Ubuntu/CentOS servers, and built Docker/CI pipelines.";
    else reply.textContent = "4+ yrs Enterprise IT & SOC L2 + AI Automation. Email mdmufasil893@gmail.com or try the Terminal above!";
    reply.classList.add("show");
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
