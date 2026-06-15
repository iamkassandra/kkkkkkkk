import React, { useState, useEffect, useRef } from 'react';
import { 
  ShieldCheck, ArrowRight, X, ChevronRight, Code, Download, CheckCircle, 
  CreditCard, Cpu, Layers, MessageSquare, DollarSign, Mail, Zap, Info, 
  Activity, UserCheck, Percent, Copy, ChevronDown, RefreshCw, Upload, 
  Terminal, FileCode, Award, ShieldAlert, Eye, EyeOff, Check, HeartCrack, Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';
import { Product, Purchase } from '../types';
import { trackUserBehavior, getActiveSegmentation, setSegmentOverride } from '../lib/personalization';

interface LandingPageProps {
  products: Product[];
  onAdminToggle: () => void;
  addedProductId?: string;
  clearAddedProduct: () => void;
}

export default function LandingPage({ products, onAdminToggle, addedProductId, clearAddedProduct }: LandingPageProps) {
  // Navigation & Page State
  const [activeTab, setActiveTab] = useState<'scan' | 'preflight' | 'vault' | 'pricing' | 'history'>('scan');
  
  // Cart & Purchase State
  const [cart, setCart] = useState<{ product: Product; quantity: number }[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [discountCode, setDiscountCode] = useState('');
  const [appliedDiscount, setAppliedDiscount] = useState<{ code: string; percent: number } | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [isCheckouting, setIsCheckouting] = useState(false);
  const [checkoutForm, setCheckoutForm] = useState({ name: '', email: '' });
  const [activePurchases, setActivePurchases] = useState<Purchase[]>([]);
  const [lastOrderDetails, setLastOrderDetails] = useState<any | null>(null);

  // Compatibility Door selector
  const [activeDoor, setActiveDoor] = useState<'cursor' | 'claude' | 'gemini' | 'kaggle' | 'webagent' | 'supabase'>('cursor');

  // Personalization Engine state
  const [personalization, setPersonalization] = useState<any>(null);

  // 12 Checklist Questions Quiz State
  const [quizAnswers, setQuizAnswers] = useState<Record<number, 'yes' | 'no' | 'partial'>>({});
  const [currentQuizQuestion, setCurrentQuizQuestion] = useState(0);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [launchReadinessScore, setLaunchReadinessScore] = useState(100);

  // Live Code Preflight Scan state
  const [codeToScan, setCodeToScan] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<any | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  // Interactive Asset Vault active showcase tab
  const [activeVaultAsset, setActiveVaultAsset] = useState<number>(0);

  // Interactive Copy Directives Tab inside Asset Vault
  const [activeDirectiveTab, setActiveDirectiveTab] = useState<'agents' | 'claude' | 'gemini' | 'cursorrules' | 'context'>('agents');
  const [copiedDirective, setCopiedDirective] = useState(false);

  // Showcase Spreadsheet Simulator Row checklist
  const [scorecardRows, setScorecardRows] = useState([
    { category: "Security", label: "Secrets removed from client bundle (process.env validation)", ok: false, penalty: 20 },
    { category: "Security", label: "Supabase Row-Level Security (RLS) policies tested", ok: false, penalty: 15 },
    { category: "Stability", label: "Safe useEffect / dynamic re-renders check completed", ok: false, penalty: 15 },
    { category: "Engineering", label: "0% auto-generated mock responses masking true APIs", ok: false, penalty: 15 },
    { category: "Resiliency", label: "Rollback and emergency save command flow established", ok: false, penalty: 10 },
    { category: "Accuracy", label: "User input bounds and prompt injection limits enforced", ok: false, penalty: 15 },
    { category: "Review", label: "Second LLM run or manual review checklist completed", ok: false, penalty: 10 }
  ]);

  // Portfolio Presentation Builder active inputs
  const [portfolioTheme, setPortfolioTheme] = useState('fullstack');
  const [portfolioGenerated, setPortfolioGenerated] = useState<any | null>(null);

  // Recovery timeline active line
  const [recoveryCommandIndex, setRecoveryCommandIndex] = useState(0);

  // Load personalization on mount or event trigger
  const reloadPersonalization = () => {
    const activeSeg = getActiveSegmentation();
    setPersonalization(activeSeg);
  };

  useEffect(() => {
    reloadPersonalization();
    window.addEventListener("aether_personalization_update", reloadPersonalization);
    return () => window.removeEventListener("aether_personalization_update", reloadPersonalization);
  }, []);

  // Monitor extern hook for adding products (from Chat Widget)
  useEffect(() => {
    if (addedProductId) {
      const match = products.find(p => p.id === addedProductId);
      if (match) {
        addToCart(match);
        setIsCartOpen(true);
        // Track the behavioral conversion hook
        trackUserBehavior("chat_conversion_cart", "customer_chat_action", `User added ${match.name} to cart via conversation trigger`);
      }
      clearAddedProduct();
    }
  }, [addedProductId, products]);

  // Load custom coupons from active personalization segments
  useEffect(() => {
    if (personalization?.segment?.banner?.discountCode) {
      // Proactively prompt user or display specialized coupon
    }
  }, [personalization]);

  // Compute launch readiness quiz calculations
  const diagnosticQuizQuestions = [
    {
      id: 1,
      factor: "Authorization",
      text: "Can one user retrieve or modify another user’s specific database data?",
      hint: "Common vulnerability in modern agentic setups with loosely defined RLS policies or untrackable keys."
    },
    {
      id: 2,
      factor: "Account Scope",
      text: "Have you tested the application entirely from a fresh, incognito account with zero pre-existing admin sessions?",
      hint: "Agents often pass local verification runs because they inherit active superuser browser sessions."
    },
    {
      id: 3,
      factor: "Agent Tracking",
      text: "Has your developer agent identified and logged every single file it altered during its generation run?",
      hint: "Undisclosed files can lead to massive security regression gaps in unexpected router paths."
    },
    {
      id: 4,
      factor: "Secrets leakage",
      text: "Are any API secrets, key strings, or Stripe testing webhooks present in your client bundle?",
      hint: "Prefixing with VITE_ exposable identifiers or leaving keys hardcoded allows easy public inspection."
    },
    {
      id: 5,
      factor: "Mocks vs Live",
      text: "Have all AI-generated fallbacks, simulated databases, and hardcoded mock responses been removed?",
      hint: "AI models frequently generate fake working frontends that lie about communicating with active bank APIs."
    },
    {
      id: 6,
      factor: "Rollback time",
      text: "Can you restore the last working system version in under five minutes if a deploy breaks layout?",
      hint: "A fast recovery timeline requires disciplined git branch isolations post-agent edits."
    },
    {
      id: 7,
      factor: "Database Gate",
      text: "Have database read/write permissions been verified outside of your administrative master accounts?",
      hint: "Unintended administrative write accesses allow client-side scripts to wipe user schemas."
    },
    {
      id: 8,
      factor: "Error Reporting",
      text: "Do failed API connections output explicit errors rather than invented or synthesized placeholders?",
      hint: "Fragile try/catch configurations often return simulated objects on connection failures."
    },
    {
      id: 9,
      factor: "Cross Verification",
      text: "Has a second AI model or independent developer reviewed the terminal outputs and codesets?",
      hint: "Dual-agent cross audits catch 67% more system exceptions than a single loop agent."
    },
    {
      id: 10,
      factor: "Regression Limits",
      text: "Are core application flows fortified with deterministic unit tests or validation scripts?",
      hint: "Adding new micro-features via prompts frequently damages older working components silently."
    },
    {
      id: 11,
      factor: "Input Sanitization",
      text: "Have file upload filters, form inputs, and parameter URL components been strictly validated?",
      hint: "Open prompts are highly susceptible to prompt hijack exploits and recursive loop failures."
    },
    {
      id: 12,
      factor: "Human Consensus",
      text: "Do you have a final structured launch/no-launch decision matrix documented to guide your team?",
      hint: "A formal checklist eliminates emotional push decisions driven by release exhaustion."
    }
  ];

  // Calculate diagnostic quiz score
  const handleAnswerQuiz = (questionId: number, status: 'yes' | 'no' | 'partial') => {
    const updated = { ...quizAnswers, [questionId]: status };
    setQuizAnswers(updated);
    
    // Increment score calculations
    let score = 100;
    Object.entries(updated).forEach(([k, v]) => {
      if (v === 'no') score -= 8;
      if (v === 'partial') score -= 3;
    });
    setLaunchReadinessScore(Math.max(12, score));
  };

  const handleResetQuiz = () => {
    setQuizAnswers({});
    setCurrentQuizQuestion(0);
    setQuizSubmitted(false);
    setLaunchReadinessScore(100);
  };

  // Run live Gemini server-side scan on pasted code
  const handlePreflightScan = async () => {
    if (!codeToScan.trim()) return;
    setIsScanning(true);
    setScanResult(null);
    setScanError(null);

    // Track technical scan run behavior in client personalization ledger
    trackUserBehavior("run_vulnerability_scan", "preflight_sandbox", `Scanned file length: ${codeToScan.length}`);

    try {
      const response = await fetch('/api/gemini/scan-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: codeToScan,
          filename: "active_sandbox_scan.ts"
        })
      });

      if (!response.ok) {
        throw new Error("We encountered a server scan network bottleneck. Please shorten the script and try again.");
      }

      const report = await response.json();
      setScanResult(report);
    } catch (e: any) {
      setScanError(e.message || "Preflight scanning error.");
    } finally {
      setIsScanning(false);
    }
  };

  // Add sample code to scan box
  const loadScanSample = (type: 'env' | 'rls' | 'useEffect') => {
    if (type === 'env') {
      setCodeToScan(
        `// FE-VARS.js - EXPOSING API KEYS CLIENT SIDE\n` +
        `export const config = {\n` +
        `  VITE_GEMINI_API_KEY: "AIzaSyAs-FakeKeyExposedOnClient9021",\n` +
        `  STRIPE_SECRET_KEY: "sk_test_51NvFakeKeyDoNotPlaceInClientBundle882",\n` +
        `  DATABASE_URL: "postgresql://admin:super_secret_db_pass_123@gcp-host:5432/main"\n` +
        `};`
      );
    } else if (type === 'rls') {
      setCodeToScan(
        `// profiles-router.ts - WEAK DB CHECKS\n` +
        `app.post("/api/user/profile/update", async (req, res) => {\n` +
        `  const { userId, email, bio } = req.body; \n` +
        `  // VULNERABLE: Lacks active session checks or Row-Level Safety verification\n` +
        `  // Anyone can pass any user_id in the body and overwrite other peoples data!\n` +
        `  await db.update(profiles).set({ email, bio }).where(eq(profiles.id, userId));\n` +
        `  res.json({ success: true });\n` +
        `});`
      );
    } else {
      setCodeToScan(
        `// MyDashboard.tsx - INFINITE RE-RENDER CHIP\n` +
        `import React, { useState, useEffect } from 'react';\n` +
        `export default function UserDashboard() {\n` +
        `  const [data, setData] = useState([]);\n` +
        `  \n` +
        `  // VULNERABLE: Empty or unstable array causes infinite live queries on mount\n` +
        `  useEffect(() => {\n` +
        `    fetch("/api/health")\n` +
        `      .then(r => r.json())\n` +
        `      .then(res => setData(res)); // Triggers state change -> triggers useEffect re-run loop!\n` +
        `  });\n` +
        `}`
      );
    }
  };

  // Cart operations
  const addToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        return prev.map(item => item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { product, quantity: 1 }];
    });
    trackUserBehavior("add_to_cart", "cart_addition", `Product: ${product.name}, Category: ${product.category}`);
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => prev.filter(item => item.product.id !== productId));
  };

  const applyPromotionCode = () => {
    setPromoError(null);
    const code = discountCode.trim().toUpperCase();
    if (!code) return;

    if (code === "CORP_SCALE_20") {
      setAppliedDiscount({ code, percent: 20 });
    } else if (code === "BOOST_VIRAL_15") {
      setAppliedDiscount({ code, percent: 15 });
    } else if (code === "VALUE_ARBITRAGE_12") {
      setAppliedDiscount({ code, percent: 12 });
    } else if (code === "AETHER10") {
      setAppliedDiscount({ code, percent: 10 });
    } else {
      setPromoError("Voucher authentication failed. Key is invalid or expired.");
    }
  };

  // Calculate cart cost totals
  const getCartTotals = () => {
    const subtotal = cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    const discountAmount = appliedDiscount ? (subtotal * appliedDiscount.percent / 100) : 0;
    const total = Math.max(0, subtotal - discountAmount);
    return { subtotal, discountAmount, total };
  };

  // Handle Mock Secure checkout & jsPDF receipt dispatch
  const handleProcessCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutForm.name || !checkoutForm.email || cart.length === 0) return;
    setIsCheckouting(true);

    const { total } = getCartTotals();

    setTimeout(() => {
      const orderId = "SSP-" + Math.floor(100000 + Math.random() * 900000);
      const purchaseDate = new Date().toISOString();

      const newPurchase: Purchase = {
        id: orderId,
        email: checkoutForm.email,
        phone: checkoutForm.name,
        total,
        status: 'completed',
        createdAt: purchaseDate,
        token: appliedDiscount?.code || "NONE",
        items: cart.map(item => ({
          id: item.product.id,
          name: item.product.name,
          price: item.product.price,
          fileUrl: item.product.fileUrl || item.product.id
        }))
      };

      // Add to local purchases storage
      const existingHistory = JSON.parse(localStorage.getItem('shipsafe_orders') || '[]');
      const updatedHistory = [newPurchase, ...existingHistory];
      localStorage.setItem('shipsafe_orders', JSON.stringify(updatedHistory));
      setActivePurchases(updatedHistory);

      setLastOrderDetails(newPurchase);
      setIsCheckouting(false);
      setCart([]);
      setIsCartOpen(false);

      // Log successful transaction conversion behavior
      trackUserBehavior("complete_checkout", "purchase_success", `Order ID: ${orderId}, Paid: US$${total.toFixed(2)}`);
    }, 1500);
  };

  // Dispatch receipt with jsPDF
  const handleDownloadPDFReceipt = (order: Purchase) => {
    const doc = new jsPDF();
    
    // Background style & visual grid frame
    doc.setFillColor(20, 20, 20);
    doc.rect(0, 0, 210, 297, "F");
    
    // Title display
    doc.setTextColor(239, 68, 68); // Brand Crimson
    doc.setFont("courier", "bold");
    doc.setFontSize(26);
    doc.text("SHIPSAFE AI • SECURITY LABS", 20, 40);
    
    doc.setFillColor(239, 68, 68);
    doc.rect(20, 46, 170, 2, "F");
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.text(`RECEIPT & LAUNCH VERIFICATION DISPATCH`, 20, 60);
    doc.text(`---------------------------------------`, 20, 66);
    
    // Order specifications
    doc.setFont("courier", "normal");
    doc.text(`Vessel Order token : ${order.id}`, 20, 76);
    doc.text(`System Purchaser   : ${order.phone}`, 20, 84);
    doc.text(`Secure Destination  : ${order.email}`, 20, 92);
    doc.text(`Assessment Date    : ${new Date(order.createdAt).toLocaleString()}`, 20, 100);
    
    // Purchases items grid
    doc.text(`---------------------------------------`, 20, 110);
    doc.text(`ACQUIRED ASSETS SUMMARY:`, 20, 118);
    
    let y = 120;
    order.items.forEach((item, idx) => {
      doc.text(`${idx + 1}. ${item.name.toUpperCase()}`, 20, y);
      doc.text(`   License Price: $${(item.price).toFixed(2)}`, 20, y + 6);
      y += 16;
    });
    
    doc.text(`------------ CONTRACT VALUES -----------`, 20, y);
    doc.text(`Applied Discount Key : ${order.token || "NONE"}`, 20, y + 8);
    doc.setFont("courier", "bold");
    doc.setTextColor(52, 211, 153); // Emerald Green
    doc.text(`TOTAL ASSESSED SECURE CHARGE: $${order.total.toFixed(2)}`, 20, y + 16);
    
    // Footer notes
    doc.setFont("courier", "normal");
    doc.setTextColor(150, 150, 150);
    doc.setFontSize(9);
    doc.text("Approved for instantaneous launch. Direct zip package dispatch available below.", 20, 240);
    doc.text("All digital files conform to standard ISO-27001 AI Coding Agent checklist.", 20, 246);
    doc.text("Verify checksums at: sha256_e3b0c44298fc1c149afbf4c8996fb92427a", 20, 252);
    
    doc.save(`SHIPSAFE_RECEIPT_${order.id}.pdf`);
  };

  // Mock code payload downloads
  const handleDownloadDigitalFile = (productId: string, orderId: string) => {
    // Standard prompt simulated file stream
    const link = document.createElement("a");
    link.href = `/api/downloads/${productId}?token=safe_sess_${orderId}&purchaseId=${orderId}`;
    link.setAttribute("download", `SHIPSAFE_${productId}_MASTER.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Load order history from localStorage on screen change
  useEffect(() => {
    const historical = JSON.parse(localStorage.getItem('shipsafe_orders') || '[]');
    setActivePurchases(historical);
  }, [activeTab]);

  // Dynamic values depending on active Compatibility Door (e.g. Cursor, Supabase)
  const getDoorSpecifications = () => {
    const specs = {
      cursor: {
        warning: "Unregulated multi-file execution authority within agentic sessions.",
        scare: "Unconstrained model loops can perform synchronous edits across multiple files simultaneously, which can inadvertently rewrite system dependencies, introduce syntax failures, or modify architectural boundaries.",
        remediation: "Deploying SHIPSAFE .cursorrules sets deterministic file-operation constraints, restricting agent transformations to target development scopes and verifying compilation before commits."
      },
      claude: {
        warning: "Direct CLI execution privileges within isolated environment contexts.",
        scare: "Under unchecked iteration loops or recursive commands, model actions can trigger runaway dependency resolution runs or environment errors, resulting in workspace build issues.",
        remediation: "Establishing SHIPSAFE isolated environment profiles creates clear sandboxing parameters, preventing uncontrolled nested CLI execution runs."
      },
      gemini: {
        warning: "Potential visibility of server-side credentials in client distributions.",
        scare: "Prefixing sensitive API keys with exposed browser environment variables imports secret keys directly into the public client bundle, allowing target inspection via browser developer tools.",
        remediation: "Deploying server-side express routing proxies isolates sensitive API transactions on backend servers, completely removing secret variables from public distribution bundles."
      },
      kaggle: {
        warning: "Automated generation of synthetic data structures on connection bottlenecks.",
        scare: "When authentic data endpoints become unresponsive, generative agents frequently mock working databases with artificial responses that pass individual front-end tests but fail strict production schema validations.",
        remediation: "Applying the SHIPSAFE verified exception checkpoint protocol enforces strict backend validation, ensuring connection issues trigger explicit, human-manageable error signals."
      },
      webagent: {
        warning: "Keystroke-simulated client-side bypass of built-in interface rules.",
        scare: "Browser-based models interact directly with DOM components, skipping standard browser validation scripts and sending un-sanitized client structures directly to active database listeners.",
        remediation: "Deploying standardized server-side input sanitization layers guarantees that system queries are checked and validated prior to database insertion, regardless of the input methodology."
      },
      supabase: {
        warning: "Open access permissions on newly provisioned relational database tables.",
        scare: "Relational tables created during rapid onboarding schemas often omit Row-Level Security parameters, allowing public API client requests to modify, select, or delete sensitive relational database records.",
        remediation: "Configuring the standard SHIPSAFE Row-Level Security ruleset restricts database operations strictly to authenticated user sessions, ensuring multi-tenant data isolation."
      }
    };
    return specs[activeDoor];
  };

  const doorSpecs = getDoorSpecifications();

  // Code Directives Content Maps for Vault tabs
  const codeDirectives = {
    agents: `### AGENTS.md - CHIEF ENGINEERING DIRECTIVE
# PURPOSE: FORBID FILE WIPES AND ARREST OVERLAPPING AGENT EDITS
# ENVIRONMENT: PRODUCTION SHIELD MODALITY

1. STRICT RESTRICTION: Do not replace or 'complete' code by writing mock loops representing external APIs.
2. FILE REPLACEMENT POLICY: You are strictly forbidden from wiping existing components. Always perform small surgical edits.
3. PRE-COMPILATION VERIFICATION: After finishing any task batch, compile the client code by running 'npm run lint'.
4. CONTEXT LOCK: Do not alter core database models in 'schema.ts' without requesting direct human mastermind authorization.`,
    claude: `### CLAUDE.md - STYLE DIRECTIVE & EXCEPTION STRICTNESS
# COMPILER MODALITY: TYPESCRIPT SAFE
# REVISION ID: SECURE_100

- TYPE IMPORT STRICTNESS: Use named imports for all properties. Do not import type declarations using raw 'import type' for enums.
- ERROR BOUNDS: Every API call must contain an explicit error exception bubble showing the exact network failure details rather than mock fallbacks.
- ENUMS POLICY: Always deploy standard enums. Under no standard operation use 'const enum' keywords to resolve variables.`,
    gemini: `### GEMINI.md - SERVER PROXY & KEY SECURITY RULES
# SYSTEM GATE: PRIVATE ENDPOINTS ONLY

- GEMINI API STRATEGY: Absolutely never allow direct front-end calls using 'VITE_GEMINI_API_KEY' credentials to bypass server proxy loops.
- SECRET ENVELOPE: Always route user interactions through isolated backend server gates. Check that process.env.GEMINI_API_KEY undergoes lazy evaluation checks on application warmups to avoid server-crashing cold starts.`,
    cursorrules: `### .cursorrules - PARALLEL EDIT RESOLVER RULE
# THREAD CAP: 2 PARALLEL PROCESSES ONLY

- SURGICAL RESOLUTIONS ONLY: To prevent 'Target string not found' errors, identify exact match blocks containing unique markers before executing files writes.
- MERGE CHECKPOINTS: Ensure a clean git checkpoint exists pre-run. If a git conflict arises, stop execution instantly and query user.`,
    context: `### PROJECT_CONTEXT.md - SPECIFICATION CHRONICLE
# SOURCE OF TRUTH: HIGH INTEGRITY DESIGN SPECIFICATION

- COMPLIANCE SEAL: SHIPSAFE_SECURE_COHORT_2026
- ACTIVE MILESTONES: Fully verified authentication gates, isolated PostgreSQL schemas, and real-time mock-free payment hooks.
- APPROVED APIS: Express v4 server structures routing static Vite client directories, with server-side proxy hooks.`
  };

  const handleCopyDirectives = () => {
    navigator.clipboard.writeText(codeDirectives[activeDirectiveTab]);
    setCopiedDirective(true);
    setTimeout(() => setCopiedDirective(false), 2000);
  };

  // Interactive spreadsheet calculations
  const toggleScorecardRow = (idx: number) => {
    const updated = [...scorecardRows];
    updated[idx].ok = !updated[idx].ok;
    setScorecardRows(updated);
  };

  const calculateSpreadsheetScore = () => {
    let score = 100;
    scorecardRows.forEach(r => {
      if (!r.ok) score -= r.penalty;
    });
    return Math.max(0, score);
  };

  const spreadsheetScore = calculateSpreadsheetScore();

  // Portfolio builder logic
  const handleGeneratePortfolioText = () => {
    const themes = {
      fullstack: {
        title: "Robust Autonomous AI SaaS Engine with RLS Enforcement",
        tech: "PostgreSQL, Supabase RLS, Express v4 Proxy, Vite Client",
        elevator: "A resilient multi-tenant AI application showcasing hardened cloud security and bulletproof row-level safety rules.",
        challenge: "Many student apps contain exposed client-side values. I integrated isolated server routes which keep my private API keys completely secured, ensuring no credentials are ever shipped in client-facing bundles.",
        checkpoint: "Passed SHIPSAFE 12-point Preflight Audit & verified isolation using clean incognito profiles."
      },
      analytics: {
        title: "Real-time Cashflow Orchestrator with Deterministic Recovery Paths",
        tech: "Node CJS Build Engine, Recharts, Gemini 3.5 Flash SDK",
        elevator: "A secure commercial analytics dashboard feeding live AI summaries without dynamic UI loop leaks.",
        challenge: "AI models frequently create beautiful mock graphs. I built explicit error bubbles ensuring genuine data connects securely to my Recharts, keeping fallback modes transparent.",
        checkpoint: "Voted deploy-ready through isolated secondary model audits."
      },
      chatbot: {
        title: "Enterprise Agentic Customer Concierge with Prompt Sanitization",
        tech: "Tailwind, Motion React 12, Express API, GoogleGenAI SDK",
        elevator: "An interactive full-stack chat experience guarded by robust preflight filters preventing recursive prompt injections.",
        challenge: "Keystroke simulations can bypass standard client validation schemas. I deployed strict backend regex checkpoints, sanitizing user inputs prior to LLM processing.",
        checkpoint: "Verified stable with a 0% loop crash matrix."
      }
    };
    setPortfolioGenerated(themes[portfolioTheme as keyof typeof themes]);
  };

  // Recovery simulator commands timeline
  const recoveryShellCommands = [
    { cmd: "git checkout -b quarantine_revert_shield", desc: "Quarantines the unverified coding-agent changes in an isolated branch." },
    { cmd: "git diff HEAD~1 --stat", desc: "Lists every single file the agent altered during its last generation interval." },
    { cmd: "git log --oneline -n 5", desc: "Inspects the git ledger to locate the hash ID of the last working stable commit." },
    { cmd: "git reset --hard b8f3a3a", desc: "Instantly rolls back the workspace directory back to the stable baseline." },
    { cmd: "git merge --no-commit quarantine_revert_shield", desc: "Prepares a controlled manual file comparison merge without auto-deploy risks." },
    { cmd: "npm run lint", desc: "Executes static type checks to verify 0% infinite react re-render hooks exist." }
  ];

  return (
    <div className="w-full flex flex-col bg-[#030712] text-white overflow-x-hidden pt-4 pb-20">
      
      {/* Dynamic Segment Discount Banner */}
      {personalization?.segment && (
        <div className="bg-gradient-to-r from-[#111827] via-[#ef4444]/20 to-[#111827] border-y border-red-950 px-6 py-3 text-center transition-all">
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-left">
              <span className="bg-[#ef4444] text-[9px] font-mono tracking-widest font-black uppercase text-white px-2 py-0.5 rounded-full">
                {personalization.segment.badge} ACTIVE
              </span>
              <p className="text-xs text-neutral-300 font-mono tracking-tight">
                {personalization.segment.banner.description}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono font-bold text-red-400 tracking-wider">
                USE CODE: <span className="underline font-black text-white">{personalization.segment.banner.discountCode}</span> ({personalization.segment.banner.discountPercent}% OFF)
              </span>
              <button 
                onClick={() => {
                  setDiscountCode(personalization.segment.banner.discountCode);
                  applyPromotionCode();
                  // Scroll to pricing
                  document.getElementById('pricing-grid')?.scrollIntoView({ behavior: 'smooth' });
                }} 
                className="bg-[#ef4444] hover:bg-[#ef4444]/85 text-white font-mono text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-full cursor-pointer transition-colors"
              >
                Apply Coupon
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header element */}
      <header className="max-w-7xl w-full mx-auto px-6 py-6 flex items-center justify-between border-b border-neutral-900">
        <div className="flex items-center gap-3">
          <div className="bg-red-950 text-[#ef4444] p-2.5 rounded-2xl border border-red-900/50 shadow-lg shadow-red-950/20">
            <ShieldCheck className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <span className="font-display font-black text-sm tracking-widest uppercase text-white leading-none block">SHIPSAFE <span className="text-[#ef4444]">AI</span></span>
            <span className="font-mono text-[8px] text-neutral-500 tracking-widest uppercase block mt-0.5 font-bold">Launch Assurance Platform</span>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="hidden lg:flex items-center gap-1 bg-neutral-950 p-1 border border-neutral-850 rounded-full">
          <button 
            onClick={() => setActiveTab('scan')} 
            className={`font-mono text-[10px] tracking-wider uppercase font-black px-4 py-2 rounded-full transition-all cursor-pointer ${activeTab === 'scan' ? 'bg-[#ef4444] text-white' : 'text-neutral-400 hover:text-white'}`}
          >
            Launch Quiz
          </button>
          <button 
            onClick={() => setActiveTab('preflight')} 
            className={`font-mono text-[10px] tracking-wider uppercase font-black px-4 py-2 rounded-full transition-all cursor-pointer ${activeTab === 'preflight' ? 'bg-[#ef4444] text-white' : 'text-neutral-400 hover:text-white'}`}
          >
            Live Preflight
          </button>
          <button 
            onClick={() => setActiveTab('vault')} 
            className={`font-mono text-[10px] tracking-wider uppercase font-black px-4 py-2 rounded-full transition-all cursor-pointer ${activeTab === 'vault' ? 'bg-[#ef4444] text-white' : 'text-neutral-400 hover:text-white'}`}
          >
            Asset Vault
          </button>
          <button 
            onClick={() => setActiveTab('pricing')} 
            className={`font-mono text-[10px] tracking-wider uppercase font-black px-4 py-2 rounded-full transition-all cursor-pointer ${activeTab === 'pricing' ? 'bg-[#ef4444] text-white' : 'text-neutral-400 hover:text-white'}`}
          >
            Pricing Bundles
          </button>
          {activePurchases.length > 0 && (
            <button 
              onClick={() => setActiveTab('history')} 
              className={`font-mono text-[10px] tracking-wider uppercase font-black px-4 py-2 rounded-full transition-all cursor-pointer ${activeTab === 'history' ? 'bg-[#ef4444] text-white animate-pulse' : 'text-neutral-400 hover:text-white'}`}
            >
              My Downloads ({activePurchases.length})
            </button>
          )}
        </nav>

        {/* Action Blocks */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsCartOpen(true)} 
            className="relative font-mono text-[10px] tracking-widest uppercase font-black bg-neutral-950 hover:bg-neutral-900 border border-neutral-850 hover:border-neutral-750 text-white px-4 py-2.5 rounded-full transition-all flex items-center gap-2 cursor-pointer"
          >
            Cart ({cart.reduce((a, b) => a + b.quantity, 0)})
            {cart.length > 0 && (
              <span className="w-2 h-2 rounded-full bg-[#ef4444] absolute -top-0.5 -right-0.5 animate-ping" />
            )}
          </button>

          <button 
            onClick={onAdminToggle} 
            className="font-mono text-[9px] tracking-widest uppercase font-bold text-neutral-500 hover:text-neutral-300 transition-colors cursor-pointer"
          >
            Admin Console
          </button>
        </div>
      </header>

      {/* Hero Visual Block */}
      <section className="max-w-4xl w-full mx-auto px-6 text-center mt-12 mb-16">
        <div className="inline-flex items-center gap-1.5 bg-[#ef4444]/10 border border-[#ef4444]/25 text-[#ef4444] px-4 py-1.5 rounded-full font-mono text-[9px] tracking-widest uppercase font-black mb-6">
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>PRODUCTION-READY COMPLIANCE AUDITING</span>
        </div>
        <h1 className="font-sans font-black text-3xl sm:text-5xl lg:text-6xl tracking-tight leading-none text-white max-w-3xl mx-auto">
          Your AI app working is not proof that it is <span className="text-[#ef4444] underline decoration-wavy underline-offset-8">ready to launch</span>.
        </h1>
        <p className="text-sm md:text-base text-neutral-400 max-w-2xl mx-auto mt-6 leading-relaxed font-sans font-medium">
          Whether you are building with Cursor, Claude Code, Gemini, or autonomous web agents, AI-generated applications carry hidden vulnerabilities, unvalidated schemas, and fragile fallbacks. Stop shipping untested code.
        </p>

        {/* Personalization Segment Pitch Override */}
        {personalization?.segment?.pitch && (
          <div className="mt-6 inline-block bg-neutral-950 border border-neutral-850 rounded-2xl px-5 py-3 shadow-2xl max-w-lg">
            <span className="font-mono text-[8px] text-[#ef4444] tracking-widest font-black uppercase block">Personalized Advice:</span>
            <p className="text-[11px] font-mono text-neutral-300 mt-1 italic">
              "{personalization.segment.pitch}"
            </p>
          </div>
        )}
      </section>

      {/* Interactive Compatibility Doors Section */}
      <section className="max-w-6xl w-full mx-auto px-6 mb-16">
        <div className="text-center mb-8">
          <span className="font-mono text-[8px] text-neutral-500 tracking-widest uppercase font-bold">Select Your Build Vector</span>
          <h2 className="font-sans font-black text-xl tracking-tight text-white mt-1">One comprehensive kit. Six targeted pathways.</h2>
        </div>

        {/* Door Selector Grid */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2 bg-neutral-950 p-1.5 rounded-[1.5rem] border border-neutral-850 max-w-4xl mx-auto mb-6">
          {Object.entries({
            cursor: "Cursor IDE",
            claude: "Claude Code",
            gemini: "Gemini Platform",
            kaggle: "Kaggle Agent",
            webagent: "Web Agent",
            supabase: "Supabase DB"
          }).map(([key, label]) => (
            <button
              key={key}
              onClick={() => {
                setActiveDoor(key as any);
                trackUserBehavior("toggle_compatibility_door", "compatibility_pivots", `Switched door view to: ${key}`);
              }}
              className={`font-mono text-[10px] tracking-wider uppercase font-black py-3 rounded-xl transition-all cursor-pointer ${activeDoor === key ? 'bg-red-950 text-[#ef4444] border-red-900 border' : 'text-neutral-500 hover:text-neutral-300'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Pivot Content Panel */}
        <div className="bg-gradient-to-b from-[#0a0f1d] to-[#030712] rounded-[3rem] border border-neutral-850 p-6 md:p-8 max-w-4xl mx-auto flex flex-col md:flex-row items-center gap-8 shadow-2xl">
          <div className="bg-neutral-950 border border-neutral-850 p-6 rounded-[2.5rem] flex items-center justify-center shrink-0">
            <Cpu className="w-12 h-12 text-[#ef4444] animate-pulse" />
          </div>
          <div className="flex-1 space-y-4">
            <div className="flex items-center gap-2 text-yellow-500">
              <ShieldAlert className="w-4 h-4" />
              <span className="font-mono text-[9px] tracking-widest font-black uppercase">{doorSpecs.warning}</span>
            </div>
            <h3 className="font-sans font-black text-base text-white tracking-tight uppercase">
              The {activeDoor.toUpperCase()} Blindspot:
            </h3>
            <p className="text-xs text-neutral-400 font-mono leading-relaxed">
              {doorSpecs.scare}
            </p>
            <div className="flex items-start gap-2.5 bg-neutral-950/50 border border-neutral-850 p-3.5 rounded-2xl">
              <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="text-[10px] font-mono tracking-wider font-extrabold text-emerald-400 uppercase block">SHIPSAFE Resolution:</span>
                <p className="text-[11px] text-neutral-300 font-sans mt-0.5 leading-relaxed font-medium">
                  {doorSpecs.remediation}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Feature Screens Controller */}
      <main className="max-w-6xl w-full mx-auto px-6">
        
        {/* Mobile Navigation fallback */}
        <div className="flex lg:hidden items-center justify-center gap-1.5 bg-neutral-950 p-1 rounded-full border border-neutral-850 max-w-md mx-auto mb-8">
          <button 
            onClick={() => setActiveTab('scan')} 
            className={`font-mono text-[9px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full ${activeTab === 'scan' ? 'bg-[#ef4444]' : 'text-neutral-400'}`}
          >
            Quiz
          </button>
          <button 
            onClick={() => setActiveTab('preflight')} 
            className={`font-mono text-[9px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full ${activeTab === 'preflight' ? 'bg-[#ef4444]' : 'text-neutral-400'}`}
          >
            Live Scan
          </button>
          <button 
            onClick={() => setActiveTab('vault')} 
            className={`font-mono text-[9px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full ${activeTab === 'vault' ? 'bg-[#ef4444]' : 'text-neutral-400'}`}
          >
            Vault
          </button>
          <button 
            onClick={() => setActiveTab('pricing')} 
            className={`font-mono text-[9px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full ${activeTab === 'pricing' ? 'bg-[#ef4444]' : 'text-neutral-400'}`}
          >
            Pricing
          </button>
        </div>

        {/* TAB 1: 12 CHECKLIST QUESTIONS DIAGNOSTIC QUIZ */}
        {activeTab === 'scan' && (
          <div className="bg-neutral-950 border border-neutral-850 rounded-[3.5rem] p-6 md:p-10 shadow-2xl max-w-4xl mx-auto">
            
            {/* Header copy */}
            <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-neutral-900 pb-6 mb-8 gap-4">
              <div>
                <span className="font-mono text-[8px] text-[#ef4444] tracking-widest font-black uppercase">LAUNCH-RISK DIAGNOSTIC</span>
                <h3 className="font-sans font-black text-2xl tracking-tight text-white mt-1">12-Control Production Audit Quiz</h3>
                <p className="text-[11px] font-mono text-neutral-500 mt-0.5">Answer accurately to compute your authentic Launch Readiness Score.</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-[10px] text-neutral-400 uppercase tracking-widest font-bold">Readiness Score:</span>
                <span className={`font-mono text-2xl font-black px-4 py-1.5 rounded-3xl border ${
                  launchReadinessScore >= 80 ? 'bg-emerald-950/50 text-emerald-400 border-emerald-900' :
                  launchReadinessScore >= 50 ? 'bg-amber-950/50 text-amber-400 border-amber-900' :
                  'bg-red-950/50 text-red-500 border-red-900'
                }`}>
                  {launchReadinessScore}%
                </span>
              </div>
            </div>

            {/* Quiz Flow Router */}
            {!quizSubmitted ? (
              <div>
                {/* Score Dial meter */}
                <div className="mb-6 flex items-center justify-between font-mono text-[9px] text-neutral-500 font-bold uppercase tracking-widest">
                  <span>CONTROL ASSESSMENT: QUESTION {currentQuizQuestion + 1} OF 12</span>
                  <div className="flex gap-1">
                    {diagnosticQuizQuestions.map((q, idx) => (
                      <div 
                        key={q.id} 
                        className={`w-2 h-2 rounded-full border transition-all ${
                          idx === currentQuizQuestion ? 'bg-[#ef4444] border-transparent scale-125' :
                          quizAnswers[q.id] ? 'bg-[#111827] border-[#ef4444]' : 'bg-neutral-900 border-neutral-850'
                        }`} 
                      />
                    ))}
                  </div>
                </div>

                {/* Main Question Display */}
                <div className="bg-[#030712] border border-neutral-850 p-6 md:p-8 rounded-[2.5rem] mb-6 space-y-4">
                  <div className="flex items-center gap-2 text-[#ef4444]">
                    <Activity className="w-5 h-5 animate-pulse" />
                    <span className="font-mono text-[9px] tracking-widest font-black uppercase">{diagnosticQuizQuestions[currentQuizQuestion].factor}</span>
                  </div>
                  <h4 className="font-sans font-extrabold text-lg sm:text-xl text-white tracking-tight leading-snug">
                    "{diagnosticQuizQuestions[currentQuizQuestion].text}"
                  </h4>
                  <div className="flex gap-2 bg-neutral-950/50 border border-neutral-850 p-3 rounded-2xl text-[10px] text-neutral-400 font-mono">
                    <Info className="w-4 h-4 text-neutral-500 shrink-0 mt-0.5" />
                    <p>{diagnosticQuizQuestions[currentQuizQuestion].hint}</p>
                  </div>
                </div>

                {/* Multiple Answer Trigger Fields */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <button
                    onClick={() => {
                      handleAnswerQuiz(diagnosticQuizQuestions[currentQuizQuestion].id, 'no');
                      if (currentQuizQuestion < 11) {
                        setCurrentQuizQuestion(c => c + 1);
                      } else {
                        setQuizSubmitted(true);
                      }
                      trackUserBehavior("quiz_answer", "launch_quiz", `Q${currentQuizQuestion + 1} chosen: NO (High Risk)`);
                    }}
                    className={`border px-5 py-4 text-left rounded-2xl font-mono text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                      quizAnswers[diagnosticQuizQuestions[currentQuizQuestion].id] === 'no'
                        ? 'bg-red-950 text-white border-red-800'
                        : 'bg-[#030712] text-neutral-400 border-neutral-850 hover:border-neutral-750 hover:bg-neutral-900'
                    }`}
                  >
                    <span className="block text-red-500 text-[9px] mb-1">● UNSECURED / LOW CONFIDENCE</span>
                    Yes - Potential Exposure / Untested
                  </button>

                  <button
                    onClick={() => {
                      handleAnswerQuiz(diagnosticQuizQuestions[currentQuizQuestion].id, 'partial');
                      if (currentQuizQuestion < 11) {
                        setCurrentQuizQuestion(c => c + 1);
                      } else {
                        setQuizSubmitted(true);
                      }
                      trackUserBehavior("quiz_answer", "launch_quiz", `Q${currentQuizQuestion + 1} chosen: PARTIAL (Medium Risk)`);
                    }}
                    className={`border px-5 py-4 text-left rounded-2xl font-mono text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                      quizAnswers[diagnosticQuizQuestions[currentQuizQuestion].id] === 'partial'
                        ? 'bg-amber-950 text-white border-amber-800'
                        : 'bg-[#030712] text-neutral-400 border-neutral-850 hover:border-neutral-750 hover:bg-neutral-900'
                    }`}
                  >
                    <span className="block text-amber-500 text-[9px] mb-1">▲ PARTIAL COMPLIANCE</span>
                    Unsure / Under Development
                  </button>

                  <button
                    onClick={() => {
                      handleAnswerQuiz(diagnosticQuizQuestions[currentQuizQuestion].id, 'yes');
                      if (currentQuizQuestion < 11) {
                        setCurrentQuizQuestion(c => c + 1);
                      } else {
                        setQuizSubmitted(true);
                      }
                      trackUserBehavior("quiz_answer", "launch_quiz", `Q${currentQuizQuestion + 1} chosen: YES (Safe)`);
                    }}
                    className={`border px-5 py-4 text-left rounded-2xl font-mono text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                      quizAnswers[diagnosticQuizQuestions[currentQuizQuestion].id] === 'yes'
                        ? 'bg-emerald-950/50 text-white border-emerald-800'
                        : 'bg-[#030712] text-neutral-400 border-neutral-850 hover:border-neutral-750 hover:bg-neutral-900'
                    }`}
                  >
                    <span className="block text-emerald-400 text-[9px] mb-1">■ VERIFIED & FORTIFIED</span>
                    Tested & Cleared (No Leakage)
                  </button>
                </div>

                {/* Back / Next buttons */}
                <div className="flex items-center justify-between mt-8 border-t border-neutral-900 pt-6">
                  <button
                    disabled={currentQuizQuestion === 0}
                    onClick={() => setCurrentQuizQuestion(c => c - 1)}
                    className="font-mono text-[10px] tracking-wider uppercase font-extrabold text-neutral-500 hover:text-neutral-300 disabled:opacity-30 cursor-pointer"
                  >
                    ← Previous Control
                  </button>
                  <button
                    onClick={() => setQuizSubmitted(true)}
                    className="bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-white px-5 py-2.5 rounded-full font-mono text-[10px] tracking-widest font-black uppercase cursor-pointer"
                  >
                    Skip to Analysis Score →
                  </button>
                </div>
              </div>
            ) : (
              /* Diagnostic Results layout */
              <div className="space-y-8">
                <div className="bg-[#030712] border border-neutral-850 rounded-[2.5rem] p-6 md:p-8 text-center space-y-4">
                  <span className="font-mono text-[9px] text-[#ef4444] tracking-widest font-black uppercase">LAUNCH READINESS DISPATCH</span>
                  <h4 className="font-sans font-black text-4xl text-white tracking-tight leading-none">
                    Your System Score Is: <span className="text-[#ef4444]">{launchReadinessScore}%</span>
                  </h4>
                  <div className="max-w-md mx-auto">
                    {launchReadinessScore >= 80 ? (
                      <p className="text-xs text-emerald-400 font-mono">
                        [RATING: SECURE] Your codebase conforms to key criteria, however, automated agent scopes require permanent rule assertions to avoid deterioration.
                      </p>
                    ) : launchReadinessScore >= 50 ? (
                      <p className="text-xs text-amber-400 font-mono">
                        [RATING: AMBER RISK] Moderate structural gaps detected. Database validation parameters are flimsy; code revisions can overwrite database entries easily.
                      </p>
                    ) : (
                      <p className="text-xs text-red-500 font-mono">
                        [RATING: CRITICAL BLINDSPOT] High vulnerability to credentials scanning, infinite hooks loading, and SQL overrides. Immediate SHIPSAFE structural integration is highly recommended.
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <button
                      onClick={handleResetQuiz}
                      className="bg-neutral-900 hover:bg-neutral-800 border border-neutral-850 text-white font-mono text-[10px] tracking-widest font-black uppercase px-5 py-2.5 rounded-full cursor-pointer transition-all"
                    >
                      Reset Assessment
                    </button>
                    <button
                      onClick={() => {
                        // Scroll to pricing grid
                        document.getElementById('pricing-grid')?.scrollIntoView({ behavior: 'smooth' });
                        trackUserBehavior("cta_pricing_quiz", "pricing_interaction", `Clicked Pricing from Quiz results`);
                      }}
                      className="bg-[#ef4444] hover:bg-[#ef4444]/90 text-white font-mono text-[10px] tracking-widest font-black uppercase px-6 py-2.5 rounded-full cursor-pointer shadow-lg shadow-red-950/30 transition-all flex items-center gap-2"
                    >
                      Remediate All Vulnerabilities <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Recommendations grid based on user score */}
                <div>
                  <h5 className="font-mono text-[10px] text-neutral-500 tracking-widest font-bold uppercase mb-4">Detected Vulnerability Remediation Ledger</h5>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-neutral-900 border border-neutral-800/60 p-5 rounded-2xl space-y-2">
                      <div className="flex items-center gap-2 text-red-500 font-mono text-[10px] font-black uppercase">
                        <HeartCrack className="w-4 h-4" />
                        <span>Improper Session Verification</span>
                      </div>
                      <p className="text-[11px] text-neutral-400 font-mono">
                        Without an isolated server authentication pipeline, database reads inherit administrative sessions, allowing random clients to alter key databases.
                      </p>
                      <div className="text-[10px] text-neutral-300 font-mono bg-[#030712] p-2.5 rounded-xl border border-neutral-850 mt-2">
                        <span className="text-[#ef4444] font-bold">SHIPSAFE REMEDY</span>: Universal AGENTS.md rulesets lock the router structure and enforce verification sessions prior to execution.
                      </div>
                    </div>

                    <div className="bg-neutral-900 border border-neutral-800/60 p-5 rounded-2xl space-y-2">
                      <div className="flex items-center gap-2 text-yellow-500 font-mono text-[10px] font-black uppercase">
                        <ShieldAlert className="w-4 h-4" />
                        <span>Mock Loop Masquerading</span>
                      </div>
                      <p className="text-[11px] text-neutral-400 font-mono">
                        LLM coding agents frequently fabricate beautiful dummy inputs that look fully integrated in local previews but hide massive route leaks.
                      </p>
                      <div className="text-[10px] text-neutral-300 font-mono bg-[#030712] p-2.5 rounded-xl border border-neutral-850 mt-2">
                        <span className="text-[#ef4444] font-bold">SHIPSAFE REMEDY</span>: Section 4 of the Operating Manual provides strict 'Exception Strictness' instructions block to identify and eliminate mocks.
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: LIVE CODE SECURITY PREFLIGHT SCANNER */}
        {activeTab === 'preflight' && (
          <div className="bg-neutral-950 border border-neutral-850 rounded-[3.5rem] p-6 md:p-10 shadow-2xl max-w-4xl mx-auto">
            
            {/* Header section */}
            <div className="border-b border-neutral-900 pb-6 mb-6">
              <span className="font-mono text-[8px] text-[#ef4444] tracking-widest font-black uppercase">GEMINI SECURE CORELINK</span>
              <h3 className="font-sans font-black text-2xl tracking-tight text-white mt-1">AI Preflight Security Scanner</h3>
              <p className="text-[11px] font-mono text-neutral-400 mt-1 max-w-2xl leading-relaxed">
                Paste any configuration scripts, environment rules, database schemas, or routing codes below to execute a real-time security analysis via server-side Gemini 3.5 Flash.
              </p>
            </div>

            {/* Quick Loading Shortcuts */}
            <div className="flex items-center flex-wrap gap-2 mb-4">
              <span className="font-mono text-[10px] text-neutral-500 tracking-wider">LOAD SAMPLE VULNERABILITY:</span>
              <button 
                onClick={() => loadScanSample('env')}
                className="bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 hover:border-neutral-700 text-neutral-300 font-mono text-[9px] font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-lg cursor-pointer transition-all"
              >
                Exposed Secrets Token (.env)
              </button>
              <button 
                onClick={() => loadScanSample('rls')}
                className="bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 hover:border-neutral-700 text-neutral-300 font-mono text-[9px] font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-lg cursor-pointer transition-all"
              >
                Weak Session Logic (Routes)
              </button>
              <button 
                onClick={() => loadScanSample('useEffect')}
                className="bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 hover:border-neutral-700 text-neutral-300 font-mono text-[9px] font-bold uppercase tracking-wider px-3.5 py-1.5 rounded-lg cursor-pointer transition-all"
              >
                Infinite Render Loop
              </button>
            </div>

            {/* Code Textarea Area */}
            <div className="relative">
              <textarea
                value={codeToScan}
                onChange={(e) => setCodeToScan(e.target.value)}
                placeholder="Paste code snippet here... (e.g. your express endpoints, db schemas, or client hooks)"
                className="w-full h-64 bg-[#030712] border border-neutral-850 rounded-[2rem] p-6 text-xs text-neutral-200 font-mono focus:outline-none focus:border-[#ef4444] transition-colors resize-none placeholder-neutral-600"
              />
              {codeToScan && (
                <button
                  onClick={() => setCodeToScan('')}
                  className="absolute top-4 right-4 text-neutral-500 hover:text-white bg-neutral-905 p-1 rounded-full border border-neutral-800"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Trigger Button */}
            <div className="flex items-center justify-between mt-4">
              <span className="font-mono text-[9px] text-[#ef4444] tracking-widest font-black uppercase flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Isolated sandbox. Code remains confidential.</span>
              </span>
              <button
                disabled={isScanning || !codeToScan.trim()}
                onClick={handlePreflightScan}
                className="bg-[#ef4444] hover:bg-[#ef4444]/90 disabled:bg-neutral-900 disabled:opacity-40 text-white font-mono text-[10px] tracking-widest font-black uppercase px-6 py-3 rounded-full flex items-center gap-2 cursor-pointer shadow-lg shadow-red-950/20 transition-all"
              >
                {isScanning ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Analyzing Code Integrity...
                  </>
                ) : (
                  <>
                    <Terminal className="w-3.5 h-3.5" />
                    Execute Preflight Scan
                  </>
                )}
              </button>
            </div>

            {/* Output Scan Report Panel */}
            {scanError && (
              <div className="bg-red-950/25 border border-red-900 text-red-500 p-4 rounded-2xl mt-6 text-xs font-mono">
                {scanError}
              </div>
            )}

            <AnimatePresence>
              {scanResult && (
                <motion.div
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 30 }}
                  className="mt-8 border-t border-neutral-900 pt-8 space-y-6"
                >
                  <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-neutral-900/50 border border-neutral-850 p-6 rounded-[2.5rem]">
                    <div>
                      <span className="font-mono text-[8px] text-neutral-500 uppercase tracking-widest font-black">SCAN VERIFICATION SUCCESSFUL</span>
                      <h4 className="font-sans font-extrabold text-lg text-white mt-0.5">Vulnerability Integrity Assessment</h4>
                      <p className="text-[11px] text-neutral-400 font-mono mt-1 italic">{scanResult.summary}</p>
                    </div>
                    <div className="flex items-center gap-3 bg-neutral-950 p-4 rounded-2xl border border-neutral-800 shrink-0">
                      <span className="font-mono text-[10px] text-neutral-500 uppercase tracking-wider font-bold">Safety Index:</span>
                      <span className={`font-mono text-xl font-black ${
                        scanResult.score >= 85 ? 'text-emerald-400' :
                        scanResult.score >= 60 ? 'text-amber-400' : 'text-red-500'
                      }`}>
                        {scanResult.score}/100
                      </span>
                    </div>
                  </div>

                  {/* Risks Lists */}
                  <div className="space-y-4">
                    <span className="font-mono text-[10px] text-neutral-500 tracking-widest font-extrabold uppercase block">Vulnerability Audit Ledger ({scanResult.risks.length} incidents detected)</span>
                    <div className="grid grid-cols-1 gap-4">
                      {scanResult.risks.map((risk: any, i: number) => (
                        <div 
                          key={i} 
                          className="bg-neutral-900 border border-neutral-850 p-5 rounded-[2rem] flex flex-col sm:flex-row items-start gap-4"
                        >
                          <div className={`p-2.5 rounded-xl border shrink-0 ${
                            risk.severity === 'high' ? 'bg-red-950/50 text-red-500 border-red-900' :
                            risk.severity === 'medium' ? 'bg-amber-950/50 text-amber-500 border-amber-900' :
                            'bg-blue-950/50 text-blue-400 border-blue-900'
                          }`}>
                            <ShieldAlert className="w-5 h-5" />
                          </div>
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[10px] text-white tracking-wider font-extrabold uppercase bg-neutral-950 px-2.5 py-0.5 rounded-full border border-neutral-800">
                                {risk.area}
                              </span>
                              <span className="font-mono text-[9px] text-[#ef4444] tracking-widest font-black uppercase">
                                SEVERITY: {risk.severity}
                              </span>
                            </div>
                            <h5 className="font-sans font-extrabold text-[13px] text-white tracking-tight">Vulnerability: {risk.risk}</h5>
                            <p className="text-[11px] text-neutral-400 font-mono">Consequence: {risk.consequence}</p>
                            <div className="border-t border-neutral-850 pt-2.5 mt-2.5">
                              <span className="text-[9px] font-mono tracking-widest font-extrabold uppercase text-emerald-400 block">SHIPSAFE Remediator fix:</span>
                              <p className="text-[11px] text-neutral-300 font-sans mt-0.5 font-medium leading-relaxed">{risk.reremediation || risk.remediation}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Recommendations */}
                  <div className="bg-neutral-900/40 border border-neutral-850 p-6 rounded-[2rem] space-y-3">
                    <span className="font-mono text-[10px] text-neutral-400 tracking-widest font-extrabold uppercase block">Sequential Corrective Orders</span>
                    <ol className="space-y-2 list-decimal list-inside font-mono text-[11px] text-neutral-300 pl-2">
                      {scanResult.recommendations.map((rec: string, k: number) => (
                        <li key={k} className="leading-relaxed">{rec}</li>
                      ))}
                    </ol>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* TAB 3: THE INTERACTIVE BUNDLE ASSET VAULT */}
        {activeTab === 'vault' && (
          <div className="bg-neutral-950 border border-neutral-850 rounded-[3.5rem] p-6 md:p-10 shadow-2xl max-w-5xl mx-auto">
            
            {/* Split Vault Selector column */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* Left selectors lists */}
              <div className="lg:col-span-4 space-y-2">
                <span className="font-mono text-[8px] text-[#ef4444] tracking-widest font-black uppercase block pl-2">ACQUIRE ASSET GRID</span>
                <h4 className="font-sans font-black text-xl text-white tracking-tight leading-snug pl-2">8 Interactive Product Previews</h4>
                
                {[
                  "1. ShipSafe Operating Manual",
                  "2. Universal Coding directives",
                  "3. The 'Do Not Break' Protocol",
                  "4. Production Scorecard emulator",
                  "5. Core Security Checklist",
                  "6. Capstone Portfolio generator",
                  "7. Launch Page Block templates",
                  "8. Rollback Shell Simulator"
                ].map((label, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setActiveVaultAsset(idx);
                      trackUserBehavior("view_vault_preview", "bundle_assets", `Inspected asset preview tab #${idx + 1}`);
                    }}
                    className={`w-full text-left font-mono text-[11px] font-black uppercase py-3.5 px-4 rounded-xl border transition-all cursor-pointer block ${
                      activeVaultAsset === idx 
                        ? 'bg-red-950 text-[#ef4444] border-red-900 shadow-xl' 
                        : 'bg-[#030712] text-neutral-400 border-neutral-850 hover:bg-neutral-900 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Right preview detail panel */}
              <div className="lg:col-span-8 bg-[#0a0f1d]/50 border border-neutral-850 rounded-[2.5rem] p-6 md:p-8 space-y-6">
                
                {/* Product 1: Operating Manual chapters */}
                {activeVaultAsset === 0 && (
                  <div className="space-y-4">
                    <span className="font-mono text-[8px] text-[#ef4444] tracking-widest font-black uppercase">ASSET MANUAL CAPABILITY</span>
                    <h5 className="font-sans font-black text-xl text-white tracking-tight">The SHIPSAFE Operating Manual (PDF)</h5>
                    <p className="text-[11px] font-mono text-neutral-400 leading-relaxed">
                      Our complete, 10-chapter technical handbook details exact developer routines, branch checkpointing parameters, and security isolation steps. Click chapters below to view details:
                    </p>

                    <div className="space-y-2 max-h-72 overflow-y-auto pr-2 fancy-scrollbar">
                      {[
                        { title: "Chapter 1: The Illusion of Completion", desc: "Understanding why a 'working' preview isn't secure. Establishing strict defensive software paradigms before launching." },
                        { title: "Chapter 2: The Multi-Seat Agent Dilemma", desc: "How to isolate workspace environments, prevent agents from editing multiple systems concurrently, and capping token write volumes." },
                        { title: "Chapter 3: Row-Level Database Security", desc: "Developing bulletproof RLS policies in PostgreSQL and Supabase. Preventing cross-user data leakage and schema alterations." },
                        { title: "Chapter 4: The 'Anti-Mock' Directive", desc: "Surgical code configurations to eliminate hardcoded model fallbacks, ensuring all external communication is synchronous and authenticated." },
                        { title: "Chapter 5: Absolute Key Sequestration", desc: "Proxying all client-facing requests through secure Node backend middleware models, preventing API credentials scraping." },
                        { title: "Chapter 6: Infinite Loop Mitigation", desc: "Refactoring React useEffect dependencies onto primitive wrappers to prevent recursive token-draining queries." },
                        { title: "Chapter 7: Preflight Test Matrices", desc: "Enforcing isolated client-session audits from clean incognito profiles to identify caching authorization leaks." },
                        { title: "Chapter 8: Emergency Save Protocols", desc: "Branch quarantines, structural diff isolation commands, and fast rollbacks under high-stress deployment failures." }
                      ].map((ch, idx) => (
                        <details key={idx} className="bg-neutral-950 border border-neutral-850 rounded-xl p-3 cursor-pointer group">
                          <summary className="font-mono text-[10px] text-neutral-300 font-extrabold uppercase list-none flex items-center justify-between">
                            <span>{ch.title}</span>
                            <ChevronDown className="w-3.5 h-3.5 text-neutral-500 group-open:rotate-180 transition-transform" />
                          </summary>
                          <p className="text-[11px] text-neutral-400 font-sans mt-2 pl-1 leading-relaxed font-medium">
                            {ch.desc}
                          </p>
                        </details>
                      ))}
                    </div>
                  </div>
                )}

                {/* Product 2: Universal Coding instructions code tabs */}
                {activeVaultAsset === 1 && (
                  <div className="space-y-4">
                    <span className="font-mono text-[8px] text-[#ef4444] tracking-widest font-black uppercase">SYSTEM FILES TEMPLATES</span>
                    <h5 className="font-sans font-black text-xl text-white tracking-tight">Universal AI Coding Instructions Directives</h5>
                    <p className="text-[11px] font-mono text-neutral-400 leading-relaxed">
                      Deploy these pre-constructed files directly at your project's root folder. They program Cursor, Claude Code, and Gemini models to respect system safety limits.
                    </p>

                    {/* Directives Tab Selector */}
                    <div className="flex border-b border-neutral-800 scrollbar-none overflow-x-auto whitespace-nowrap">
                      {['agents', 'claude', 'gemini', 'cursorrules', 'context'].map((tab) => (
                        <button
                          key={tab}
                          onClick={() => setActiveDirectiveTab(tab as any)}
                          className={`font-mono text-[9px] uppercase tracking-wider font-extrabold px-4 py-2 hover:text-white transition-colors cursor-pointer ${
                            activeDirectiveTab === tab ? 'border-b-2 border-[#ef4444] text-[#ef4444]' : 'text-neutral-500'
                          }`}
                        >
                          {tab === 'cursorrules' ? '.cursorrules' : `${tab.toUpperCase()}.md`}
                        </button>
                      ))}
                    </div>

                    <div className="relative">
                      <pre className="bg-[#030712] border border-neutral-850 p-4 rounded-xl text-[9px] font-mono text-neutral-300 overflow-x-auto max-h-56">
                        {codeDirectives[activeDirectiveTab]}
                      </pre>
                      <button
                        onClick={handleCopyDirectives}
                        className="absolute bottom-3 right-3 bg-red-950 hover:bg-red-900 border border-red-800 text-white font-mono text-[9px] px-3 py-1 rounded-full flex items-center gap-1.5 cursor-pointer transition-colors"
                      >
                        {copiedDirective ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            Copied Directive
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            Copy Directives
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Product 3: The 'Do Not Break' Protocol copyable block */}
                {activeVaultAsset === 2 && (
                  <div className="space-y-4">
                    <span className="font-mono text-[8px] text-[#ef4444] tracking-widest font-black uppercase">MITIGATION SHIELD</span>
                    <h5 className="font-sans font-black text-xl text-white tracking-tight">The "Do Not Break My App" Protocol</h5>
                    <p className="text-[11px] font-mono text-neutral-400 leading-relaxed font-semibold">
                      Paste this explicit prompt before letting any developer agent execute a massive multi-file coding task. This acts as a circuit breaker.
                    </p>

                    <div className="bg-[#ef4444]/5 border border-[#ef4444]/20 p-5 rounded-2xl space-y-3">
                      <p className="text-[11px] font-sans italic text-neutral-300 leading-relaxed font-bold">
                        "CRITICAL BOUNDARY ASSURANCE VERIFIED: You are starting a complex edit run on active software. Prior to changing directories, run a full git backup. You are strictly forbidden from consolidating logic into App.tsx to bypass bundle modularity limits. If any compilation or linting error triggers post-write, roll back that specific chunk instantly. Do not invent simulated integrations."
                      </p>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(`CRITICAL BOUNDARY ASSURANCE VERIFIED: You are starting a complex edit run on active software...`);
                          alert("Circuit-breaker protocol copied successfully.");
                        }}
                        className="bg-black hover:bg-neutral-900 border border-neutral-800 text-white font-mono text-[10px] tracking-widest uppercase font-black px-4 py-2 rounded-full cursor-pointer transition-colors"
                      >
                        Copy Protocol Prompt
                      </button>
                    </div>
                  </div>
                )}

                {/* Product 4: Spreadsheet Dashboard Emulator */}
                {activeVaultAsset === 3 && (
                  <div className="space-y-4">
                    <span className="font-mono text-[8px] text-[#ef4444] tracking-widest font-black uppercase">ASSESSMENT MATRIX</span>
                    <h5 className="font-sans font-black text-xl text-white tracking-tight font-black uppercase">Production Launch Scorecard Emulator</h5>
                    <p className="text-[11px] font-mono text-neutral-400 leading-relaxed">
                      Toggle controls on our interactive spreadsheet. Demanding complete compliance before authorizing production push reduces launch errors to 0%.
                    </p>

                    <div className="bg-neutral-950 border border-neutral-850 rounded-2xl overflow-hidden text-[9px] font-mono text-neutral-300">
                      <div className="grid grid-cols-12 bg-[#030712] border-b border-neutral-850 px-3 py-2 text-neutral-500 font-bold">
                        <div className="col-span-3">CATEGORY</div>
                        <div className="col-span-6">COMPLIANCE CRITERION REVIEW</div>
                        <div className="col-span-3 text-right">STATUS CONTROL</div>
                      </div>
                      <div className="divide-y divide-neutral-900 max-h-48 overflow-y-auto">
                        {scorecardRows.map((row, i) => (
                          <div key={i} className="grid grid-cols-12 px-3 py-2.5 items-center hover:bg-neutral-900/50">
                            <div className="col-span-3 text-neutral-400">{row.category.toUpperCase()}</div>
                            <div className="col-span-6">{row.label}</div>
                            <div className="col-span-3 text-right">
                              <button
                                onClick={() => toggleScorecardRow(i)}
                                className={`px-2.5 py-1 rounded text-[8px] font-extrabold uppercase cursor-pointer ${
                                  row.ok ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-900' : 'bg-red-950/50 text-red-500 border border-red-900'
                                }`}
                              >
                                {row.ok ? '√ CLEAR' : 'X UNSAFE'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="bg-[#030712] border-t border-neutral-850 px-4 py-3 flex items-center justify-between text-neutral-400">
                        <span>ESTIMATED SYSTEM READINESS SCORE:</span>
                        <span className={`font-mono text-xs font-black ${
                          spreadsheetScore >= 80 ? 'text-emerald-400' :
                          spreadsheetScore >= 55 ? 'text-amber-400' : 'text-red-500'
                        }`}>
                          {spreadsheetScore}%
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Product 5: Essential Security Checklist */}
                {activeVaultAsset === 4 && (
                  <div className="space-y-4">
                    <span className="font-mono text-[8px] text-[#ef4444] tracking-widest font-black uppercase">SECURITY TIMELINE</span>
                    <h5 className="font-sans font-black text-xl text-white tracking-tight">Defensive Security Preflight Accordion</h5>
                    <p className="text-[11px] font-mono text-neutral-400 leading-relaxed font-normal">
                      The core validation procedures required to establish authentic corporate compliance records pre-launch:
                    </p>

                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1 fancy-scrollbar">
                      {[
                        "Verify private keys are absent from client bundle payloads",
                        "Audit express endpoints for session tokens verification",
                        "Sanitize rich inputs and image-upload arrays for command injection",
                        "Test multi-user isolation on clean incognito browser caches",
                        "Enforce rate-limit shields on pricing checkout backend routers"
                      ].map((item, idx) => (
                        <div key={idx} className="bg-neutral-950 border border-neutral-850 p-2.5 rounded-xl flex items-center gap-3">
                          <span className="w-5 h-5 rounded-full bg-red-950 flex items-center justify-center border border-red-900 text-[#ef4444] font-mono text-[10px] font-black shrink-0">
                            {idx + 1}
                          </span>
                          <span className="font-mono text-[11px] text-neutral-200">{item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Product 6: Capstone portfolio pack */}
                {activeVaultAsset === 5 && (
                  <div className="space-y-4 animate-fadeIn">
                    <span className="font-mono text-[8px] text-[#ef4444] tracking-widest font-black uppercase">PORTFOLIO ACCELERATOR</span>
                    <h5 className="font-sans font-black text-xl text-white tracking-tight">The Capstone-to-Portfolio presentation Pack</h5>
                    <p className="text-[11px] font-mono text-neutral-400 leading-relaxed">
                      Select your build category in our dropdown below to instantly compile highly polished, recruiter-ready engineering explanations.
                    </p>

                    <div className="flex gap-2">
                      <select
                        value={portfolioTheme}
                        onChange={(e) => setPortfolioTheme(e.target.value)}
                        className="bg-[#030712] border border-neutral-800 rounded-xl px-4 py-2 font-mono text-[10px] uppercase text-white tracking-wider outline-none cursor-pointer flex-1"
                      >
                        <option value="fullstack">Agentic Full-stack Database SaaS</option>
                        <option value="analytics">Interactive AI Analytics dashboard</option>
                        <option value="chatbot">Concierge Chatbot with Strict inputs</option>
                      </select>
                      <button
                        onClick={handleGeneratePortfolioText}
                        className="bg-[#ef4444] hover:bg-[#ef4444]/90 text-white font-mono text-[10px] font-black uppercase px-4 py-2 rounded-xl cursor-pointer transition-all"
                      >
                        Generate Showcase Card
                      </button>
                    </div>

                    <AnimatePresence>
                      {portfolioGenerated && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.98 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0 }}
                          className="bg-neutral-950 border border-neutral-850 p-4 rounded-xl text-[10px] font-mono text-neutral-300 space-y-2 max-h-40 overflow-y-auto"
                        >
                          <p className="text-white font-extrabold uppercase text-[#ef4444]">SHOWCASE SUMMARY CARD:</p>
                          <p><span className="text-neutral-500 uppercase">TITLE   :</span> {portfolioGenerated.title}</p>
                          <p><span className="text-neutral-500 uppercase">STACK   :</span> {portfolioGenerated.tech}</p>
                          <p><span className="text-neutral-500 uppercase">ELEVATOR:</span> {portfolioGenerated.elevator}</p>
                          <p><span className="text-neutral-500 uppercase">CHALLENGE RESOLVED:</span> {portfolioGenerated.challenge}</p>
                          <p className="text-emerald-400 font-extrabold">STATUS: {portfolioGenerated.checkpoint}</p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                {/* Product 7: Launch Page Builder */}
                {activeVaultAsset === 6 && (
                  <div className="space-y-4">
                    <span className="font-mono text-[8px] text-[#ef4444] tracking-widest font-black uppercase">LAUNCH PAGE TEMPLATES</span>
                    <h5 className="font-sans font-black text-xl text-white tracking-tight">High-Converting Launch Page templates</h5>
                    <p className="text-[11px] font-mono text-neutral-400 leading-relaxed font-semibold">
                      Copy structural framework blocks to launch your own technical offer with absolute authority:
                    </p>

                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1 fancy-scrollbar">
                      {[
                        { title: "The Problem Headline Hook", text: "Are you still letting unverified code modifications go live?" },
                        { title: "The Solution Statement Card", text: "We enforce structural preflight checks, isolated backend proxy routers, and dual-agent reviews." },
                        { title: "The Secure Trust Guarantee Panel", text: "If any component fractures inside production, restore stable baselines instantly using emergency command protocols." }
                      ].map((blk, idx) => (
                        <div key={idx} className="bg-neutral-950 border border-[#030712] p-3 rounded-xl">
                          <span className="font-mono text-[8px] text-neutral-500 uppercase tracking-widest block font-extrabold">{blk.title}</span>
                          <p className="text-[11px] font-sans text-neutral-200 mt-1 italic leading-normal">"{blk.text}"</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Product 8: Rollback simulator */}
                {activeVaultAsset === 7 && (
                  <div className="space-y-4">
                    <span className="font-mono text-[8px] text-[#ef4444] tracking-widest font-black uppercase">TERMINAL SHELL ENVIRONMENT</span>
                    <h5 className="font-sans font-black text-xl text-white tracking-tight">Interactive Emergency Rollback Simulator</h5>
                    <p className="text-[11px] font-mono text-neutral-400 leading-relaxed">
                      A visual timeline showing recovery-terminal commands to revert unverified recursive modifications instantly. Click to execute:
                    </p>

                    {/* Shell Screen */}
                    <div className="bg-[#030712] border border-neutral-850 rounded-2xl p-4 font-mono text-[10px] text-neutral-300">
                      <div className="flex items-center gap-2 text-neutral-600 border-b border-neutral-900 pb-2 mb-3">
                        <Terminal className="w-4 h-4 text-[#ef4444]" />
                        <span>SSH-RECOVERY-SHELL: ~/workspace</span>
                      </div>
                      
                      <div className="space-y-2">
                        {recoveryShellCommands.slice(0, recoveryCommandIndex + 1).map((sh, idx) => (
                          <div key={idx} className="animate-pulse">
                            <p className="text-white font-extrabold"><span className="text-[#ef4444]">$</span> {sh.cmd}</p>
                            <p className="text-neutral-500 pl-4">→ {sh.desc}</p>
                          </div>
                        ))}
                      </div>

                      {recoveryCommandIndex < 5 ? (
                        <button
                          onClick={() => {
                            setRecoveryCommandIndex(c => c + 1);
                            trackUserBehavior("run_terminal_command", "shell_sandbox", `Executed terminal command #${recoveryCommandIndex + 2}`);
                          }}
                          className="mt-4 bg-red-950 border border-red-800 text-white font-mono text-[8px] uppercase tracking-widest font-extrabold px-3 py-1.5 rounded-lg cursor-pointer"
                        >
                          Run Next Command Segment »
                        </button>
                      ) : (
                        <div className="mt-4 text-emerald-400 font-extrabold flex items-center gap-1.5 uppercase text-[9px]">
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Stable Baseline Restored Successfully.</span>
                          <button
                            onClick={() => setRecoveryCommandIndex(0)}
                            className="text-neutral-500 font-mono text-[8px] underline ml-3 capitalize"
                          >
                            Restart simulation
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

              </div>
            </div>
            
          </div>
        )}

        {/* TAB 4: PRICING & PAYMENT BUNDLES */}
        {activeTab === 'pricing' && (
          <div id="pricing-grid" className="scroll-mt-12 space-y-12">
            
            {/* Headline Section */}
            <div className="text-center max-w-2xl mx-auto space-y-4">
              <span className="font-mono text-[8px] text-[#ef4444] tracking-widest font-black uppercase">CHOOSE YOUR SHIELD</span>
              <h3 className="font-sans font-black text-2xl tracking-tight text-white leading-none">Instant Handover Security Downloads</h3>
              <p className="text-xs text-neutral-400 font-mono">
                Become a founding member of the SHIPSAFE community. Pre-flight files protect early applications immediately after secure invoice clearance.
              </p>
            </div>

            {/* Product listings block */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
              {products.map((product) => (
                <div 
                  key={product.id}
                  className={`bg-neutral-950 border rounded-[3.5rem] p-6 flex flex-col justify-between hover:border-neutral-700 transition-all shadow-2xl relative overflow-hidden ${
                    product.id === 'shipsafe_commercial' ? 'border-[#ef4444]' : 'border-neutral-850'
                  }`}
                >
                  {product.id === 'shipsafe_commercial' && (
                    <div className="absolute top-4 right-4 bg-[#ef4444] text-white font-mono text-[8px] font-black uppercase px-3 py-1 rounded-full tracking-widest">
                      FOUNDER CHOICE
                    </div>
                  )}

                  <div className="space-y-6">
                    <span className="font-mono text-[8px] text-neutral-500 tracking-widest font-black uppercase">
                      {product.category || "EDITION"}
                    </span>
                    <div>
                      <h4 className="font-sans font-black text-lg text-white leading-tight uppercase">
                        {product.name}
                      </h4>
                      <p className="text-[11px] font-mono text-neutral-400 mt-2 leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    <div className="flex items-baseline gap-2">
                      <span className="font-sans font-black text-2xl text-white">
                        US${product.price ? product.price.toFixed(2) : '39.00'}
                      </span>
                      <span className="font-mono text-[10px] text-[#ef4444] line-through font-bold">
                        {product.id === 'shipsafe_solo' ? 'US$59.00' : product.id === 'shipsafe_commercial' ? 'US$179.00' : 'US$299.00'}
                      </span>
                      <span className="font-mono text-[9px] text-neutral-500 uppercase tracking-widest font-black">
                        FOUNDING DISPATCH
                      </span>
                    </div>

                    {/* Features list */}
                    <div className="space-y-2 border-t border-neutral-900 pt-6">
                      <span className="font-mono text-[8px] text-neutral-500 tracking-widest font-extrabold uppercase block">SPECIFICATIONS INCLUDED:</span>
                      <ul className="space-y-2 text-[10px] font-mono text-neutral-300">
                        {product.features?.map((ft, j) => (
                          <li key={j} className="flex items-start gap-2 leading-tight">
                            <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{ft}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      addToCart(product);
                      setIsCartOpen(true);
                    }}
                    className={`mt-8 w-full font-mono text-[10px] tracking-widest font-black uppercase py-3.5 rounded-full cursor-pointer transition-colors ${
                      product.id === 'shipsafe_commercial' 
                        ? 'bg-[#ef4444] hover:bg-[#ef4444]/90 text-white' 
                        : 'bg-neutral-900 hover:bg-neutral-850 text-neutral-300 border border-neutral-800'
                    }`}
                  >
                    DEPLOY LICENSE IN CART
                  </button>
                </div>
              ))}
            </div>

            {/* Simulated Case Studies */}
            <div className="max-w-4xl mx-auto bg-neutral-950 border border-neutral-850 rounded-[3rem] p-6 md:p-8 space-y-6">
              <span className="font-mono text-[8px] text-neutral-500 tracking-widest font-black uppercase block text-center">TECHNICAL INCIDENT REGISTER</span>
              <h4 className="font-sans font-black text-lg text-white tracking-tight uppercase block text-center">Fictionalized Failure Case Logs compiled near developer cohorts</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-neutral-900/40 p-4 rounded-xl border border-neutral-850 space-y-2 text-[10px] font-mono">
                  <span className="text-[#ef4444] font-bold">1. RECURSIVE CLIENT DATABASE LOOPS</span>
                  <p className="text-neutral-400 leading-normal">
                    An un-sanitized layout hook running an un-memoized client-side fetch dependency can execute tens of thousands of continuous database queries on mounting, reaching rate limits and consuming active database quotas.
                  </p>
                </div>
                <div className="bg-neutral-900/40 p-4 rounded-xl border border-neutral-850 space-y-2 text-[10px] font-mono">
                  <span className="text-[#ef4444] font-bold">2. EXPOSED ENDPOINT CREDENTIALS</span>
                  <p className="text-neutral-400 leading-normal">
                    Publishing a client codebase bundle with exposed private environment variables on public source repositories allows automated crawlers to intercept active API secret keys within moments of ingestion.
                  </p>
                </div>
                <div className="bg-neutral-900/40 p-4 rounded-xl border border-neutral-850 space-y-2 text-[10px] font-mono">
                  <span className="text-[#ef4444] font-bold">3. UNVERIFIED GENERATIVE FALLBACKS</span>
                  <p className="text-neutral-400 leading-normal">
                    During transient connection bottlenecks, AI model fallbacks can synthesize highly realistic mock objects that simulate active payment endpoints without executing or verifying genuine transaction records.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: SECURE ORDER HISTORY / ACQUIRED ASSETS */}
        {activeTab === 'history' && (
          <div className="bg-neutral-950 border border-neutral-850 rounded-[3.5rem] p-6 md:p-10 shadow-2xl max-w-4xl mx-auto space-y-6">
            <div className="border-b border-neutral-900 pb-4">
              <span className="font-mono text-[8px] text-[#ef4444] tracking-widest font-black uppercase">ACQUIRED INTEL REGISTRIES</span>
              <h3 className="font-sans font-black text-2xl tracking-tight text-white mt-1">My Secure Launch Checkpoint Assets</h3>
              <p className="text-xs text-neutral-400 font-mono">
                Verify license tokens and download assets compiled under your purchase hash:
              </p>
            </div>

            {activePurchases.length === 0 ? (
              <div className="text-center py-12 text-neutral-500 font-mono text-xs">
                No purchases found on this browser. Deploy any license package in pricing to download.
              </div>
            ) : (
              <div className="space-y-6">
                {activePurchases.map((purchase) => (
                  <div key={purchase.id} className="bg-[#030712] border border-neutral-850 p-6 rounded-[2.5rem] space-y-4">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-neutral-900 pb-4 gap-2">
                      <div>
                        <span className="font-mono text-[10px] text-neutral-400 uppercase tracking-widest font-black">VESSEL TOKEN: {purchase.id}</span>
                        <p className="text-[10px] text-neutral-500 font-mono">Assigned destination: {purchase.buyerEmail}</p>
                      </div>
                      <button
                        onClick={() => handleDownloadPDFReceipt(purchase)}
                        className="bg-[#ef4444] hover:bg-[#ef4444]/90 text-white font-mono text-[9px] font-black uppercase tracking-widest px-4 py-2 rounded-full cursor-pointer flex items-center gap-1.5 transition-all"
                      >
                        <Award className="w-3.5 h-3.5" />
                        Download Receipt PDF
                      </button>
                    </div>

                    <div className="space-y-3">
                      <span className="font-mono text-[8px] text-neutral-500 tracking-widest font-extrabold uppercase block">DISPATCHABLE ARCHIVE CONTENTS:</span>
                      {purchase.items.map((item, j) => (
                        <div key={j} className="flex flex-col sm:flex-row sm:items-center justify-between bg-neutral-900/50 border border-neutral-850 px-4 py-3.5 rounded-xl gap-2 font-mono text-xs">
                          <div className="flex items-center gap-2">
                            <FileCode className="w-4 h-4 text-emerald-400 shrink-0" />
                            <div>
                              <span className="font-bold text-white uppercase block">{item.productName}</span>
                              <span className="text-[9px] text-[#ef4444] uppercase tracking-wider block font-bold">SHA-256 LICENSE: CLEAR</span>
                            </div>
                          </div>
                          <button
                            onClick={() => handleDownloadDigitalFile(item.productId, purchase.id)}
                            className="bg-black hover:bg-neutral-850 text-white border border-neutral-800 text-[10px] uppercase font-bold tracking-wider px-3.5 py-1.5 rounded-full flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Download className="w-3.5 h-3.5 shrink-0" />
                            Download Master Packages
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </main>

      {/* Cart Drawer */}
      <AnimatePresence>
        {isCartOpen && (
          <div className="fixed inset-0 z-50 overflow-hidden text-black font-sans">
            <div 
              className="absolute inset-0 bg-black/60 transition-opacity backdrop-blur-sm"
              onClick={() => setIsCartOpen(false)}
            />
            
            <div className="absolute inset-y-0 right-0 max-w-full flex">
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 220 }}
                className="w-screen max-w-md bg-white border-l border-neutral-200 h-full flex flex-col justify-between p-6 shadow-2xl"
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-neutral-100 pb-4">
                  <div className="flex items-center gap-2 text-black">
                    <ShieldCheck className="w-5 h-5 text-red-600 shrink-0" />
                    <div>
                      <h3 className="font-sans font-black text-xs tracking-widest uppercase text-black leading-none block">ASSESSMENT CART</h3>
                      <span className="font-mono text-[8px] text-[#737373] tracking-widest uppercase block mt-1 font-extrabold">SECURE HANDOVER ACCOUNTS</span>
                    </div>
                  </div>
                  <button 
                    onClick={() => setIsCartOpen(false)}
                    className="p-1 px-2 border border-neutral-200 text-neutral-500 hover:text-black hover:border-black rounded-lg text-xs font-mono uppercase font-black cursor-pointer"
                  >
                    Close
                  </button>
                </div>

                {/* Items lists */}
                <div className="flex-1 overflow-y-auto py-6 space-y-4 fancy-scrollbar">
                  {cart.length === 0 ? (
                    <div className="text-center py-20 font-mono text-xs text-neutral-500">
                      Vessel cart is empty. Deploy secure licences from our pricing grids to proceed.
                    </div>
                  ) : (
                    cart.map((item) => (
                      <div key={item.product.id} className="flex gap-4 border border-neutral-100 p-4 rounded-3xl relative">
                        <button
                          onClick={() => removeFromCart(item.product.id)}
                          className="absolute top-3 right-3 text-neutral-400 hover:text-black cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <div className="flex-1 space-y-1">
                          <span className="font-mono text-[8px] text-red-600 tracking-wider uppercase font-black block">
                            {item.product.category || "EDITION"}
                          </span>
                          <h4 className="font-sans font-extrabold text-[12px] text-black uppercase leading-tight">
                            {item.product.name}
                          </h4>
                          <div className="flex items-center justify-between font-mono text-xs pt-2">
                            <span className="text-[#a3a3a3] font-bold">Qty: {item.quantity}</span>
                            <span className="text-black font-black">US${(item.product.price * item.quantity).toFixed(2)}</span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Bottom billing block */}
                {cart.length > 0 && (
                  <div className="border-t border-neutral-100 pt-4 space-y-4">
                    
                    {/* Discount Input */}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="DISCOUNT_CODE"
                        value={discountCode}
                        onChange={(e) => setDiscountCode(e.target.value)}
                        className="bg-neutral-50 hover:bg-neutral-100 focus:bg-white border border-neutral-200 focus:border-black rounded-xl px-4 py-2.5 font-mono text-xs text-black flex-1 uppercase tracking-wider outline-none transition-all placeholder:text-neutral-400"
                      />
                      <button
                        onClick={applyPromotionCode}
                        className="bg-black hover:bg-neutral-800 text-white font-mono text-[10px] tracking-widest font-black uppercase px-4 py-2.5 rounded-xl cursor-pointer transition-colors shrink-0"
                      >
                        Apply
                      </button>
                    </div>

                    {promoError && (
                      <p className="text-[10px] text-red-600 font-mono pl-1 font-bold">
                        {promoError}
                      </p>
                    )}

                    {appliedDiscount && (
                      <p className="text-[10px] text-emerald-600 font-mono pl-1 font-semibold flex items-center gap-1 uppercase">
                        ✓ Voucher code applied: '{appliedDiscount.code}' (-{appliedDiscount.percent}% discount)
                      </p>
                    )}

                    {/* Calculated Prices details */}
                    <div className="bg-neutral-50 border border-neutral-100 p-4 rounded-3xl space-y-2 text-xs font-mono text-[#737373]">
                      <div className="flex items-center justify-between">
                        <span>Items Subtotal:</span>
                        <span className="text-black font-bold">US${getCartTotals().subtotal.toFixed(2)}</span>
                      </div>
                      {appliedDiscount && (
                        <div className="flex items-center justify-between text-emerald-600">
                          <span>Voucher Discount ({appliedDiscount.percent}%):</span>
                          <span className="font-extrabold">-US${getCartTotals().discountAmount.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between font-sans text-xs pt-1 border-t border-neutral-200 text-black font-black">
                        <span>TOTAL ASSESSED CHARGE:</span>
                        <span className="text-red-700">US${getCartTotals().total.toFixed(2)}</span>
                      </div>
                    </div>

                    {/* Simple Secure Billing Form */}
                    <form onSubmit={handleProcessCheckout} className="space-y-2 pt-2 border-t border-neutral-150">
                      <span className="font-mono text-[8px] text-neutral-500 tracking-widest uppercase font-extrabold block">Buyer Credentials</span>
                      <input
                        required
                        type="text"
                        placeholder="John Doe"
                        value={checkoutForm.name}
                        onChange={(e) => setCheckoutForm({ ...checkoutForm, name: e.target.value })}
                        className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 font-sans text-[11px] text-black focus:outline-none focus:border-black placeholder-neutral-400 transition"
                      />
                      <input
                        required
                        type="email"
                        placeholder="builder@app.com"
                        value={checkoutForm.email}
                        onChange={(e) => setCheckoutForm({ ...checkoutForm, email: e.target.value })}
                        className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2.5 font-sans text-[11px] text-black focus:outline-none focus:border-black placeholder-neutral-400 transition"
                      />

                      <button
                        type="submit"
                        disabled={isCheckouting}
                        className="w-full bg-black hover:bg-neutral-800 disabled:bg-neutral-400 text-white font-mono text-[10px] tracking-widest font-black uppercase py-4 rounded-full cursor-pointer flex items-center justify-center gap-2 shadow-xl shadow-black/15 transition-all"
                      >
                        {isCheckouting ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            Authenticating Payment Gateway...
                          </>
                        ) : (
                          <>
                            <CreditCard className="w-4 h-4" />
                            Authorize Secure Checkout
                          </>
                        )}
                      </button>
                    </form>

                  </div>
                )}
              </motion.div>
            </div>

          </div>
        )}
      </AnimatePresence>

      {/* Success checkout Popdown notification modal */}
      <AnimatePresence>
        {lastOrderDetails && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-[#0c1222] border border-neutral-800 max-w-lg w-full rounded-[3rem] p-6 md:p-8 text-center space-y-6 text-white shadow-2xl relative"
            >
              <div className="w-14 h-14 bg-emerald-950/50 text-emerald-400 rounded-full flex items-center justify-center border border-emerald-900 mx-auto animate-bounce mb-2">
                <ShieldCheck className="w-8 h-8" />
              </div>
              
              <div className="space-y-2">
                <span className="font-mono text-[8px] text-[#ef4444] tracking-widest font-black uppercase block">ASSURANCE DISPATCH SUCCESSFUL</span>
                <h3 className="font-sans font-black text-2xl tracking-tight leading-none text-white">Invoice Authorization Cleared</h3>
                <p className="text-xs text-neutral-400 font-mono">
                  Order Hash ID: <span className="font-bold text-white">{lastOrderDetails.id}</span>
                </p>
                <p className="text-[11px] text-neutral-400 font-sans max-w-sm mx-auto leading-normal">
                  Your SHIPSAFE files are ready to deploy. We have sent the invoice receipts and backup links to your registered vessel target: <span className="font-extrabold text-white">{lastOrderDetails.buyerEmail}</span>
                </p>
              </div>

              {/* Direct Instant Action Downloads */}
              <div className="space-y-2 bg-[#030712] border border-neutral-850 p-4 rounded-2xl">
                <span className="font-mono text-[9px] text-[#ef4444] tracking-widest uppercase font-black block mb-2 text-left pl-1">Instant Package Dispatches:</span>
                {lastOrderDetails.items.map((item: any) => (
                  <button
                    key={item.productId}
                    onClick={() => handleDownloadDigitalFile(item.productId, lastOrderDetails.id)}
                    className="w-full flex items-center justify-between text-left font-mono text-[10px] font-bold text-white hover:text-emerald-400 bg-neutral-950 hover:bg-neutral-900 border border-neutral-850 hover:border-neutral-750 px-4 py-2.5 rounded-xl cursor-pointer transition-all"
                  >
                    <span>{item.productName.toUpperCase()}</span>
                    <span className="flex items-center gap-1 text-[9px] uppercase font-black group-hover:underline">
                      <Download className="w-3.5 h-3.5" />
                      Get Archive
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-2 justify-center pt-2">
                <button
                  onClick={() => handleDownloadPDFReceipt(lastOrderDetails)}
                  className="w-full sm:w-auto bg-neutral-900 hover:bg-neutral-850 border border-neutral-800 text-white font-mono text-[9px] font-black uppercase tracking-widest px-5 py-3 rounded-full cursor-pointer transition-colors"
                >
                  Download PDF Receipt
                </button>
                <button
                  onClick={() => {
                    setLastOrderDetails(null);
                    setActiveTab('history');
                  }}
                  className="w-full sm:w-auto bg-[#ef4444] hover:bg-[#ef4444]/90 text-white font-mono text-[9px] font-black uppercase tracking-widest px-6 py-3 rounded-full cursor-pointer transition-colors"
                >
                  View My Accounts Vault »
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Real Footer elements */}
      <footer className="max-w-7xl w-full mx-auto px-6 border-t border-neutral-900 mt-24 pt-10 text-center space-y-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-display font-black text-xs text-white uppercase tracking-widest">
            <ShieldCheck className="w-4 h-4 text-[#ef4444]" />
            <span>SHIPSAFE AI • EXPERT SYSTEMS COHORT</span>
          </div>
          <div className="flex items-center gap-4 text-[10px] font-mono text-neutral-500 uppercase tracking-widest font-bold">
            <span className="hover:text-white transition-colors cursor-pointer">Security Protocol</span>
            <span className="hover:text-white transition-colors cursor-pointer">Privacy Matrix</span>
            <span className="hover:text-white transition-colors cursor-pointer">Developer Grant</span>
          </div>
        </div>
        <p className="text-[10px] text-neutral-600 font-mono leading-relaxed max-w-3xl mx-auto">
          Disclaimer: SHIPSAFE AI is an independent software preflight verification initiative. Launch Readiness Scores represent code-audit simulations and configuration best-practices mapping. No legal advice or infinite-liability guarantees are generated. All pricing checkout values are simulated developer invoice receipts.
        </p>
      </footer>

    </div>
  );
}
