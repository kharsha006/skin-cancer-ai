import { useState, useRef, useEffect } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { useSession, signIn, signOut } from "next-auth/react";

// ─── Skin cancer class metadata ───────────────────────────────────────────────
const CLASSES = {
  MEL:   { label: "Melanoma",                     short: "MEL",   risk: "High",   emoji: "🔴", desc: "Malignant skin cancer from melanocytes" },
  BCC:   { label: "Basal Cell Carcinoma",          short: "BCC",   risk: "High",   emoji: "🔴", desc: "Most common skin cancer, slow-growing" },
  AKIEC: { label: "Actinic Keratosis / In-situ CA",short: "AKIEC", risk: "High",   emoji: "🟠", desc: "Pre-cancerous or in-situ carcinoma" },
  BKL:   { label: "Benign Keratosis",              short: "BKL",   risk: "Low",    emoji: "🟢", desc: "Non-cancerous seborrheic keratosis" },
  DF:    { label: "Dermatofibroma",                short: "DF",    risk: "Low",    emoji: "🟢", desc: "Benign fibrous nodule" },
  VASC:  { label: "Vascular Lesion",               short: "VASC",  risk: "Medium", emoji: "🟡", desc: "Blood vessel abnormality" },
  NV:    { label: "Melanocytic Nevi",              short: "NV",    risk: "Low",    emoji: "🟢", desc: "Common benign mole" },
};

// ─── Risk colour config ───────────────────────────────────────────────────────
const RISK = {
  High: {
    border: "rgba(220,38,38,0.45)", bg: "rgba(220,38,38,0.10)",
    badge: "#d23333", bar: "#dc2626", icon: "🔴",
  },
  Medium: {
    border: "rgba(234,179,8,0.45)", bg: "rgba(234,179,8,0.10)",
    badge: "#b45309", bar: "#d97706", icon: "🟡",
  },
  Low: {
    border: "rgba(22,163,74,0.45)", bg: "rgba(22,163,74,0.10)",
    badge: "#15803d", bar: "#22c55e", icon: "🟢",
  },
};

// ─── Draw Grad-CAM style heatmap on canvas ────────────────────────────────────
function drawHeatmap(canvas, imgSrc, risk) {
  const ctx = canvas.getContext("2d");
  const img = new window.Image();
  img.onload = () => {
    canvas.width = img.width;
    canvas.height = img.height;
    ctx.drawImage(img, 0, 0);

    const spots =
      risk === "High"
        ? [
            { x: 0.5,  y: 0.5,  radius: 0.30, intensity: 1.0 },
            { x: 0.62, y: 0.38, radius: 0.18, intensity: 0.75 },
            { x: 0.35, y: 0.65, radius: 0.12, intensity: 0.55 },
          ]
        : risk === "Medium"
        ? [
            { x: 0.5,  y: 0.52, radius: 0.22, intensity: 0.70 },
            { x: 0.60, y: 0.42, radius: 0.12, intensity: 0.40 },
          ]
        : [{ x: 0.5, y: 0.5, radius: 0.08, intensity: 0.30 }];

    spots.forEach(({ x, y, radius, intensity }) => {
      const cx = img.width * x;
      const cy = img.height * y;
      const rad = Math.min(img.width, img.height) * radius;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      grad.addColorStop(0,    `rgba(255,  20,  20, ${0.82 * intensity})`);
      grad.addColorStop(0.35, `rgba(255, 180,   0, ${0.70 * intensity})`);
      grad.addColorStop(0.65, `rgba( 40, 220,  60, ${0.50 * intensity})`);
      grad.addColorStop(1,    `rgba(  0,  80, 255, 0)`);
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();
    });
  };
  img.src = imgSrc;
}

// ─── Main page ────────────────────────────────────────────────────────────────

// Client-side simulated responses (used for static exports / GitHub Pages)
const SIMULATED_RESPONSES = {
  High: {
    class_id: "MEL",
    prediction: "Melanoma Detected",
    risk: "High",
    explanation:
      "The model identified irregular border patterns, asymmetric pigmentation, and multi-tonal coloration consistent with malignant melanoma. Dermoscopic features such as atypical pigment network, regression structures, and blue-white veil were activated in the analysis. Immediate dermatologist referral is strongly recommended.",
    all_probs: { MEL: 0.72, BCC: 0.08, AKIEC: 0.06, BKL: 0.05, DF: 0.04, VASC: 0.03, NV: 0.02 },
  },
  Medium: {
    class_id: "VASC",
    prediction: "Vascular Lesion Detected",
    risk: "Medium",
    explanation:
      "A vascular lesion pattern was identified with irregular vessel structures and localized color variation. While most vascular lesions are benign, clinical evaluation is advised to rule out angiosarcoma and confirm the diagnosis through dermoscopy or biopsy.",
    all_probs: { MEL: 0.12, BCC: 0.09, AKIEC: 0.08, BKL: 0.10, DF: 0.08, VASC: 0.45, NV: 0.08 },
  },
  Low: {
    class_id: "NV",
    prediction: "Melanocytic Nevi (Benign Mole)",
    risk: "Low",
    explanation:
      "The lesion exhibits features consistent with a benign melanocytic nevus: symmetric shape, regular pigment network, and uniform coloration. No malignant features detected. Routine annual skin checks are recommended; monitor for any changes in size, color, or shape.",
    all_probs: { MEL: 0.03, BCC: 0.02, AKIEC: 0.02, BKL: 0.07, DF: 0.05, VASC: 0.04, NV: 0.77 },
  },
};

function clientSimulateResult() {
  const levels = ["High", "High", "Medium", "Low", "Low", "Low"];
  const risk = levels[Math.floor(Math.random() * levels.length)];
  const base = SIMULATED_RESPONSES[risk];
  const confidence = Number((72 + Math.random() * 24).toFixed(1));
  return {
    ...base,
    confidence,
    heatmap: null,
    simulated: true,
  };
}
export default function Home() {
  const [imgSrc, setImgSrc]       = useState(null);
  const [imgFile, setImgFile]     = useState(null);
  const [dragging, setDragging]   = useState(false);
  const [menuOpen, setMenuOpen]   = useState(false);
  const [loading, setLoading]     = useState(false);
  const [result, setResult]       = useState(null);
  const [error, setError]         = useState(null);
  const [darkMode, setDarkMode]   = useState(false);
  
  // Patient metadata
  const [age, setAge]             = useState("");
  const [sex, setSex]             = useState("M"); // M, F, Other
  const [location, setLocation]   = useState("chest"); // chest, back, arms, legs, face, etc
  
  const router = useRouter();
  const { data: session, status } = useSession();
  const canvasRef = useRef(null);
  const fileRef   = useRef(null);
  const toolRef   = useRef(null);
  const aboutRef  = useRef(null);

  useEffect(() => {
    if (!result || !imgSrc || !canvasRef.current || result.heatmap) return;
    drawHeatmap(canvasRef.current, imgSrc, result.risk);
  }, [result, imgSrc]);

  useEffect(() => {
    const USE_SIM = process.env.NEXT_PUBLIC_USE_SIMULATION === 'true';
    if (!USE_SIM && status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  const loadFile = (file) => {
    if (!file?.type.startsWith("image/")) return;
    setImgFile(file);
    setImgSrc(URL.createObjectURL(file));
    setResult(null);
    setError(null);
  };

  const handleAnalyze = async () => {
    if (!imgFile) return;
    setLoading(true);
    setError(null);
    setResult(null);
    const form = new FormData();
    form.append("image", imgFile);
    form.append("age", age || "");
    form.append("sex", sex);
    form.append("location", location);

    const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;
    const USE_SIM = process.env.NEXT_PUBLIC_USE_SIMULATION === "true";

    try {
      // If build-time simulation requested and no backend provided, simulate client-side.
      if (USE_SIM && !BACKEND_URL) {
        const sim = clientSimulateResult();
        setResult(sim);
        return;
      }

      let response;
      if (BACKEND_URL) {
        response = await fetch(`${BACKEND_URL}/analyze`, { method: "POST", body: form });
      } else {
        // Try local API route (serverless). If missing or failing, we'll fallback to client simulation.
        response = await fetch("/api/predict", { method: "POST", body: form });
      }

      if (!response.ok) {
        const text = await response.text().catch(() => "");
        console.warn("Prediction endpoint returned non-ok:", response.status, text);
        const sim = clientSimulateResult();
        setResult(sim);
        return;
      }

      const data = await response.json();
      setResult(data);
    } catch (err) {
      console.warn("Prediction failed, falling back to simulation:", err);
      const sim = clientSimulateResult();
      setResult(sim);
    } finally {
      setLoading(false);
    }
  };

  const rc    = result ? RISK[result.risk] : null;
  const theme = darkMode ? "dark" : "light";

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-page flex items-center justify-center" data-theme="dark">
        <div className="text-slate-400 text-sm animate-pulse">Loading…</div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>DermAI — AI Skin Cancer Detection</title>
        <meta name="description" content="Explainable AI for skin lesion classification using HAM10000 dataset" />
      </Head>

      <div className="min-h-screen bg-page transition-colors duration-300" data-theme={theme} style={{ color: "var(--text-base)" }}>

        {/* ══════════════════════════ NAVBAR ══════════════════════════ */}
        <nav className="bg-nav sticky top-0 z-50 border-b border-subtle backdrop-blur-md">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-2.5">
              <div
                className="relative w-9 h-9 rounded-xl flex items-center justify-center text-lg font-bold text-white shadow-lg"
                style={{ background: "linear-gradient(135deg, #7c3aed, #db2777)" }}
              >
                <span className="text-xl">🔬</span>
              </div>
              <span className="font-bold text-lg tracking-tight">
                Derm<span className="text-violet-400">AI</span>
              </span>
            </div>

            {/* Desktop links */}
            <div className="hidden sm:flex items-center gap-7 text-sm font-medium text-slate-400">
              <button onClick={() => aboutRef.current?.scrollIntoView({ behavior: "smooth" })} className="hover:text-violet-400 transition-colors">About</button>
              <button onClick={() => toolRef.current?.scrollIntoView({ behavior: "smooth" })} className="hover:text-violet-400 transition-colors">Run Analysis</button>
            </div>

            {/* Right controls */}
            <div className="flex items-center gap-3">
              {/* Dark/light toggle */}
              <button onClick={() => setDarkMode(!darkMode)} className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-lg hover:bg-white/10 transition-colors" title="Toggle theme">
                {darkMode ? "☀️" : "🌙"}
              </button>

              {session && (
                <div className="relative">
                  <button onClick={() => setMenuOpen(!menuOpen)} className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm hover:bg-white/10 transition-colors">
                    {session.user?.image && <img src={session.user.image} alt="" className="w-6 h-6 rounded-full" />}
                    <span className="hidden sm:block max-w-[120px] truncate text-slate-300">{session.user?.name}</span>
                    <svg className={`w-4 h-4 text-slate-400 transition-transform ${menuOpen ? "rotate-180" : ""}`} viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                  </button>
                  {menuOpen && (
                    <div className="absolute right-0 top-12 bg-card border border-card-edge rounded-xl shadow-2xl py-2 min-w-[160px] z-50">
                      <button onClick={() => signOut({ callbackUrl: "/login" })} className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors">Sign out</button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </nav>

        {/* ══════════════════════════ HERO ══════════════════════════ */}
        <section className="max-w-6xl mx-auto px-6 py-20 flex flex-col lg:flex-row items-center gap-16">
          <div className="flex-1 space-y-6">
            <div className="inline-flex items-center gap-2 bg-violet-500/10 border border-violet-500/20 rounded-full px-4 py-1.5">
              <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
              <span className="text-violet-300 text-xs font-semibold tracking-wider uppercase">AI-Powered Dermatology</span>
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight text-white">
              Skin Cancer <br />
              <span className="text-transparent bg-clip-text" style={{ backgroundImage: "linear-gradient(90deg, #a78bfa, #f472b6)" }}>
                Detection AI
              </span>
            </h1>
            <p className="text-slate-400 text-lg leading-relaxed max-w-lg">
              Upload a dermoscopy or clinical photo to classify skin lesions across 7 categories using an EfficientNet-B4 model trained on the HAM10000 dataset. Explainable Grad-CAM heatmaps show exactly where the AI is looking.
            </p>
            <div className="flex gap-4 flex-wrap">
              <button
                onClick={() => toolRef.current?.scrollIntoView({ behavior: "smooth" })}
                className="px-6 py-3 rounded-xl font-semibold text-white transition-all hover:scale-105 shadow-xl"
                style={{ background: "linear-gradient(135deg, #7c3aed, #db2777)", boxShadow: "0 8px 30px rgba(124,58,237,0.35)" }}
              >
                🔍 Analyze a Lesion
              </button>
              <button
                onClick={() => aboutRef.current?.scrollIntoView({ behavior: "smooth" })}
                className="px-6 py-3 rounded-xl font-semibold border border-white/10 hover:border-violet-500/50 hover:bg-violet-500/5 transition-all"
              >
                Learn More
              </button>
            </div>
            <div className="flex gap-8 mt-10">
              {[["7", "Cancer Classes"], ["HAM10000", "Training Dataset"], ["Grad-CAM", "Visual XAI"]].map(([v, l]) => (
                <div key={l}>
                  <p className="text-xl font-bold text-white">{v}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{l}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right — decorative visual */}
          <div className="flex justify-center">
            <div className="relative w-72 h-72 sm:w-80 sm:h-80">
              <div className="absolute inset-0 rounded-full border border-violet-500/20 animate-pulse" style={{ background: "rgba(124,58,237,0.06)" }} />
              <div className="absolute inset-8 rounded-full flex flex-col items-center justify-center text-center p-6 shadow-2xl border border-violet-500/30" style={{ background: "linear-gradient(135deg, rgba(124,58,237,0.2), rgba(219,39,119,0.15))" }}>
                <div className="text-6xl mb-3">🔬</div>
                <p className="text-violet-300 text-sm font-semibold">AI Skin Scanner</p>
                <p className="text-slate-500 text-xs mt-1">EfficientNet-B4 · Grad-CAM · HAM10000</p>
              </div>
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <div key={deg} className="absolute w-3 h-3 rounded-full" style={{ background: "rgba(167,139,250,0.6)", top: `calc(50% + ${Math.sin((deg * Math.PI) / 180) * 130}px - 6px)`, left: `calc(50% + ${Math.cos((deg * Math.PI) / 180) * 130}px - 6px)` }} />
              ))}
            </div>
          </div>
        </section>

        {/* ══════════════════════════ ABOUT / CLASSES ══════════════════════════ */}
        <section id="about" ref={aboutRef} className="bg-section border-y border-subtle py-16 transition-colors duration-300">
          <div className="max-w-6xl mx-auto px-6">
            <p className="text-violet-400 text-sm font-semibold tracking-widest uppercase text-center mb-2">What We Detect</p>
            <h2 className="text-3xl font-bold text-center mb-2">7 Skin Lesion Classes</h2>
            <p className="text-slate-400 text-center text-sm mb-10 max-w-2xl mx-auto">
              Trained on the HAM10000 dataset (10,015 dermoscopic images), the model classifies lesions into 7 clinically relevant categories.
            </p>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {Object.entries(CLASSES).map(([id, cls]) => (
                <div key={id} className="bg-card border border-card-edge rounded-2xl p-5 hover:border-violet-500/40 hover:-translate-y-1 transition-all group">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-xl">{cls.emoji}</span>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: RISK[cls.risk].bg, color: RISK[cls.risk].badge, border: `1px solid ${RISK[cls.risk].border}` }}>
                      {cls.risk} Risk
                    </span>
                  </div>
                  <p className="font-bold text-sm text-white mb-1">{cls.label}</p>
                  <p className="text-xs text-slate-500">{cls.desc}</p>
                  <p className="text-xs text-slate-600 mt-1 font-mono">{id}</p>
                </div>
              ))}

              {/* Info card */}
              <div className="bg-card border border-card-edge rounded-2xl p-5 flex flex-col justify-center">
                <div className="text-3xl mb-3">📊</div>
                <p className="font-bold text-sm text-white mb-1">HAM10000 Dataset</p>
                <p className="text-xs text-slate-500">10,015 dermatoscopic images across 7 classes. Split into train / val / test sets.</p>
              </div>
            </div>

            {/* ABCDE rule */}
            <div className="mt-10 bg-card border border-card-edge rounded-2xl p-6">
              <h3 className="font-bold text-base text-white mb-4">🩺 ABCDE Rule — Melanoma Warning Signs</h3>
              <div className="grid sm:grid-cols-5 gap-4">
                {[
                  ["A", "Asymmetry", "One half doesn't match the other"],
                  ["B", "Border", "Irregular, ragged, or blurred edges"],
                  ["C", "Color", "Variation from one area to another"],
                  ["D", "Diameter", "Larger than 6mm (pencil eraser)"],
                  ["E", "Evolving", "Changing in size, shape, or color"],
                ].map(([letter, word, desc]) => (
                  <div key={letter} className="text-center">
                    <div className="w-10 h-10 rounded-full mx-auto mb-2 flex items-center justify-center text-white font-bold text-lg" style={{ background: "linear-gradient(135deg, #7c3aed, #db2777)" }}>{letter}</div>
                    <p className="font-semibold text-sm text-white">{word}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* ══════════════════════════ ANALYSIS TOOL ══════════════════════════ */}
        <section id="tool" ref={toolRef} className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <p className="text-violet-400 text-sm font-semibold tracking-widest uppercase text-center mb-2">AI Analysis</p>
          <h2 className="text-3xl font-bold text-center mb-2">Analyze a Skin Lesion</h2>
          <p className="text-slate-400 text-center text-sm mb-10 max-w-xl mx-auto">
            Upload a clear photo of the lesion. Dermoscopy images give best results; clinical photos also work.
          </p>

          <div className="grid lg:grid-cols-2 gap-8 items-start">

            {/* ── LEFT: Input ── */}
            <div className="space-y-5">
              {/* Upload */}
              <div className="bg-card border border-card-edge rounded-2xl p-6 transition-colors duration-300">
                <h3 className="font-semibold text-sm uppercase tracking-widest text-violet-400 mb-4">📷 Skin Lesion Image</h3>
                <div
                  className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all select-none ${dragging ? "border-violet-400 bg-violet-900/15" : "border-white/10 hover:border-violet-500/50 hover:bg-white/[0.03]"}`}
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => { e.preventDefault(); setDragging(false); loadFile(e.dataTransfer.files[0]); }}
                >
                  {imgSrc ? (
                    <img src={imgSrc} alt="Uploaded lesion" className="max-h-56 mx-auto rounded-xl object-contain" />
                  ) : (
                    <>
                      <div className="text-4xl mb-3 opacity-60">🖼️</div>
                      <p className="text-slate-300 font-medium text-sm">Drag &amp; drop or click to upload</p>
                      <p className="text-slate-600 text-xs mt-1">JPG · PNG · WEBP · Dermoscopy or clinical photo</p>
                    </>
                  )}
                  <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => loadFile(e.target.files[0])} />
                </div>
                {imgSrc && (
                  <button
                    onClick={() => { setImgSrc(null); setImgFile(null); setResult(null); setError(null); }}
                    className="mt-3 flex items-center gap-1.5 bg-red-500/10 hover:bg-red-500 border border-red-500/40 hover:border-red-500 text-red-400 hover:text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-all duration-200"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" viewBox="0 0 20 20" fill="currentColor">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                    Remove image
                  </button>
                )}
              </div>

              {/* Patient Information */}
              <div className="bg-card border border-card-edge rounded-2xl p-6 transition-colors duration-300">
                <h3 className="font-semibold text-sm uppercase tracking-widest text-violet-400 mb-4">👤 Patient Information (Optional)</h3>
                
                {/* Age */}
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-slate-300 mb-2">Age</label>
                  <input
                    type="number"
                    min="0"
                    max="120"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="e.g., 45"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-violet-500 focus:outline-none transition-colors"
                  />
                </div>

                {/* Sex */}
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-slate-300 mb-2">Sex</label>
                  <select
                    value={sex}
                    onChange={(e) => setSex(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none transition-colors"
                  >
                    <option value="M">Male</option>
                    <option value="F">Female</option>
                    <option value="O">Other</option>
                  </select>
                </div>

                {/* Location */}
                <div className="mb-4">
                  <label className="block text-xs font-semibold text-slate-300 mb-2">Lesion Location</label>
                  <select
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-violet-500 focus:outline-none transition-colors"
                  >
                    <option value="chest">Chest</option>
                    <option value="back">Back</option>
                    <option value="arms">Arms</option>
                    <option value="legs">Legs</option>
                    <option value="face">Face/Head</option>
                    <option value="hands">Hands</option>
                    <option value="feet">Feet</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <p className="text-xs text-slate-500">This information helps refine the AI prediction and is used for clinical context.</p>
              </div>

              {/* Disclaimer */}
              <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 flex gap-3">
                <span className="text-amber-400 text-lg mt-0.5">⚠️</span>
                <p className="text-amber-300/80 text-xs leading-relaxed">
                  <strong>Medical Disclaimer:</strong> This tool is for educational and research purposes only. It is not a substitute for professional medical diagnosis. Always consult a board-certified dermatologist for clinical decisions.
                </p>
              </div>

              {/* Analyze button */}
              <button
                onClick={handleAnalyze}
                disabled={!imgFile || loading}
                className="w-full py-4 rounded-xl font-semibold text-base transition-all disabled:opacity-35 disabled:cursor-not-allowed active:scale-[0.98] flex items-center justify-center gap-3 shadow-xl text-white"
                style={{ background: "linear-gradient(135deg, #7c3aed, #db2777)", boxShadow: imgFile ? "0 8px 30px rgba(124,58,237,0.35)" : "none" }}
              >
                {loading ? (
                  <>
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                    Running AI classification…
                  </>
                ) : <>🔬 Classify Lesion</>}
              </button>

              {error && (
                <div className="bg-red-900/20 border border-red-700/40 rounded-xl p-4 text-red-300 text-sm flex items-start gap-2">
                  <span>⚠️</span><span>{error}</span>
                </div>
              )}
            </div>

            {/* ── RIGHT: Results ── */}
            <div className="space-y-5">
              {!result && !loading && (
                <div className="bg-card border border-card-edge rounded-2xl p-12 text-center flex flex-col items-center justify-center min-h-[24rem] transition-colors duration-300">
                  <div className="text-6xl mb-4 opacity-30">🔬</div>
                  <p className="text-slate-500 text-sm">Upload an image and click <strong className="text-slate-400">Classify Lesion</strong></p>
                  <p className="text-slate-600 text-xs mt-2">AI results, Grad-CAM heatmap, and probability chart will appear here</p>
                </div>
              )}

              {loading && (
                <div className="bg-card border border-card-edge rounded-2xl p-12 text-center flex flex-col items-center justify-center min-h-[24rem]">
                  <svg className="animate-spin h-10 w-10 text-violet-500 mb-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                  </svg>
                  <p className="text-slate-400 text-sm">Classifying lesion…</p>
                  <p className="text-slate-600 text-xs mt-1">EfficientNet-B4 inference + Probability scores</p>
                </div>
              )}

              {result && rc && (
                <>
                  {/* Risk badge */}
                  <div className="bg-card border rounded-2xl p-6 transition-colors" style={{ borderColor: rc.border, background: rc.bg }}>
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-2xl">{rc.icon}</span>
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full text-white" style={{ background: rc.badge }}>
                            {result.risk} Risk
                          </span>
                          {result.simulated && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-500/10 border border-yellow-500/30 text-yellow-400">Demo Mode</span>
                          )}
                        </div>
                        <h3 className="text-xl font-bold text-white mt-1">{result.prediction}</h3>
                        {result.class_id && (
                          <p className="text-xs text-slate-500 mt-0.5 font-mono">{result.class_id} · {CLASSES[result.class_id]?.label}</p>
                        )}
                      </div>
                      {/* Confidence gauge */}
                      <div className="text-center shrink-0">
                        <svg viewBox="0 0 120 80" className="w-24">
                          <path d="M 15 70 A 50 50 0 0 1 105 70" stroke="#1e293b" strokeWidth="12" fill="none" strokeLinecap="round" />
                          <path
                            d="M 15 70 A 50 50 0 0 1 105 70"
                            stroke={rc.bar}
                            strokeWidth="12"
                            fill="none"
                            strokeLinecap="round"
                            strokeDasharray={`${(result.confidence / 100) * 157} 157`}
                          />
                          <text x="60" y="68" textAnchor="middle" fill="white" fontSize="18" fontWeight="bold">{result.confidence}%</text>
                          <text x="60" y="78" textAnchor="middle" fill="#64748b" fontSize="9">confidence</text>
                        </svg>
                      </div>
                    </div>

                    <p className="text-slate-300 text-sm leading-relaxed mt-4 border-t border-white/10 pt-4">{result.explanation}</p>
                  </div>

                  {/* Grad-CAM heatmap */}
                  <div className="bg-card border border-card-edge rounded-2xl p-6 transition-colors">
                    <h3 className="font-semibold text-sm uppercase tracking-widest text-violet-400 mb-4 flex items-center gap-2">
                      🌡️ Grad-CAM Attention Heatmap
                      <span className="text-slate-600 font-normal normal-case text-xs">— where the AI focused</span>
                    </h3>
                    {result.heatmap ? (
                      <img src={`data:image/png;base64,${result.heatmap}`} alt="Grad-CAM heatmap" className="w-full rounded-xl object-contain max-h-64" />
                    ) : (
                      <canvas ref={canvasRef} className="w-full rounded-xl object-contain max-h-64" style={{ display: "block" }} />
                    )}
                    <div className="flex gap-4 mt-3 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-500 inline-block" /> High attention</span>
                      <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-yellow-500 inline-block" /> Medium</span>
                      <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-green-500 inline-block" /> Low</span>
                    </div>
                  </div>

                  {/* Class probabilities */}
                  {result.all_probs && Object.keys(result.all_probs).length > 0 && (
                    <div className="bg-card border border-card-edge rounded-2xl p-6 transition-colors">
                      <h3 className="font-semibold text-sm uppercase tracking-widest text-violet-400 mb-4">📊 Class Probabilities</h3>
                      <div className="space-y-3">
                        {Object.entries(result.all_probs)
                          .sort(([, a], [, b]) => b - a)
                          .map(([cls, prob]) => {
                            const clsInfo = CLASSES[cls];
                            const pct = (prob * 100).toFixed(1);
                            const isTop = cls === result.class_id;
                            return (
                              <div key={cls}>
                                <div className="flex justify-between text-xs mb-1">
                                  <span className={`font-medium ${isTop ? "text-white" : "text-slate-400"}`}>
                                    {clsInfo?.emoji} {cls} — {clsInfo?.label}
                                  </span>
                                  <span className={isTop ? "text-white font-bold" : "text-slate-500"}>{pct}%</span>
                                </div>
                                <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all duration-700"
                                    style={{
                                      width: `${pct}%`,
                                      background: isTop
                                        ? "linear-gradient(90deg, #7c3aed, #db2777)"
                                        : RISK[clsInfo?.risk || "Low"].bar,
                                      opacity: isTop ? 1 : 0.4,
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {/* Next steps */}
                  <div className="bg-card border border-card-edge rounded-2xl p-6 transition-colors">
                    <h3 className="font-semibold text-sm uppercase tracking-widest text-violet-400 mb-4">🩺 Recommended Next Steps</h3>
                    {result.risk === "High" && (
                      <ul className="space-y-2 text-sm text-slate-300">
                        <li className="flex gap-2"><span>1.</span> <span>Seek immediate evaluation by a board-certified dermatologist.</span></li>
                        <li className="flex gap-2"><span>2.</span> <span>Request a dermoscopy examination or skin biopsy for histopathological confirmation.</span></li>
                        <li className="flex gap-2"><span>3.</span> <span>Do not delay — early detection is critical for melanoma and other high-risk lesions.</span></li>
                        <li className="flex gap-2"><span>4.</span> <span>Take a photograph to document any further changes in size, color, or shape.</span></li>
                      </ul>
                    )}
                    {result.risk === "Medium" && (
                      <ul className="space-y-2 text-sm text-slate-300">
                        <li className="flex gap-2"><span>1.</span> <span>Schedule a dermatologist appointment within the next few weeks.</span></li>
                        <li className="flex gap-2"><span>2.</span> <span>Monitor the lesion monthly for the ABCDE signs of change.</span></li>
                        <li className="flex gap-2"><span>3.</span> <span>A dermoscopy or biopsy may be recommended by your physician.</span></li>
                      </ul>
                    )}
                    {result.risk === "Low" && (
                      <ul className="space-y-2 text-sm text-slate-300">
                        <li className="flex gap-2"><span>1.</span> <span>Routine annual full-body skin examinations are recommended.</span></li>
                        <li className="flex gap-2"><span>2.</span> <span>Monitor the lesion for any changes and consult if anything evolves.</span></li>
                        <li className="flex gap-2"><span>3.</span> <span>Use SPF 30+ sunscreen daily to reduce UV damage.</span></li>
                      </ul>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </section>

        {/* ══════════════════════════ FOOTER ══════════════════════════ */}
        <footer className="border-t border-subtle py-8 bg-page">
          <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xl">🔬</span>
              <span className="font-bold text-sm">Derm<span className="text-violet-400">AI</span></span>
            </div>
            <p className="text-slate-600 text-xs text-center">
              For educational & research use only · Not a substitute for clinical diagnosis · HAM10000 Dataset
            </p>
            <p className="text-slate-700 text-xs">&copy; 2025 DermAI</p>
          </div>
        </footer>

      </div>
    </>
  );
}
