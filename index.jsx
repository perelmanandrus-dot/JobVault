import { useState, useEffect, useRef, useCallback } from "react";

// ─── Storage ─────────────────────────────────────────────────────────────────
async function loadProjects() {
  try { const r = await window.storage.get("jv-projects"); return r ? JSON.parse(r.value) : []; } catch { return []; }
}
async function saveProjects(p) {
  try { await window.storage.set("jv-projects", JSON.stringify(p)); } catch {}
}

// ─── Helpers ─────────────────────────────────────────────────────────────────
const fmt = (d) => new Date(d).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const now = () => new Date().toISOString();

// ─── Icons ────────────────────────────────────────────────────────────────────
const Ico = ({ d, s = 18, w = 1.75 }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={w} strokeLinecap="round" strokeLinejoin="round">
    {Array.isArray(d) ? d.map((p, i) => <path key={i} d={p} />) : <path d={d} />}
  </svg>
);
const IC = {
  shield:    ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"],
  folder:    ["M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"],
  plus:      ["M12 5v14","M5 12h14"],
  upload:    ["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4","M17 8l-5-5-5 5","M12 3v12"],
  trash:     ["M3 6h18","M8 6V4h8v2","M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"],
  back:      ["M19 12H5","M12 5l-7 7 7 7"],
  logout:    ["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4","M16 17l5-5-5-5","M21 12H9"],
  camera:    ["M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z","M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"],
  x:         ["M18 6L6 18","M6 6l12 12"],
  notes:     ["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z","M14 2v6h6","M16 13H8","M16 17H8","M10 9H8"],
  download:  ["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4","M7 10l5 5 5-5","M12 15V3"],
  check:     ["M20 6L9 17l-5-5"],
  clock:     ["M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z","M12 6v6l4 2"],
  image:     ["M21 19V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z","M8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z","M21 15l-5-5L5 21"],
  grid:      ["M3 3h7v7H3z","M14 3h7v7h-7z","M14 14h7v7h-7z","M3 14h7v7H3z"],
  lock:      ["M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2z","M7 11V7a5 5 0 0 1 10 0v4"],
};

// ─── CSS ─────────────────────────────────────────────────────────────────────
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@300;400;500;600;700&display=swap');

*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

:root {
  --bg:        #0a0b0d;
  --bg-1:      #111318;
  --bg-2:      #181b22;
  --bg-3:      #1f232c;
  --border:    rgba(255,255,255,.07);
  --border-2:  rgba(255,255,255,.12);
  --text:      #f0f2f5;
  --text-2:    #8b92a5;
  --text-3:    #555e72;
  --blue:      #3b82f6;
  --blue-dim:  rgba(59,130,246,.15);
  --blue-glow: rgba(59,130,246,.25);
  --green:     #10b981;
  --green-dim: rgba(16,185,129,.12);
  --red:       #ef4444;
  --red-dim:   rgba(239,68,68,.12);
  --gold:      #f59e0b;
  --r:         10px;
  --r-sm:      7px;
  --shadow:    0 1px 2px rgba(0,0,0,.4), 0 4px 16px rgba(0,0,0,.3);
  --shadow-lg: 0 8px 40px rgba(0,0,0,.5);
}

body {
  font-family: 'Geist', system-ui, sans-serif;
  background: var(--bg);
  color: var(--text);
  -webkit-font-smoothing: antialiased;
  min-height: 100vh;
}

/* ── Scrollbar ── */
::-webkit-scrollbar { width: 6px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: var(--bg-3); border-radius: 99px; }

/* ── Layout ── */
.app { min-height: 100vh; display: flex; flex-direction: column; }
.page { flex: 1; max-width: 1000px; margin: 0 auto; padding: 36px 24px; width: 100%; }

/* ── Nav ── */
.nav {
  height: 56px;
  border-bottom: 1px solid var(--border);
  background: rgba(10,11,13,.85);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  display: flex; align-items: center; justify-content: space-between;
  padding: 0 24px;
  position: sticky; top: 0; z-index: 100;
}
.nav-logo {
  display: flex; align-items: center; gap: 9px;
  cursor: pointer; user-select: none;
}
.nav-logo-mark {
  width: 30px; height: 30px;
  background: linear-gradient(135deg, #1d4ed8 0%, #3b82f6 100%);
  border-radius: 7px;
  display: flex; align-items: center; justify-content: center;
  color: white;
  box-shadow: 0 0 0 1px rgba(59,130,246,.3), 0 2px 8px rgba(59,130,246,.2);
}
.nav-logo-name {
  font-family: 'Geist', sans-serif;
  font-weight: 600;
  font-size: .95rem;
  letter-spacing: -.01em;
  color: var(--text);
}
.nav-right { display: flex; align-items: center; gap: 10px; }
.nav-user {
  font-size: .8rem;
  color: var(--text-2);
  padding: 4px 10px;
  background: var(--bg-2);
  border: 1px solid var(--border);
  border-radius: 99px;
}

/* ── Buttons ── */
.btn {
  display: inline-flex; align-items: center; gap: 7px;
  padding: 8px 16px;
  border-radius: var(--r-sm);
  font-family: 'Geist', sans-serif;
  font-size: .83rem;
  font-weight: 500;
  letter-spacing: -.01em;
  cursor: pointer;
  transition: all .15s;
  border: none;
  white-space: nowrap;
  text-decoration: none;
}
.btn-primary {
  background: var(--blue);
  color: #fff;
  box-shadow: 0 0 0 1px rgba(59,130,246,.5), 0 2px 8px rgba(59,130,246,.25);
}
.btn-primary:hover { background: #2563eb; box-shadow: 0 0 0 1px rgba(59,130,246,.6), 0 4px 16px rgba(59,130,246,.35); }
.btn-ghost {
  background: var(--bg-2);
  color: var(--text-2);
  border: 1px solid var(--border-2);
}
.btn-ghost:hover { background: var(--bg-3); color: var(--text); border-color: rgba(255,255,255,.18); }
.btn-danger { background: var(--red-dim); color: var(--red); border: 1px solid rgba(239,68,68,.2); }
.btn-danger:hover { background: rgba(239,68,68,.2); }
.btn-icon { width: 34px; height: 34px; padding: 0; justify-content: center; }

/* ── Page header ── */
.page-hdr {
  display: flex; align-items: center; justify-content: space-between;
  margin-bottom: 28px; gap: 12px; flex-wrap: wrap;
}
.page-hdr-left { display: flex; align-items: center; gap: 12px; }
.back-btn {
  width: 34px; height: 34px;
  border-radius: var(--r-sm);
  background: var(--bg-2);
  border: 1px solid var(--border-2);
  color: var(--text-2);
  cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: all .15s;
}
.back-btn:hover { background: var(--bg-3); color: var(--text); }
.page-title {
  font-family: 'Geist', sans-serif;
  font-weight: 600;
  font-size: 1.35rem;
  letter-spacing: -.02em;
  color: var(--text);
}

/* ── Project grid ── */
.proj-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 12px;
}
.proj-card {
  background: var(--bg-1);
  border: 1px solid var(--border);
  border-radius: var(--r);
  padding: 20px;
  cursor: pointer;
  transition: border-color .2s, box-shadow .2s, transform .2s;
  position: relative;
  overflow: hidden;
}
.proj-card::before {
  content: '';
  position: absolute; inset: 0;
  background: linear-gradient(135deg, rgba(59,130,246,.04) 0%, transparent 60%);
  opacity: 0; transition: opacity .2s;
}
.proj-card:hover { border-color: rgba(59,130,246,.35); box-shadow: 0 0 0 1px rgba(59,130,246,.1), var(--shadow); transform: translateY(-1px); }
.proj-card:hover::before { opacity: 1; }
.proj-card-top { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 14px; }
.proj-icon-wrap {
  width: 38px; height: 38px;
  background: var(--blue-dim);
  border: 1px solid rgba(59,130,246,.2);
  border-radius: var(--r-sm);
  display: flex; align-items: center; justify-content: center;
  color: var(--blue);
}
.proj-del-btn {
  width: 28px; height: 28px;
  border-radius: 6px;
  background: transparent;
  border: 1px solid transparent;
  color: var(--text-3);
  cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  opacity: 0;
  transition: all .15s;
}
.proj-card:hover .proj-del-btn { opacity: 1; }
.proj-del-btn:hover { background: var(--red-dim); color: var(--red); border-color: rgba(239,68,68,.2); }
.proj-name {
  font-weight: 600; font-size: .95rem;
  letter-spacing: -.01em;
  color: var(--text);
  margin-bottom: 4px;
}
.proj-meta { font-size: .75rem; color: var(--text-3); }
.proj-footer {
  display: flex; align-items: center; justify-content: space-between;
  margin-top: 14px; padding-top: 14px;
  border-top: 1px solid var(--border);
}
.proj-stat {
  display: flex; align-items: center; gap: 5px;
  font-size: .75rem; color: var(--text-3);
}

/* ── Photo grid ── */
.photo-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: 10px;
}
.photo-card {
  background: var(--bg-1);
  border: 1px solid var(--border);
  border-radius: var(--r);
  overflow: hidden;
  transition: border-color .15s, box-shadow .15s;
}
.photo-card:hover { border-color: var(--border-2); box-shadow: var(--shadow); }
.photo-thumb {
  position: relative;
  aspect-ratio: 1;
  background: var(--bg-2);
  overflow: hidden;
}
.photo-thumb img {
  width: 100%; height: 100%;
  object-fit: cover; display: block;
  transition: transform .25s;
}
.photo-card:hover .photo-thumb img { transform: scale(1.04); }
.photo-overlay {
  position: absolute; inset: 0;
  background: linear-gradient(to top, rgba(0,0,0,.55) 0%, transparent 50%);
  opacity: 0; transition: opacity .2s;
}
.photo-card:hover .photo-overlay { opacity: 1; }
.photo-actions {
  position: absolute;
  top: 7px; right: 7px;
  display: flex; flex-direction: column; gap: 5px;
  opacity: 0; transition: opacity .15s;
}
.photo-card:hover .photo-actions { opacity: 1; }
.photo-action-btn {
  width: 28px; height: 28px;
  border-radius: 6px;
  background: rgba(10,11,13,.75);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255,255,255,.12);
  color: #fff;
  cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: background .15s;
  text-decoration: none;
}
.photo-action-btn:hover { background: rgba(10,11,13,.92); }
.photo-action-btn.del:hover { background: var(--red); border-color: var(--red); }
.photo-action-btn.dl:hover { background: var(--blue); border-color: var(--blue); }
.photo-meta {
  padding: 8px 10px 10px;
  border-top: 1px solid var(--border);
}
.photo-label-row { display: flex; align-items: center; gap: 4px; }
.photo-label-inp {
  flex: 1; min-width: 0;
  background: transparent;
  border: none; outline: none;
  font-family: 'Geist', sans-serif;
  font-size: .78rem; font-weight: 500;
  color: var(--text-2);
  padding: 3px 5px;
  border-radius: 5px;
  transition: background .15s, color .15s;
}
.photo-label-inp::placeholder { color: var(--text-3); }
.photo-label-inp:focus { background: var(--bg-3); color: var(--text); outline: 1px solid rgba(59,130,246,.4); }
.photo-notes-btn {
  width: 24px; height: 24px;
  border-radius: 5px; border: none;
  background: transparent;
  color: var(--text-3);
  cursor: pointer;
  display: flex; align-items: center; justify-content: center;
  transition: background .15s, color .15s;
  flex-shrink: 0;
}
.photo-notes-btn:hover { background: var(--bg-3); color: var(--text-2); }
.photo-notes-btn.active { color: var(--blue); }
.photo-date { font-size: .68rem; color: var(--text-3); margin-top: 4px; padding-left: 5px; }

/* ── Upload zone ── */
.upload-zone {
  border: 1.5px dashed var(--border-2);
  border-radius: var(--r);
  padding: 28px;
  text-align: center;
  cursor: pointer;
  transition: all .2s;
  background: transparent;
  margin-bottom: 24px;
}
.upload-zone:hover, .upload-zone.drag {
  border-color: var(--blue);
  background: var(--blue-dim);
}
.upload-zone-icon { color: var(--text-3); margin-bottom: 8px; transition: color .2s; }
.upload-zone:hover .upload-zone-icon, .upload-zone.drag .upload-zone-icon { color: var(--blue); }
.upload-zone-title { font-size: .875rem; font-weight: 500; color: var(--text-2); margin-bottom: 3px; }
.upload-zone-sub { font-size: .75rem; color: var(--text-3); }

/* ── Empty ── */
.empty-state {
  grid-column: 1/-1;
  padding: 64px 20px;
  text-align: center;
}
.empty-icon { color: var(--text-3); margin-bottom: 14px; }
.empty-title { font-weight: 600; font-size: 1rem; letter-spacing: -.01em; color: var(--text-2); margin-bottom: 6px; }
.empty-sub { font-size: .83rem; color: var(--text-3); }

/* ── Chips / badges ── */
.badge {
  display: inline-flex; align-items: center; gap: 5px;
  padding: 3px 9px;
  border-radius: 99px;
  font-size: .72rem; font-weight: 500;
  background: var(--bg-2); border: 1px solid var(--border);
  color: var(--text-3);
}
.badge.green { background: var(--green-dim); border-color: rgba(16,185,129,.2); color: var(--green); }
.badge.blue  { background: var(--blue-dim);  border-color: rgba(59,130,246,.2);  color: var(--blue); }

/* ── Modal ── */
.backdrop {
  position: fixed; inset: 0;
  background: rgba(0,0,0,.65);
  backdrop-filter: blur(4px);
  display: flex; align-items: center; justify-content: center;
  z-index: 200; padding: 20px;
  animation: fadeIn .15s ease;
}
@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
.modal {
  background: var(--bg-1);
  border: 1px solid var(--border-2);
  border-radius: 14px;
  box-shadow: var(--shadow-lg);
  padding: 28px;
  width: 100%; max-width: 440px;
  animation: slideUp .18s ease;
}
@keyframes slideUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
.modal-title { font-weight: 600; font-size: 1.05rem; letter-spacing: -.01em; margin-bottom: 18px; }
.modal-actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 20px; }
.modal.wide { max-width: 500px; }

/* ── Form field ── */
.field { display: flex; flex-direction: column; gap: 6px; }
.field label { font-size: .75rem; font-weight: 500; color: var(--text-3); letter-spacing: .02em; text-transform: uppercase; }
.field input, .notes-ta {
  padding: 9px 12px;
  background: var(--bg-2);
  border: 1px solid var(--border-2);
  border-radius: var(--r-sm);
  font-family: 'Geist', sans-serif;
  font-size: .875rem;
  color: var(--text);
  outline: none;
  transition: border-color .15s, box-shadow .15s;
}
.field input:focus, .notes-ta:focus {
  border-color: rgba(59,130,246,.5);
  box-shadow: 0 0 0 3px rgba(59,130,246,.1);
}
.notes-ta { width: 100%; min-height: 110px; resize: vertical; line-height: 1.6; }
.notes-ta::placeholder { color: var(--text-3); }

/* ── Login ── */
.login-wrap {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 1fr 1fr;
  background: var(--bg);
}
.login-left {
  display: flex; flex-direction: column; justify-content: center;
  padding: 60px 56px;
  border-right: 1px solid var(--border);
}
.login-right {
  display: flex; flex-direction: column; justify-content: center;
  padding: 60px 56px;
  background: var(--bg-1);
  position: relative; overflow: hidden;
}
.login-right::before {
  content: '';
  position: absolute;
  width: 480px; height: 480px;
  background: radial-gradient(circle, rgba(59,130,246,.12) 0%, transparent 70%);
  top: -100px; right: -100px;
  pointer-events: none;
}
.login-logo { display: flex; align-items: center; gap: 10px; margin-bottom: 48px; }
.login-logo-mark {
  width: 36px; height: 36px;
  background: linear-gradient(135deg, #1d4ed8, #3b82f6);
  border-radius: 9px;
  display: flex; align-items: center; justify-content: center;
  color: #fff;
  box-shadow: 0 0 0 1px rgba(59,130,246,.4), 0 4px 16px rgba(59,130,246,.2);
}
.login-logo-name { font-weight: 700; font-size: 1.1rem; letter-spacing: -.02em; }
.login-headline {
  font-family: 'Instrument Serif', Georgia, serif;
  font-size: 2.2rem;
  line-height: 1.2;
  letter-spacing: -.02em;
  color: var(--text);
  margin-bottom: 10px;
}
.login-sub { font-size: .875rem; color: var(--text-2); margin-bottom: 36px; line-height: 1.6; }
.login-form { display: flex; flex-direction: column; gap: 14px; }
.login-hint { font-size: .72rem; color: var(--text-3); margin-top: 14px; text-align: center; }
.trust-list { display: flex; flex-direction: column; gap: 16px; }
.trust-item { display: flex; align-items: flex-start; gap: 12px; }
.trust-icon {
  width: 32px; height: 32px; flex-shrink: 0;
  background: var(--blue-dim);
  border: 1px solid rgba(59,130,246,.2);
  border-radius: 8px;
  display: flex; align-items: center; justify-content: center;
  color: var(--blue);
  margin-top: 1px;
}
.trust-title { font-weight: 500; font-size: .875rem; color: var(--text); margin-bottom: 2px; }
.trust-desc { font-size: .78rem; color: var(--text-3); line-height: 1.5; }
.trust-header {
  margin-bottom: 32px;
}
.trust-header-eyebrow {
  font-size: .72rem; font-weight: 500; text-transform: uppercase; letter-spacing: .1em;
  color: var(--blue); margin-bottom: 10px;
}
.trust-header-title {
  font-family: 'Instrument Serif', Georgia, serif;
  font-size: 1.6rem; line-height: 1.25;
  letter-spacing: -.01em;
  color: var(--text);
}

/* ── Stats bar ── */
.stats-bar {
  display: flex; gap: 8px; flex-wrap: wrap;
  margin-bottom: 24px;
}
.stat-pill {
  display: flex; align-items: center; gap: 6px;
  padding: 6px 12px;
  background: var(--bg-1);
  border: 1px solid var(--border);
  border-radius: var(--r-sm);
  font-size: .78rem; color: var(--text-2);
}
.stat-pill strong { color: var(--text); font-weight: 600; }

/* ── Section heading ── */
.section-hdr {
  display: flex; align-items: center; gap: 8px;
  font-size: .72rem; font-weight: 500;
  text-transform: uppercase; letter-spacing: .08em;
  color: var(--text-3); margin-bottom: 14px;
}
.section-hdr::after { content: ''; flex: 1; height: 1px; background: var(--border); }

/* ── Banner ── */
.proof-banner {
  background: linear-gradient(135deg, rgba(29,78,216,.2) 0%, rgba(59,130,246,.08) 100%);
  border: 1px solid rgba(59,130,246,.2);
  border-radius: var(--r);
  padding: 16px 20px;
  display: flex; align-items: center; gap: 14px;
  margin-bottom: 28px;
}
.proof-banner-icon { color: var(--blue); flex-shrink: 0; }
.proof-banner-text { font-size: .83rem; color: var(--text-2); line-height: 1.5; }
.proof-banner-text strong { color: var(--text); font-weight: 500; }

@media (max-width: 700px) {
  .login-wrap { grid-template-columns: 1fr; }
  .login-right { display: none; }
  .login-left { padding: 40px 24px; }
  .login-headline { font-size: 1.8rem; }
  .page { padding: 24px 16px; }
  .photo-grid { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); }
}
`;

// ─── App ─────────────────────────────────────────────────────────────────────
export default function JobVault() {
  const [user, setUser] = useState(null);
  const [projects, setProjects] = useState([]);
  const [currentProject, setCurrentProject] = useState(null);
  const [showNewProject, setShowNewProject] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [notesModal, setNotesModal] = useState(null);
  const [newName, setNewName] = useState("");
  const [loginUser, setLoginUser] = useState("");
  const [loginPass, setLoginPass] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(true);
  const fileRef = useRef();

  useEffect(() => {
    const s = document.createElement("style");
    s.textContent = CSS;
    document.head.appendChild(s);
    return () => document.head.removeChild(s);
  }, []);

  useEffect(() => {
    loadProjects().then(p => { setProjects(p); setLoading(false); });
  }, []);

  useEffect(() => {
    if (!loading) saveProjects(projects);
  }, [projects, loading]);

  // ── Auth ──
  const login = () => { if (loginUser.trim() && loginPass) setUser({ name: loginUser.trim() }); };

  // ── Projects ──
  const createProject = () => {
    const name = newName.trim();
    if (!name) return;
    const p = { id: Date.now().toString(), name, photos: [], createdAt: now(), updatedAt: null };
    setProjects(prev => [p, ...prev]);
    setNewName(""); setShowNewProject(false);
  };

  const deleteProject = (id) => {
    setProjects(prev => prev.filter(p => p.id !== id));
    if (currentProject?.id === id) setCurrentProject(null);
    setConfirmDelete(null);
  };

  // ── Photos ──
  const processFiles = useCallback((files) => {
    if (!currentProject) return;
    Array.from(files).forEach(file => {
      if (!file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = e => {
        const ts = now();
        const photo = { id: Date.now().toString() + Math.random(), src: e.target.result, name: file.name, uploadedAt: ts, label: "", notes: "" };
        setProjects(prev => prev.map(p => p.id === currentProject.id ? { ...p, photos: [photo, ...p.photos], updatedAt: ts } : p));
        setCurrentProject(prev => ({ ...prev, photos: [photo, ...prev.photos], updatedAt: ts }));
      };
      reader.readAsDataURL(file);
    });
  }, [currentProject]);

  const deletePhoto = id => {
    setProjects(prev => prev.map(p => p.id === currentProject.id ? { ...p, photos: p.photos.filter(ph => ph.id !== id) } : p));
    setCurrentProject(prev => ({ ...prev, photos: prev.photos.filter(ph => ph.id !== id) }));
  };

  const updateField = (photoId, field, value) => {
    const update = photos => photos.map(ph => ph.id === photoId ? { ...ph, [field]: value } : ph);
    setProjects(prev => prev.map(p => p.id === currentProject.id ? { ...p, photos: update(p.photos) } : p));
    setCurrentProject(prev => ({ ...prev, photos: update(prev.photos) }));
  };

  const onDrop = e => { e.preventDefault(); setIsDragging(false); processFiles(e.dataTransfer.files); };
  const openProject = id => { const p = projects.find(x => x.id === id); if (p) setCurrentProject(p); };

  const totalPhotos = projects.reduce((a, p) => a + p.photos.length, 0);

  // ════════════ LOGIN ════════════
  if (!user) return (
    <div className="login-wrap">
      <div className="login-left">
        <div className="login-logo">
          <div className="login-logo-mark"><Ico d={IC.shield} s={18} /></div>
          <span className="login-logo-name">JobVault</span>
        </div>
        <div className="login-headline">Every photo<br />is proof.</div>
        <div className="login-sub">Protect your business with documented jobsite records. Sign in to access your project evidence vault.</div>
        <div className="login-form">
          <div className="field">
            <label>Username</label>
            <input value={loginUser} onChange={e => setLoginUser(e.target.value)}
              placeholder="Enter your username"
              onKeyDown={e => e.key === "Enter" && login()} />
          </div>
          <div className="field">
            <label>Password</label>
            <input type="password" value={loginPass} onChange={e => setLoginPass(e.target.value)}
              placeholder="Enter your password"
              onKeyDown={e => e.key === "Enter" && login()} />
          </div>
          <button className="btn btn-primary" onClick={login}
            style={{ width: "100%", justifyContent: "center", padding: "10px" }}>
            Sign In to JobVault
          </button>
        </div>
        <div className="login-hint">Enter any credentials to continue.</div>
      </div>

      <div className="login-right">
        <div className="trust-header">
          <div className="trust-header-eyebrow">Built for Contractors</div>
          <div className="trust-header-title">Settle disputes<br />with confidence.</div>
        </div>
        <div className="trust-list">
          {[
            { icon: IC.shield, title: "Dispute-ready documentation", desc: "Never lose evidence of completed work. Every upload is timestamped and organized by project." },
            { icon: IC.lock,   title: "Your records, always safe", desc: "Secure, persistent storage for all your jobsite photos and notes — ready when you need them most." },
            { icon: IC.check,  title: "When questions arise, photos speak", desc: "Before-and-after records, labeled photos, and detailed notes give you the full picture." },
          ].map(({ icon, title, desc }, i) => (
            <div className="trust-item" key={i}>
              <div className="trust-icon"><Ico d={icon} s={16} /></div>
              <div><div className="trust-title">{title}</div><div className="trust-desc">{desc}</div></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  // ════════════ PROJECT PAGE ════════════
  if (currentProject) return (
    <div className="app">
      <nav className="nav">
        <div className="nav-logo" onClick={() => setCurrentProject(null)}>
          <div className="nav-logo-mark"><Ico d={IC.shield} s={15} /></div>
          <span className="nav-logo-name">JobVault</span>
        </div>
        <div className="nav-right">
          <span className="nav-user">{user.name}</span>
          <button className="btn btn-ghost btn-icon" onClick={() => { setUser(null); setCurrentProject(null); }} title="Log out">
            <Ico d={IC.logout} s={15} />
          </button>
        </div>
      </nav>

      <div className="page">
        <div className="page-hdr">
          <div className="page-hdr-left">
            <button className="back-btn" onClick={() => setCurrentProject(null)}><Ico d={IC.back} s={15} /></button>
            <div>
              <div className="page-title">{currentProject.name}</div>
              <div style={{ fontSize: ".75rem", color: "var(--text-3)", marginTop: 2 }}>
                {currentProject.updatedAt ? `Updated ${fmt(currentProject.updatedAt)}` : `Created ${fmt(currentProject.createdAt)}`}
              </div>
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => fileRef.current.click()}>
            <Ico d={IC.upload} s={15} /> Upload Photos
          </button>
          <input ref={fileRef} type="file" multiple accept="image/*" style={{ display: "none" }} onChange={e => processFiles(e.target.files)} />
        </div>

        <div className="proof-banner">
          <div className="proof-banner-icon"><Ico d={IC.shield} s={20} /></div>
          <div className="proof-banner-text">
            <strong>Protect your business with documented jobsite records.</strong> Photos are timestamped at upload. Labels and notes help you build an airtight record of every job.
          </div>
        </div>

        <div
          className={`upload-zone${isDragging ? " drag" : ""}`}
          onClick={() => fileRef.current.click()}
          onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
        >
          <div className="upload-zone-icon"><Ico d={IC.camera} s={26} /></div>
          <div className="upload-zone-title">Drop photos here or click to browse</div>
          <div className="upload-zone-sub">JPG, PNG, HEIC — each photo timestamped automatically</div>
        </div>

        {currentProject.photos.length > 0 && (
          <div className="stats-bar">
            <div className="stat-pill"><Ico d={IC.image} s={13} /><strong>{currentProject.photos.length}</strong> photo{currentProject.photos.length !== 1 ? "s" : ""}</div>
            <div className="stat-pill"><Ico d={IC.clock} s={13} />Last upload {fmt(currentProject.photos[0].uploadedAt)}</div>
          </div>
        )}

        {currentProject.photos.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon"><Ico d={IC.camera} s={36} /></div>
            <div className="empty-title">No photos yet</div>
            <div className="empty-sub">Upload your first photo to start building your project record.</div>
          </div>
        ) : (
          <>
            <div className="section-hdr"><Ico d={IC.grid} s={12} />Project Photos</div>
            <div className="photo-grid">
              {currentProject.photos.map(photo => (
                <div className="photo-card" key={photo.id}>
                  <div className="photo-thumb">
                    <img src={photo.src} alt={photo.label || photo.name} loading="lazy" />
                    <div className="photo-overlay" />
                    <div className="photo-actions">
                      <a className="photo-action-btn dl" href={photo.src}
                        download={photo.label ? `${photo.label}.jpg` : photo.name}
                        title="Download" onClick={e => e.stopPropagation()}>
                        <Ico d={IC.download} s={13} />
                      </a>
                      <button className="photo-action-btn del" onClick={() => deletePhoto(photo.id)} title="Delete">
                        <Ico d={IC.trash} s={13} />
                      </button>
                    </div>
                  </div>
                  <div className="photo-meta">
                    <div className="photo-label-row">
                      <input className="photo-label-inp"
                        value={photo.label || ""}
                        onChange={e => updateField(photo.id, "label", e.target.value)}
                        placeholder="Add label…" maxLength={80} />
                      <button
                        className={`photo-notes-btn${photo.notes ? " active" : ""}`}
                        title={photo.notes ? "Edit notes" : "Add notes"}
                        onClick={() => setNotesModal({ photoId: photo.id, notes: photo.notes || "" })}>
                        <Ico d={IC.notes} s={13} />
                      </button>
                    </div>
                    {photo.uploadedAt && <div className="photo-date">Uploaded {fmt(photo.uploadedAt)}</div>}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {notesModal && (() => {
        const photo = currentProject.photos.find(ph => ph.id === notesModal.photoId);
        return (
          <div className="backdrop" onClick={() => setNotesModal(null)}>
            <div className="modal wide" onClick={e => e.stopPropagation()}>
              <div className="modal-title">Photo Notes</div>
              {photo && (
                <div style={{ display: "flex", gap: 12, marginBottom: 16, alignItems: "center" }}>
                  <img src={photo.src} alt="" style={{ width: 56, height: 56, objectFit: "cover", borderRadius: 8, border: "1px solid var(--border-2)", flexShrink: 0 }} />
                  <div>
                    <div style={{ fontWeight: 500, fontSize: ".875rem" }}>{photo.label || "Unlabeled photo"}</div>
                    <div style={{ fontSize: ".75rem", color: "var(--text-3)", marginTop: 2 }}>{photo.uploadedAt ? fmt(photo.uploadedAt) : ""}</div>
                  </div>
                </div>
              )}
              <textarea className="notes-ta"
                value={notesModal.notes}
                onChange={e => setNotesModal(prev => ({ ...prev, notes: e.target.value }))}
                placeholder="Document observations, measurements, damage, conditions, follow-up actions…"
                autoFocus />
              <div className="modal-actions">
                <button className="btn btn-ghost" onClick={() => setNotesModal(null)}>Cancel</button>
                <button className="btn btn-primary" onClick={() => { updateField(notesModal.photoId, "notes", notesModal.notes); setNotesModal(null); }}>Save Notes</button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );

  // ════════════ PROJECTS LIST ════════════
  return (
    <div className="app">
      <nav className="nav">
        <div className="nav-logo">
          <div className="nav-logo-mark"><Ico d={IC.shield} s={15} /></div>
          <span className="nav-logo-name">JobVault</span>
        </div>
        <div className="nav-right">
          <span className="nav-user">{user.name}</span>
          <button className="btn btn-ghost btn-icon" onClick={() => setUser(null)} title="Log out">
            <Ico d={IC.logout} s={15} />
          </button>
        </div>
      </nav>

      <div className="page">
        <div className="page-hdr">
          <div>
            <div className="page-title">Projects</div>
            <div style={{ fontSize: ".78rem", color: "var(--text-3)", marginTop: 3 }}>
              {projects.length} project{projects.length !== 1 ? "s" : ""} · {totalPhotos} photo{totalPhotos !== 1 ? "s" : ""} documented
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => setShowNewProject(true)}>
            <Ico d={IC.plus} s={15} /> New Project
          </button>
        </div>

        {projects.length > 0 && (
          <div className="proof-banner" style={{ marginBottom: 24 }}>
            <div className="proof-banner-icon"><Ico d={IC.shield} s={18} /></div>
            <div className="proof-banner-text">
              <strong>Never lose evidence of completed work.</strong> Your documented records are ready to settle disputes, verify scope, and protect your business.
            </div>
          </div>
        )}

        <div className="section-hdr"><Ico d={IC.folder} s={12} />Active Projects</div>

        <div className="proj-grid">
          {projects.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><Ico d={IC.folder} s={40} /></div>
              <div className="empty-title">No projects yet</div>
              <div className="empty-sub">Create your first project to start documenting jobsite records.</div>
            </div>
          ) : projects.map(p => (
            <div className="proj-card" key={p.id} onClick={() => openProject(p.id)}>
              <div className="proj-card-top">
                <div className="proj-icon-wrap"><Ico d={IC.folder} s={17} /></div>
                <button className="proj-del-btn" onClick={e => { e.stopPropagation(); setConfirmDelete(p.id); }} title="Delete project">
                  <Ico d={IC.trash} s={14} />
                </button>
              </div>
              <div className="proj-name">{p.name}</div>
              <div className="proj-meta">
                {p.updatedAt ? `Updated ${fmt(p.updatedAt)}` : `Created ${fmt(p.createdAt)}`}
              </div>
              <div className="proj-footer">
                <div className="proj-stat"><Ico d={IC.image} s={13} />{p.photos.length} photo{p.photos.length !== 1 ? "s" : ""}</div>
                {p.photos.length > 0
                  ? <span className="badge green"><Ico d={IC.check} s={11} />Documented</span>
                  : <span className="badge">No photos</span>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {showNewProject && (
        <div className="backdrop" onClick={() => setShowNewProject(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">New Project</div>
            <div className="field">
              <label>Project Name</label>
              <input value={newName} onChange={e => setNewName(e.target.value)}
                placeholder="e.g. 123 Main St — Kitchen Remodel"
                autoFocus onKeyDown={e => e.key === "Enter" && createProject()} />
            </div>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => { setShowNewProject(false); setNewName(""); }}>Cancel</button>
              <button className="btn btn-primary" onClick={createProject} disabled={!newName.trim()}>Create Project</button>
            </div>
          </div>
        </div>
      )}

      {confirmDelete && (
        <div className="backdrop" onClick={() => setConfirmDelete(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">Delete Project?</div>
            <p style={{ fontSize: ".875rem", color: "var(--text-2)", lineHeight: 1.6 }}>
              <strong style={{ color: "var(--text)" }}>{projects.find(p => p.id === confirmDelete)?.name}</strong> and all its documented photos will be permanently deleted. This cannot be undone.
            </p>
            <div className="modal-actions">
              <button className="btn btn-ghost" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => deleteProject(confirmDelete)}>Delete Project</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
