import React, { useEffect, useState } from "react";
import {
  Activity, AlertTriangle, ArrowRight, BookOpen, Brain, CheckCircle2,
  ClipboardList, FileText, GraduationCap, HeartPulse, LayoutDashboard,
  LogOut, Menu, Moon, Pill, PlayCircle, Plus, Printer, RotateCw,
  Settings, ShieldCheck, Sparkles, Stethoscope, Sun, Trash2, Upload, UserCheck,
} from "lucide-react";
import { api, getToken, setToken } from "./api";

type View =
  | "landing" | "login" | "register"
  | "dashboard" | "upload" | "reports" | "detail" | "vitals" | "diet" | "settings"
  | "anatomy3d" | "notes" | "lectures" | "cases";

const ORGANS = [
  { id: "heart", name: "Human Heart (Cardiovascular)", color: "#ef4444", location: "Middle mediastinum, thoracic cavity (T5-T8)", bloodSupply: "Right & Left Coronary Arteries (ascending aorta)", structures: "4 Chambers (RA, RV, LA, LV), Mitral & Tricuspid Valves, SA/AV Nodes", pearl: "Anterior wall MI typically involves LAD occlusion with ST elevation in V1-V4.", labs: "Troponin I/T, CK-MB, Lipid Profile (LDL/HDL), BNP" },
  { id: "brain", name: "Cerebrum & Brainstem (Neuroanatomy)", color: "#8b5cf6", location: "Cranial cavity protected by meninges & CSF", bloodSupply: "Circle of Willis (Internal Carotid + Vertebrobasilar systems)", structures: "Frontal, Parietal, Temporal, Occipital Lobes, Thalamus, Pons, Medulla", pearl: "MCA stroke causes contralateral hemiparesis & aphasia in dominant hemisphere.", labs: "Serum Electrolytes (Na+/K+), Glucose, Vitamin B12, CSF Analysis" },
  { id: "liver", name: "Liver & Biliary Tree (Hepatobiliary)", color: "#f59e0b", location: "Right upper quadrant (RUQ) beneath diaphragm", bloodSupply: "Dual supply: Hepatic Portal Vein (75%) + Hepatic Artery Proper (25%)", structures: "Right/Left/Caudate/Quadrate Lobes, Portal Triad, Gallbladder", pearl: "AST:ALT ratio > 2:1 suggests alcoholic liver injury; ALT > AST suggests viral/NAFLD.", labs: "SGOT (AST), SGPT (ALT), ALP, Bilirubin, Albumin, PT/INR" },
  { id: "kidney", name: "Kidney & Nephron (Renal System)", color: "#10b981", location: "Retroperitoneal space (T12-L3); right slightly lower than left", bloodSupply: "Renal Artery -> Afferent Arteriole -> Glomerulus -> Efferent Arteriole", structures: "Renal Cortex, Medullary Pyramids, Loop of Henle, Collecting Duct", pearl: "eGFR < 60 mL/min/1.73m2 for >= 3 months defines Chronic Kidney Disease (CKD).", labs: "Serum Creatinine, BUN, eGFR, Urinalysis, Na+/K+" },
];

const LECTURES = [
  { id: "v1", subject: "Cardiology", title: "Cardiac Cycle, Heart Sounds & ECG Basics", duration: "18 min", url: "https://www.youtube.com/embed/7XaftdE_h60", summary: "Systole vs diastole pressure loops, S1/S2 heart sounds, and P-QRS-T intervals." },
  { id: "v2", subject: "Hematology", title: "Complete Blood Count (CBC) & Anemia Workup", duration: "22 min", url: "https://www.youtube.com/embed/vV_m1g4A6jE", summary: "Microcytic (Iron deficiency, Thalassemia) vs Normocytic vs Macrocytic (B12/Folate) anemia." },
  { id: "v3", subject: "Endocrinology", title: "Thyroid Axis (TSH, Free T3/T4) & HbA1c", duration: "16 min", url: "https://www.youtube.com/embed/42-5p6G0vB8", summary: "HPT negative feedback loop and primary vs secondary hypothyroidism patterns." },
];

const CASES = [
  { id: "c1", title: "Case 01: Fatigue & Pallor in a 24F", labs: "Hb: 9.8 g/dL (Low) | MCV: 68 fL (Low) | Ferritin: 8 ng/mL (Low) | WBC: 6,800/uL", question: "Identify the hematological pattern and primary nutritional deficiency.", answer: "Microcytic hypochromic anemia secondary to Iron Deficiency. Low ferritin confirms depleted iron stores." },
  { id: "c2", title: "Case 02: Polyuria & Weight Loss in a 46M", labs: "Fasting Glucose: 164 mg/dL (High) | HbA1c: 8.2% (High) | Triglycerides: 215 mg/dL (High)", question: "Which diagnostic threshold is crossed and what follow-up applies?", answer: "HbA1c >= 6.5% and Fasting Glucose >= 126 mg/dL meet diabetes mellitus criteria; evaluate renal function (eGFR/microalbumin) and lipids." },
];

export function App() {
  const [view, setView] = useState<View>("landing");
  const [portalMode, setPortalMode] = useState<"clinical" | "studio">("clinical");
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [summary, setSummary] = useState<any>(null);
  const [reports, setReports] = useState<any[]>([]);
  const [activeReport, setActiveReport] = useState<any>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [busyMsg, setBusyMsg] = useState("");
  const [appError, setAppError] = useState("");

  const [vitals, setVitals] = useState<any[]>([]);
  const [bp, setBp] = useState("120/80 mmHg");
  const [sugar, setSugar] = useState("96 mg/dL");
  const [weight, setWeight] = useState("74 kg");
  const [heartRate, setHeartRate] = useState("72 bpm");

  const [medicines, setMedicines] = useState<any[]>([]);
  const [medName, setMedName] = useState("");
  const [medDose, setMedDose] = useState("");
  const [medSched, setMedSched] = useState("");

  const [selectedOrgan, setSelectedOrgan] = useState(ORGANS[0]);
  const [rotAngle, setRotAngle] = useState(0);
  const [notes, setNotes] = useState<any[]>([]);
  const [noteSubject, setNoteSubject] = useState("Anatomy");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [flashcardMode, setFlashcardMode] = useState(false);
  const [activeLecture, setActiveLecture] = useState(LECTURES[0]);
  const [revealedCases, setRevealedCases] = useState<Record<string, boolean>>({});

  useEffect(() => { document.documentElement.setAttribute("data-theme", theme); }, [theme]);

  useEffect(() => {
    const token = getToken();
    if (!token) { setLoading(false); return; }
    api.me()
      .then((u) => { setUser(u); setFullName(u.full_name || ""); setView("dashboard"); })
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  const refreshWorkspace = async () => {
    try {
      const [sum, list, vit, meds, nts] = await Promise.all([
        api.dashboard(), api.listReports(),
        api.listVitals().catch(() => []),
        api.listMedicines().catch(() => []),
        api.listNotes().catch(() => []),
      ]);
      setSummary(sum); setReports(list); setVitals(vit); setMedicines(meds); setNotes(nts);
    } catch (e: any) { setAppError(e.message); }
  };

  useEffect(() => { if (user) refreshWorkspace(); }, [user]);

  const switchPortal = (mode: "clinical" | "studio") => {
    setPortalMode(mode);
    setView(mode === "clinical" ? "dashboard" : "anatomy3d");
    setSidebarOpen(false);
  };

  const handleAuth = async (e: React.FormEvent, mode: "login" | "register") => {
    e.preventDefault();
    setAuthError(""); setSubmitting(true);
    try {
      const res = mode === "register" ? await api.register(fullName, email, password) : await api.login(email, password);
      setToken(res.access_token); setUser(res.user); setFullName(res.user?.full_name || fullName); setView("dashboard");
    } catch (err: any) { setAuthError(err.message); }
    finally { setSubmitting(false); }
  };

  const handleLogout = () => { setToken(null); setUser(null); setView("landing"); };

  const handleUploadAndAnalyze = async () => {
    if (!selectedFile) return;
    setAppError(""); setBusyMsg("Extracting & analyzing clinical biomarkers...");
    try {
      const uploaded = await api.uploadReport(selectedFile);
      await api.analyzeReport(uploaded.id);
      const full = await api.getReport(uploaded.id);
      setSelectedFile(null); setActiveReport(full); await refreshWorkspace(); setView("detail");
    } catch (err: any) { setAppError(err.message); }
    finally { setBusyMsg(""); }
  };

  const handleLoadSample = async () => {
    setAppError(""); setBusyMsg("Running comprehensive blood panel diagnostics...");
    try {
      const sample = await api.createSampleReport();
      const full = await api.getReport(sample.id);
      setActiveReport(full); await refreshWorkspace(); setView("detail");
    } catch (err: any) { setAppError(err.message); }
    finally { setBusyMsg(""); }
  };

  const openReport = async (id: number) => {
    setAppError(""); setBusyMsg("Loading diagnostic report...");
    try { setActiveReport(await api.getReport(id)); setView("detail"); }
    catch (err: any) { setAppError(err.message); }
    finally { setBusyMsg(""); }
  };

  const handleReanalyze = async (id: number) => {
    setBusyMsg("Refreshing analysis...");
    try { await api.analyzeReport(id); setActiveReport(await api.getReport(id)); await refreshWorkspace(); }
    catch (err: any) { setAppError(err.message); }
    finally { setBusyMsg(""); }
  };

  const handleDelete = async (id: number) => {
    try { await api.deleteReport(id); await refreshWorkspace(); if (activeReport?.id === id) setView("reports"); }
    catch (err: any) { setAppError(err.message); }
  };

  if (loading) return <div className="splash"><HeartPulse size={36} color="#0ea5e9" /><p>Initializing MEDIVO AI Platform...</p></div>;

  if (!user && view === "landing") {
    return (
      <div className="landing">
        <header className="topnav">
          <div className="brand"><div className="brand-mark"><HeartPulse size={19} /></div>MEDIVO <b>AI</b></div>
          <nav className="navlinks">
            <a href="#features">Capabilities</a>
            <button className="btn btn-ghost" onClick={() => setView("login")}>Sign in</button>
            <button className="btn btn-primary" onClick={() => setView("register")}>Launch Platform</button>
          </nav>
        </header>
        <section className="hero">
          <div className="hero-copy">
            <div className="eyebrow">CLINICAL DIAGNOSTICS + 3D MEDICAL STUDIO</div>
            <h1>Precision lab intelligence &amp; <em>3D anatomy workspace</em>.</h1>
            <p>Switch seamlessly between <b>Clinical Care</b> (biomarker range diagnostics, vitals tracking, medication schedules &amp; nutrition) and <b>Medical Studio</b> (interactive 3D organs, clinical flashcards, video lectures &amp; case labs).</p>
            <div className="hero-actions">
              <button className="btn btn-primary btn-large" onClick={() => setView("register")}>Open Dual Workspace <ArrowRight size={16} /></button>
              <button className="btn btn-ghost btn-large" onClick={() => setView("login")}>Sign In</button>
            </div>
            <div className="trustline"><ShieldCheck size={16} /><span>Private Account Isolation · Automated Biomarker Engine · Web, Desktop &amp; Mobile</span></div>
          </div>
          <div className="hero-art">
            <div className="orb orb-a" /><div className="orb orb-b" />
            <div className="floating-chip chip-one"><Sparkles size={14} /> Clinical Care + 3D Medical Studio</div>
            <div className="medical-card">
              <div className="card-top"><div className="mini-icon"><Activity size={16} /></div>MEDIVO AI SUITE<span className="live-tag">PRODUCTION</span></div>
              <div className="heart-graphic"><HeartPulse size={56} color="#0ea5e9" /></div>
              <div className="metric-row"><div><small>Integrated Modules</small><strong>Lab AI · 3D Anatomy · Vitals · Notes</strong></div><span className="metric-badge">ACTIVE</span></div>
            </div>
            <div className="floating-chip chip-two"><GraduationCap size={14} /> 3D Organ Explorer &amp; Flashcards</div>
          </div>
        </section>
        <section id="features" className="section">
          <div className="section-head"><div className="eyebrow">PLATFORM ARCHITECTURE</div><h2>Two specialized pathways in one unified workspace</h2></div>
          <div className="steps">
            <div className="step"><span>01 · CLINICAL CARE</span><h3>Lab Diagnostics, Vitals &amp; Meds</h3><p>Decode blood panels with Low/Normal/High status flags, log daily BP/glucose, and manage active prescriptions.</p></div>
            <div className="step"><span>02 · MEDICAL STUDIO</span><h3>3D Anatomy &amp; Lecture Suite</h3><p>Explore rotatable 3D organs, watch clinical lectures side-by-side with live notes, and practice case labs.</p></div>
            <div className="step"><span>03 · CROSS-PLATFORM</span><h3>Web, Desktop &amp; Mobile Ready</h3><p>Built on React, TypeScript, FastAPI, and SQLite—ready for cloud deployment, macOS/Windows, and Android/iOS.</p></div>
          </div>
        </section>
        <footer><span>MEDIVO AI · Clinical Diagnostic &amp; Medical Intelligence Platform</span><span>Production Suite</span></footer>
      </div>
    );
  }

  if (!user && (view === "login" || view === "register")) {
    const isReg = view === "register";
    return (
      <div className="auth-layout">
        <div className="auth-aside">
          <div className="brand"><div className="brand-mark"><HeartPulse size={19} /></div>MEDIVO <b>AI</b></div>
          <div><h1>One platform. Two pathways.</h1><p>Access Clinical Care Diagnostics or the 3D Anatomy &amp; Medical Studio.</p></div>
          <div className="aside-note"><ShieldCheck size={16} /><span>All reports, vitals, and clinical notes stay isolated to your account.</span></div>
        </div>
        <div className="auth-main">
          <a href="#back" className="back-link" onClick={(e) => { e.preventDefault(); setView("landing"); }}>← Back to overview</a>
          <form className="auth-card" onSubmit={(e) => handleAuth(e, isReg ? "register" : "login")}>
            <div className="eyebrow">{isReg ? "NEW ACCOUNT" : "SIGN IN"}</div>
            <h2>{isReg ? "Create your workspace" : "Sign in to MEDIVO AI"}</h2>
            {authError && <div className="error"><AlertTriangle size={15} /> {authError}</div>}
            {isReg && <label>Full Name<input required minLength={2} value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Musadiq Mushtaq" /></label>}
            <label>Email Address<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@domain.com" /></label>
            <label>Password<input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /></label>
            <button className="btn btn-primary btn-large full" disabled={submitting}>{submitting ? "Authenticating..." : isReg ? "Create Account" : "Sign In"}</button>
            <div className="auth-switch">
              {isReg ? "Already have an account? " : "New to MEDIVO AI? "}
              <a href="#switch" onClick={(e) => { e.preventDefault(); setAuthError(""); setView(isReg ? "login" : "register"); }}>{isReg ? "Sign in" : "Create account"}</a>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const analysis = activeReport?.analysis || null;
  const observations: any[] = analysis?.observations || analysis?.findings || [];
  const explanations: any[] = analysis?.explanations || [];
  const importantObs: string[] = analysis?.important_observations || [];
  const doctorQs: string[] = analysis?.doctor_questions || [];
  const flaggedCount = observations.filter((o) => ["low", "high"].includes((o.status || "").toLowerCase())).length;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "opened" : ""}`}>
        <div className="brand"><div className="brand-mark"><HeartPulse size={19} /></div>MEDIVO <b>AI</b></div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", margin: "12px 0", padding: "4px", background: "rgba(14,165,233,0.08)", borderRadius: "10px", border: "1px solid var(--border)" }}>
          <button className={`btn ${portalMode === "clinical" ? "btn-primary" : "btn-ghost"}`} style={{ padding: "7px 8px", fontSize: "12px", justifyContent: "center" }} onClick={() => switchPortal("clinical")}>
            <UserCheck size={14} /> Clinical
          </button>
          <button className={`btn ${portalMode === "studio" ? "btn-primary" : "btn-ghost"}`} style={{ padding: "7px 8px", fontSize: "12px", justifyContent: "center" }} onClick={() => switchPortal("studio")}>
            <GraduationCap size={14} /> 3D Studio
          </button>
        </div>

        {portalMode === "clinical" ? (
          <>
            <div className="side-label">CLINICAL CARE</div>
            <a href="#dash" className={`side-link ${view === "dashboard" ? "active" : ""}`} onClick={(e) => { e.preventDefault(); setView("dashboard"); setSidebarOpen(false); }}><LayoutDashboard size={16} /> Health Dashboard</a>
            <a href="#upload" className={`side-link ${view === "upload" ? "active" : ""}`} onClick={(e) => { e.preventDefault(); setView("upload"); setSidebarOpen(false); }}><Upload size={16} /> Analyze Lab Report</a>
            <a href="#reports" className={`side-link ${view === "reports" || view === "detail" ? "active" : ""}`} onClick={(e) => { e.preventDefault(); setView("reports"); setSidebarOpen(false); }}><FileText size={16} /> Diagnostic Archive</a>
            <a href="#vitals" className={`side-link ${view === "vitals" ? "active" : ""}`} onClick={(e) => { e.preventDefault(); setView("vitals"); setSidebarOpen(false); }}><Pill size={16} /> Vitals &amp; Medications</a>
            <a href="#diet" className={`side-link ${view === "diet" ? "active" : ""}`} onClick={(e) => { e.preventDefault(); setView("diet"); setSidebarOpen(false); }}><Stethoscope size={16} /> Nutrition &amp; Emergency</a>
          </>
        ) : (
          <>
            <div className="side-label">MEDICAL 3D STUDIO</div>
            <a href="#anat" className={`side-link ${view === "anatomy3d" ? "active" : ""}`} onClick={(e) => { e.preventDefault(); setView("anatomy3d"); setSidebarOpen(false); }}><Brain size={16} /> 3D Organ Explorer</a>
            <a href="#notes" className={`side-link ${view === "notes" ? "active" : ""}`} onClick={(e) => { e.preventDefault(); setView("notes"); setSidebarOpen(false); }}><BookOpen size={16} /> Notes &amp; Flashcards</a>
            <a href="#lect" className={`side-link ${view === "lectures" ? "active" : ""}`} onClick={(e) => { e.preventDefault(); setView("lectures"); setSidebarOpen(false); }}><PlayCircle size={16} /> Clinical Lectures</a>
            <a href="#cases" className={`side-link ${view === "cases" ? "active" : ""}`} onClick={(e) => { e.preventDefault(); setView("cases"); setSidebarOpen(false); }}><ClipboardList size={16} /> Diagnostic Case Lab</a>
          </>
        )}

        <a href="#settings" className={`side-link ${view === "settings" ? "active" : ""}`} onClick={(e) => { e.preventDefault(); setView("settings"); setSidebarOpen(false); }}><Settings size={16} /> Account Settings</a>

        <div className="sidebar-bottom">
          <div className="profile-mini">
            <div className="avatar">{(user?.full_name || "U")[0].toUpperCase()}</div>
            <div><b>{user?.full_name}</b><small>{portalMode === "clinical" ? "Clinical Care" : "3D Medical Studio"}</small></div>
          </div>
          <button className="side-link side-button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}{theme === "dark" ? "Light Theme" : "Dark Theme"}</button>
          <button className="side-link side-button" onClick={handleLogout}><LogOut size={16} /> Sign Out</button>
        </div>
      </aside>

      <div className="main-area">
        <header className="app-top">
          <button className="mobile-menu" onClick={() => setSidebarOpen(!sidebarOpen)}><Menu size={20} /></button>
          <div><span>{portalMode === "clinical" ? "CLINICAL DIAGNOSTIC INTELLIGENCE" : "3D ANATOMY & CLINICAL STUDIO"}</span><b>MEDIVO <i>AI</i></b></div>
          <div className="top-user">
            <button className="btn btn-ghost" style={{ padding: "6px 12px", fontSize: "12px" }} onClick={() => switchPortal(portalMode === "clinical" ? "studio" : "clinical")}>
              Switch to {portalMode === "clinical" ? "3D Medical Studio" : "Clinical Care"}
            </button>
          </div>
        </header>

        <main className="page-content">
          {appError && <div className="error"><AlertTriangle size={15} /> {appError}</div>}
          {busyMsg && <div className="summary-box"><p>{busyMsg}</p></div>}

          {view === "dashboard" && (
            <>
              <div className="page-title">
                <div><div className="eyebrow">CLINICAL OVERVIEW</div><h1>Welcome, {user?.full_name}</h1><p>Comprehensive diagnostic reports, daily vitals, and medication schedules.</p></div>
                <div className="title-actions">
                  <button className="btn btn-ghost" onClick={handleLoadSample}><Sparkles size={16} /> Load Sample Blood Panel</button>
                  <button className="btn btn-primary" onClick={() => setView("upload")}><Plus size={16} /> Upload Lab Report</button>
                </div>
              </div>
              <div className="stat-grid">
                <div className="stat-card"><div className="stat-icon"><FileText size={18} /></div><span>Diagnostic Reports</span><strong>{summary?.total_reports ?? reports.length}</strong></div>
                <div className="stat-card"><div className="stat-icon"><HeartPulse size={18} /></div><span>Latest Vitals</span><strong>{vitals[0]?.bp || "120/80"} · {vitals[0]?.heart_rate || "72 bpm"}</strong></div>
                <div className="stat-card"><div className="stat-icon"><Pill size={18} /></div><span>Active Medications</span><strong>{medicines.length} Scheduled</strong></div>
              </div>
              <div className="content-grid">
                <div className="panel">
                  <div className="panel-head"><h2>Recent Diagnostic Reports</h2><a href="#all" className="text-link" onClick={(e) => { e.preventDefault(); setView("reports"); }}>View archive →</a></div>
                  {reports.length === 0 ? (
                    <div className="empty compact">
                      <div className="empty-icon"><Upload size={22} /></div>
                      <h3>No reports uploaded yet</h3>
                      <p>Upload a lab PDF/scan or run a comprehensive sample blood panel right away.</p>
                      <button className="btn btn-primary" onClick={handleLoadSample}><Sparkles size={15} /> Run Sample Blood Panel</button>
                    </div>
                  ) : reports.slice(0, 5).map((r) => (
                    <div key={r.id} className="report-row" style={{ cursor: "pointer" }} onClick={() => openReport(r.id)}>
                      <div className="file-icon"><FileText size={17} /></div>
                      <div className="report-info"><b>{r.filename}</b><small>{new Date(r.created_at).toLocaleString()}</small></div>
                      <span className="status-pill">{r.status}</span>
                    </div>
                  ))}
                </div>
                <div className="panel insight-panel">
                  <div className="eyebrow">INTEGRATED WORKSPACE</div>
                  <h2>Vitals, Prescriptions &amp; 3D Studio</h2>
                  <p>Log daily blood pressure and glucose readings, schedule active medications, or switch to 3D Medical Studio for organ anatomy and flashcards.</p>
                  <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginTop: "14px" }}>
                    <button className="btn btn-primary" onClick={() => setView("vitals")}>Vitals &amp; Meds</button>
                    <button className="btn btn-ghost" onClick={() => switchPortal("studio")}>Open 3D Studio</button>
                  </div>
                </div>
              </div>
            </>
          )}

          {view === "upload" && (
            <>
              <div className="page-title">
                <div><div className="eyebrow">DIAGNOSTIC INGESTION</div><h1>Analyze Medical Report</h1><p>Supported formats: PDF, JPG, JPEG, PNG (up to 15 MB)</p></div>
                <button className="btn btn-ghost" onClick={handleLoadSample}><Sparkles size={15} /> Load Sample Blood Panel</button>
              </div>
              <div className="upload-layout">
                <div>
                  <div className={`dropzone ${dragging ? "dragging" : ""}`} onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={(e) => { e.preventDefault(); setDragging(false); const f = e.dataTransfer.files?.[0]; if (f) setSelectedFile(f); }}>
                    <div className="upload-symbol"><Upload size={26} /></div>
                    <h2>Drop laboratory report here</h2>
                    <p>or select a PDF or high-resolution scan from your device</p>
                    <label className="btn btn-primary file-picker">Select File<input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setSelectedFile(e.target.files?.[0] || null)} /></label>
                  </div>
                  {selectedFile && (
                    <div className="selected-file">
                      <div className="file-icon"><FileText size={18} /></div>
                      <div><b>{selectedFile.name}</b><small>{(selectedFile.size / 1024).toFixed(1)} KB</small></div>
                      <button className="btn btn-primary" disabled={!!busyMsg} onClick={handleUploadAndAnalyze}><Sparkles size={15} /> Run Clinical Analysis</button>
                    </div>
                  )}
                </div>
                <div className="panel upload-side">
                  <h3>Diagnostic Pipeline</h3>
                  <ul className="check-list">
                    <li><CheckCircle2 size={16} /> Verifies document signature &amp; integrity</li>
                    <li><CheckCircle2 size={16} /> Extracts text via PyMuPDF &amp; OCR engine</li>
                    <li><CheckCircle2 size={16} /> Benchmarks values against reference ranges</li>
                    <li><CheckCircle2 size={16} /> Generates biomarker breakdown &amp; doctor checklist</li>
                  </ul>
                </div>
              </div>
            </>
          )}

          {view === "reports" && (
            <>
              <div className="page-title">
                <div><div className="eyebrow">ARCHIVE</div><h1>Diagnostic Reports</h1><p>{reports.length} stored document(s)</p></div>
                <div className="title-actions">
                  <button className="btn btn-ghost" onClick={handleLoadSample}><Sparkles size={15} /> Sample Panel</button>
                  <button className="btn btn-primary" onClick={() => setView("upload")}><Plus size={16} /> Upload Report</button>
                </div>
              </div>
              <div className="panel">
                {reports.length === 0 ? <div className="empty"><h3>No reports in archive</h3><button className="btn btn-primary" onClick={handleLoadSample}>Load Sample Blood Panel</button></div> : reports.map((r) => (
                  <div key={r.id} className="report-row">
                    <div className="file-icon"><FileText size={17} /></div>
                    <div className="report-info" style={{ cursor: "pointer" }} onClick={() => openReport(r.id)}><b>{r.filename}</b><small>{r.report_type} · {new Date(r.created_at).toLocaleString()}</small></div>
                    <span className="status-pill">{r.status}</span>
                    <button className="btn btn-ghost" onClick={() => openReport(r.id)}>View</button>
                    <button className="icon-btn" onClick={() => handleDelete(r.id)}><Trash2 size={16} /></button>
                  </div>
                ))}
              </div>
            </>
          )}

          {view === "detail" && activeReport && (
            <>
              <div className="page-title">
                <div><div className="eyebrow">CLINICAL BREAKDOWN</div><h1>{activeReport.filename}</h1><p>{observations.length} Biomarkers Evaluated · {flaggedCount} Out-of-Range Flagged</p></div>
                <div className="title-actions">
                  <button className="btn btn-ghost" onClick={() => window.print()}><Printer size={15} /> Print / Save PDF</button>
                  <button className="btn btn-ghost" onClick={() => handleReanalyze(activeReport.id)}><Sparkles size={15} /> Refresh Analysis</button>
                  <button className="btn btn-ghost" onClick={() => setView("reports")}>← Archive</button>
                </div>
              </div>
              <div className="content-grid detail-grid">
                <div className="panel">
                  <h2>Executive Clinical Summary</h2>
                  <div className="summary-box"><p>{analysis?.summary || "Clinical evaluation completed."}</p></div>
                  {observations.length > 0 && (
                    <div className="table-wrap" style={{ marginTop: "14px" }}>
                      <table>
                        <thead><tr><th>Biomarker</th><th>Result</th><th>Reference Interval</th><th>Status</th></tr></thead>
                        <tbody>
                          {observations.map((item: any, idx: number) => {
                            const st = (item.status || "uncertain").toLowerCase();
                            const badgeColor = st === "normal" ? "#10b981" : st === "high" || st === "low" ? "#ef4444" : "#38bdf8";
                            return (
                              <tr key={idx}>
                                <td><b>{item.test_name || item.name}</b></td>
                                <td>{item.value} {item.unit || ""}</td>
                                <td>{item.printed_reference_range || item.reference_range || "-"}</td>
                                <td><span className="status-pill" style={{ borderColor: badgeColor, color: badgeColor, fontWeight: 700 }}>{st.toUpperCase()}</span></td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {importantObs.length > 0 && (
                    <>
                      <div className="subhead">Priority Clinical Flags</div>
                      <ul className="check-list">{importantObs.map((o, i) => <li key={i}><AlertTriangle size={15} color="#f59e0b" /> {o}</li>)}</ul>
                    </>
                  )}
                  {doctorQs.length > 0 && (
                    <>
                      <div className="subhead">Physician Consultation Checklist</div>
                      <ul className="check-list">{doctorQs.map((q, i) => <li key={i}><Stethoscope size={15} color="#38bdf8" /> {q}</li>)}</ul>
                    </>
                  )}
                </div>
                <div className="panel">
                  <h2>Parameter-by-Parameter Analysis</h2>
                  {explanations.map((ex: any, i: number) => (
                    <div key={i} className="explain-row">
                      <b>{ex.test_name || ex.title || `Parameter ${i + 1}`}</b>
                      <p>{ex.explanation || ex.detail}</p>
                    </div>
                  ))}
                  <div className="subhead">Extracted Document Source</div>
                  <pre className="source-text">{activeReport.extracted_text}</pre>
                </div>
              </div>
            </>
          )}

          {view === "vitals" && (
            <>
              <div className="page-title"><div><div className="eyebrow">LONGITUDINAL HEALTH</div><h1>Vitals Tracker &amp; Medication Schedule</h1><p>Record daily blood pressure, blood glucose, weight, and active prescriptions.</p></div></div>
              <div className="content-grid">
                <div className="panel">
                  <h2>Record Daily Vitals</h2>
                  <form onSubmit={async (e) => { e.preventDefault(); await api.addVital({ bp, sugar, weight, heart_rate: heartRate }); refreshWorkspace(); }} style={{ display: "grid", gap: "10px", marginTop: "10px" }}>
                    <label>Blood Pressure (mmHg)<input value={bp} onChange={(e) => setBp(e.target.value)} /></label>
                    <label>Blood Glucose (Fasting / PP)<input value={sugar} onChange={(e) => setSugar(e.target.value)} /></label>
                    <label>Body Weight<input value={weight} onChange={(e) => setWeight(e.target.value)} /></label>
                    <label>Resting Heart Rate<input value={heartRate} onChange={(e) => setHeartRate(e.target.value)} /></label>
                    <button className="btn btn-primary">Save Vitals Entry</button>
                  </form>
                  <div className="subhead">Recorded Vitals ({vitals.length})</div>
                  {vitals.length === 0 ? <p className="muted">No vitals recorded yet.</p> : vitals.map((v) => (
                    <div key={v.id} className="report-row">
                      <div className="file-icon"><HeartPulse size={16} /></div>
                      <div className="report-info"><b>BP: {v.bp} · Glucose: {v.sugar}</b><small>Weight: {v.weight} · HR: {v.heart_rate} · {new Date(v.created_at).toLocaleDateString()}</small></div>
                    </div>
                  ))}
                </div>
                <div className="panel">
                  <h2>Medication &amp; Supplement Reminders</h2>
                  <form onSubmit={async (e) => { e.preventDefault(); if (!medName.trim()) return; await api.addMedicine({ name: medName, dosage: medDose || "1 Tablet", schedule: medSched || "After Breakfast" }); setMedName(""); setMedDose(""); setMedSched(""); refreshWorkspace(); }} style={{ display: "grid", gap: "10px", marginTop: "10px" }}>
                    <label>Medication Name<input required placeholder="e.g., Vitamin D3 / Iron + Folic Acid" value={medName} onChange={(e) => setMedName(e.target.value)} /></label>
                    <label>Dosage<input placeholder="e.g., 60,000 IU / 1 Tab" value={medDose} onChange={(e) => setMedDose(e.target.value)} /></label>
                    <label>Schedule / Meal Timing<input placeholder="e.g., Morning after breakfast" value={medSched} onChange={(e) => setMedSched(e.target.value)} /></label>
                    <button className="btn btn-primary">Add Medication</button>
                  </form>
                  <div className="subhead">Active Schedule ({medicines.length})</div>
                  {medicines.length === 0 ? <p className="muted">No active medications added yet.</p> : medicines.map((m) => (
                    <div key={m.id} className="report-row">
                      <div className="file-icon"><Pill size={16} /></div>
                      <div className="report-info"><b>{m.name} ({m.dosage})</b><small>{m.schedule}</small></div>
                      <button className="icon-btn" onClick={async () => { await api.deleteMedicine(m.id); refreshWorkspace(); }}><Trash2 size={15} /></button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {view === "diet" && (
            <>
              <div className="page-title"><div><div className="eyebrow">CARE PROTOCOLS</div><h1>Targeted Nutrition &amp; Emergency Info</h1><p>Evidence-aligned dietary protocols mapped to common clinical biomarker findings.</p></div></div>
              <div className="steps">
                <div className="step"><span>IRON &amp; HEMOGLOBIN</span><h3>Iron + Vitamin C Synergy</h3><p>Combine spinach, lentils, roasted chickpeas, and dates with citrus or amla to enhance non-heme iron absorption.</p></div>
                <div className="step"><span>GLYCEMIC BALANCE</span><h3>Low-Glycemic Meal Structure</h3><p>Prioritize whole millets (jowar, bajra), legumes, lean protein, and post-meal walking to stabilize fasting glucose and HbA1c.</p></div>
                <div className="step"><span>CARDIOVASCULAR LIPIDS</span><h3>Omega-3 &amp; Soluble Fiber</h3><p>Incorporate oats, flaxseeds, walnuts, and unsaturated oils while minimizing trans fats and refined sugars.</p></div>
              </div>
              <div className="panel" style={{ marginTop: "18px" }}>
                <h2>Emergency Medical Reference</h2>
                <p><b>National Emergency Helpline (India):</b> 112 &nbsp;|&nbsp; <b>Medical Ambulance:</b> 108 &nbsp;|&nbsp; <b>Account Holder:</b> {user?.full_name} ({user?.email})</p>
              </div>
            </>
          )}

          {view === "anatomy3d" && (
            <>
              <div className="page-title">
                <div><div className="eyebrow">INTERACTIVE 3D ORGAN STUDIO</div><h1>3D Human Anatomy &amp; Lab Correlation</h1><p>Select an organ system, rotate the 3D spatial model, and correlate landmarks with diagnostic panels.</p></div>
                <button className="btn btn-primary" onClick={() => setRotAngle((a) => (a + 45) % 360)}><RotateCw size={15} /> Rotate 3D Axis ({rotAngle}°)</button>
              </div>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "16px" }}>
                {ORGANS.map((org) => (
                  <button key={org.id} className={`btn ${selectedOrgan.id === org.id ? "btn-primary" : "btn-ghost"}`} onClick={() => setSelectedOrgan(org)}>
                    {org.name.split(" (")[0]}
                  </button>
                ))}
              </div>
              <div className="content-grid">
                <div className="panel" style={{ textAlign: "center", padding: "28px" }}>
                  <div className="eyebrow">3D SPATIAL RENDER · {rotAngle}° AXIS</div>
                  <div style={{ margin: "24px auto", width: "220px", height: "220px", borderRadius: "50%", border: `2px dashed ${selectedOrgan.color}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `perspective(600px) rotateY(${rotAngle}deg) rotateX(12deg)`, transition: "transform 0.5s ease", boxShadow: `0 0 40px ${selectedOrgan.color}44` }}>
                    <div style={{ textAlign: "center" }}>
                      <HeartPulse size={72} color={selectedOrgan.color} />
                      <div style={{ marginTop: "8px", fontWeight: 700 }}>{selectedOrgan.name.split(" (")[0]}</div>
                    </div>
                  </div>
                  <input type="range" min={0} max={360} value={rotAngle} onChange={(e) => setRotAngle(Number(e.target.value))} style={{ width: "80%" }} />
                  <p style={{ fontSize: "12px", opacity: 0.75, marginTop: "6px" }}>Drag slider to rotate 3D organ perspective</p>
                </div>
                <div className="panel">
                  <h2>{selectedOrgan.name}</h2>
                  <div className="explain-row"><b>Anatomical Location</b><p>{selectedOrgan.location}</p></div>
                  <div className="explain-row"><b>Arterial / Venous Supply</b><p>{selectedOrgan.bloodSupply}</p></div>
                  <div className="explain-row"><b>Key Structural Landmarks</b><p>{selectedOrgan.structures}</p></div>
                  <div className="explain-row"><b>Clinical Pathology Pearl</b><p>{selectedOrgan.pearl}</p></div>
                  <div className="explain-row"><b>Associated Diagnostic Lab Panel</b><p>{selectedOrgan.labs}</p></div>
                </div>
              </div>
            </>
          )}

          {view === "notes" && (
            <>
              <div className="page-title">
                <div><div className="eyebrow">CLINICAL KNOWLEDGE BASE</div><h1>Smart Notes &amp; Active-Recall Flashcards</h1><p>Create subject-indexed clinical notes and practice active-recall cards.</p></div>
                <button className="btn btn-primary" onClick={() => setFlashcardMode(!flashcardMode)}>
                  <Sparkles size={15} /> {flashcardMode ? "View Full Notes" : "Practice Flashcards"}
                </button>
              </div>
              <div className="content-grid">
                <div className="panel">
                  <h2>Create Clinical Note</h2>
                  <form onSubmit={async (e) => { e.preventDefault(); if (!noteTitle.trim() || !noteContent.trim()) return; await api.addNote({ subject: noteSubject, title: noteTitle, content: noteContent }); setNoteTitle(""); setNoteContent(""); refreshWorkspace(); }} style={{ display: "grid", gap: "10px", marginTop: "10px" }}>
                    <label>Specialty / Domain
                      <select value={noteSubject} onChange={(e) => setNoteSubject(e.target.value)} style={{ width: "100%", padding: "10px", borderRadius: "8px", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)" }}>
                        <option>Anatomy</option><option>Physiology</option><option>Pathology</option><option>Pharmacology</option><option>Biochemistry</option>
                      </select>
                    </label>
                    <label>Topic / Prompt<input required placeholder="e.g., Branches of External Carotid Artery" value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} /></label>
                    <label>Clinical Notes / Key Points<textarea required rows={4} placeholder="Enter clinical correlations, mnemonics, or diagnostic criteria..." value={noteContent} onChange={(e) => setNoteContent(e.target.value)} style={{ width: "100%", padding: "10px", borderRadius: "8px", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)" }} /></label>
                    <button className="btn btn-primary">Save Note &amp; Flashcard</button>
                  </form>
                </div>
                <div className="panel">
                  <h2>{flashcardMode ? `Active Recall Cards (${notes.length})` : `Saved Clinical Notes (${notes.length})`}</h2>
                  {notes.length === 0 ? <p className="muted">Add your first clinical note on the left to build your deck.</p> : notes.map((n) => (
                    <div key={n.id} className="explain-row" style={{ border: "1px solid var(--border)", padding: "12px", borderRadius: "10px", marginBottom: "10px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span className="status-pill">{n.subject}</span>
                        <button className="icon-btn" onClick={async () => { await api.deleteNote(n.id); refreshWorkspace(); }}><Trash2 size={14} /></button>
                      </div>
                      <b style={{ display: "block", marginTop: "6px" }}>{n.title}</b>
                      <p style={{ marginTop: "4px" }}>{n.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {view === "lectures" && (
            <>
              <div className="page-title"><div><div className="eyebrow">SPLIT-SCREEN STUDIO</div><h1>Clinical Lectures + Live Scratchpad</h1><p>Review clinical briefings while saving structured notes directly to your workspace.</p></div></div>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "14px" }}>
                {LECTURES.map((lec) => (
                  <button key={lec.id} className={`btn ${activeLecture.id === lec.id ? "btn-primary" : "btn-ghost"}`} onClick={() => setActiveLecture(lec)}>
                    {lec.subject}: {lec.title} ({lec.duration})
                  </button>
                ))}
              </div>
              <div className="content-grid">
                <div className="panel">
                  <div style={{ position: "relative", paddingBottom: "56.25%", height: 0, overflow: "hidden", borderRadius: "10px" }}>
                    <iframe src={activeLecture.url} title={activeLecture.title} style={{ position: "absolute", top: 0, left: 0, width: "100%", height: "100%", border: 0 }} allowFullScreen />
                  </div>
                  <h3 style={{ marginTop: "12px" }}>{activeLecture.title}</h3>
                  <p>{activeLecture.summary}</p>
                </div>
                <div className="panel">
                  <h2>Live Clinical Scratchpad</h2>
                  <form onSubmit={async (e) => { e.preventDefault(); if (!noteContent.trim()) return; await api.addNote({ subject: activeLecture.subject, title: activeLecture.title, content: noteContent }); setNoteContent(""); refreshWorkspace(); }} style={{ display: "grid", gap: "10px" }}>
                    <textarea rows={8} placeholder="Capture key takeaways while watching..." value={noteContent} onChange={(e) => setNoteContent(e.target.value)} style={{ width: "100%", padding: "10px", borderRadius: "8px", background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)" }} />
                    <button className="btn btn-primary">Save to Clinical Notes</button>
                  </form>
                </div>
              </div>
            </>
          )}

          {view === "cases" && (
            <>
              <div className="page-title"><div><div className="eyebrow">DIAGNOSTIC REASONING</div><h1>Clinical Lab Case Simulator</h1><p>Evaluate abnormal biomarker panels before revealing the clinical assessment.</p></div></div>
              <div className="steps">
                {CASES.map((c) => (
                  <div key={c.id} className="step">
                    <span>CLINICAL VIGNETTE</span>
                    <h3>{c.title}</h3>
                    <p><b>Lab Panel:</b> {c.labs}</p>
                    <p style={{ marginTop: "8px" }}><b>Assessment:</b> {c.question}</p>
                    <button className="btn btn-primary" style={{ marginTop: "10px" }} onClick={() => setRevealedCases({ ...revealedCases, [c.id]: !revealedCases[c.id] })}>
                      {revealedCases[c.id] ? "Hide Assessment" : "Reveal Clinical Assessment"}
                    </button>
                    {revealedCases[c.id] && <div className="summary-box" style={{ marginTop: "10px" }}><p>{c.answer}</p></div>}
                  </div>
                ))}
              </div>
            </>
          )}

          {view === "settings" && (
            <div className="panel settings-panel">
              <div className="eyebrow">ACCOUNT</div>
              <h2>Profile Settings</h2>
              <form onSubmit={async (e) => { e.preventDefault(); const updated = await api.updateMe(fullName); setUser(updated); }}>
                <label>Full Name<input value={fullName} onChange={(e) => setFullName(e.target.value)} required minLength={2} /></label>
                <label>Email Address<input value={user?.email || ""} disabled /></label>
                <button className="btn btn-primary">Save Changes</button>
              </form>
            </div>
          )}
        </main>
        <footer className="app-footer">MEDIVO AI · Clinical Diagnostic &amp; 3D Medical Intelligence Platform</footer>
      </div>
    </div>
  );
}

export default App;
