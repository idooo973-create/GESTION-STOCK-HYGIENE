import { useState, useEffect, useRef } from "react";

const DEFAULT_PRODUCTS = [
  { id: 1, name: "Chlore granulé", unit: "kg", barcode: "3701234560001", category: "Désinfection", seuil: 10, stockInit: 25, fournisseur: "Solenis", reference: "CHG-001" },
  { id: 2, name: "Chlore liquide (bidon 20L)", unit: "bidon", barcode: "3701234560002", category: "Désinfection", seuil: 3, stockInit: 5, fournisseur: "Solenis", reference: "CHL-002" },
  { id: 3, name: "pH+ (élévateur)", unit: "kg", barcode: "3701234560003", category: "Équilibre pH", seuil: 5, stockInit: 3, fournisseur: "Brenntag", reference: "PHp-003" },
  { id: 4, name: "pH- (réducteur)", unit: "kg", barcode: "3701234560004", category: "Équilibre pH", seuil: 5, stockInit: 12, fournisseur: "Brenntag", reference: "PHm-004" },
  { id: 5, name: "Floculant liquide", unit: "L", barcode: "3701234560005", category: "Filtration", seuil: 4, stockInit: 8, fournisseur: "ProChimio", reference: "FLO-005" },
  { id: 6, name: "Anti-algues", unit: "L", barcode: "3701234560006", category: "Désinfection", seuil: 3, stockInit: 2, fournisseur: "Aquachim", reference: "ALG-006" },
  { id: 7, name: "Acide chlorhydrique", unit: "L", barcode: "3701234560007", category: "Équilibre pH", seuil: 10, stockInit: 18, fournisseur: "Brenntag", reference: "ACH-007" },
  { id: 8, name: "Désinfectant surfaces", unit: "bidon", barcode: "3701234560008", category: "Nettoyage", seuil: 2, stockInit: 1, fournisseur: "ProChimio", reference: "DES-008" },
  { id: 9, name: "Détartrant", unit: "bidon", barcode: "3701234560009", category: "Nettoyage", seuil: 2, stockInit: 4, fournisseur: "ProChimio", reference: "DET-009" },
  { id: 10, name: "Stabilisant", unit: "kg", barcode: "3701234560010", category: "Désinfection", seuil: 5, stockInit: 7, fournisseur: "Solenis", reference: "STA-010" },
];

const UNITS = ["kg", "L", "bidon", "sac", "pièce", "carton", "flacon", "baril"];
const FOURNISSEURS_LIST = ["Solenis", "Brenntag", "ProChimio", "Aquachim", "Autre"];
const DEFAULT_OPERATORS = [
  { id: 1, name: "Marc", role: "Technicien", actif: true },
  { id: 2, name: "Lucie", role: "Responsable", actif: true },
  { id: 3, name: "Thomas", role: "Agent", actif: true },
  { id: 4, name: "Sophie", role: "Technicienne", actif: true },
];
const ROLES = ["Technicien", "Technicienne", "Responsable", "Agent", "Chef de bassin", "Stagiaire", "Autre"];
const formatDate = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });
const formatDateShort = (d) => new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const EMPTY_PRODUCT = { name: "", unit: "kg", barcode: "", category: "", seuil: 5, stockInit: 0, fournisseur: "Solenis", reference: "" };
const EMPTY_OPERATOR = { name: "", role: "Technicien", actif: true };
const CAT_ICON = (cat) => ({ "Désinfection": "🧪", "Équilibre pH": "⚗️", "Filtration": "🔬", "Nettoyage": "🧹" }[cat] || "📦");

const NAV_ITEMS = [
  { id: "dashboard", label: "Accueil", icon: "⊞" },
  { id: "stock", label: "Stock", icon: "≡" },
  { id: "mouvements", label: "Historique", icon: "⇅" },
  { id: "commandes", label: "Commandes", icon: "◫" },
  { id: "parametrage", label: "Réglages", icon: "⚙" },
];

export default function CouzeoStock() {
  const [products, setProducts] = useState(DEFAULT_PRODUCTS);
  const [stock, setStock] = useState(() => Object.fromEntries(DEFAULT_PRODUCTS.map(p => [p.id, p.stockInit])));
  const [mouvements, setMouvements] = useState([
    { id: 1, type: "entrée", produit: 1, qte: 20, date: Date.now() - 86400000 * 3, user: "Marc", note: "Livraison Solenis", fournisseur: "Solenis" },
    { id: 2, type: "sortie", produit: 3, qte: 2, date: Date.now() - 86400000 * 2, user: "Lucie", note: "Bassin nordique" },
    { id: 3, type: "sortie", produit: 1, qte: 5, date: Date.now() - 86400000, user: "Marc", note: "Bassin principal" },
    { id: 4, type: "entrée", produit: 8, qte: 3, date: Date.now() - 3600000, user: "Lucie", note: "Commande urgente", fournisseur: "ProChimio" },
  ]);
  const [view, setView] = useState("dashboard");
  const [modalType, setModalType] = useState(null);
  const [form, setForm] = useState({ produitId: "", qte: "", note: "", user: "Marc", fournisseur: "Solenis" });
  const [barcodeInput, setBarcodeInput] = useState("");
  const [scanMode, setScanMode] = useState(false); // mode pistolet clavier
  const [cameraOpen, setCameraOpen] = useState(false); // mode caméra smartphone
  const [cameraTarget, setCameraTarget] = useState(null); // 'mouvement' | 'product'
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef(null);
  const codeReaderRef = useRef(null);
  const [toast, setToast] = useState(null);
  const [filterCat, setFilterCat] = useState("Tous");
  const [searchQ, setSearchQ] = useState("");
  const [commandes, setCommandes] = useState([]);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [paramSearch, setParamSearch] = useState("");
  const [paramCat, setParamCat] = useState("Tous");
  const [customCat, setCustomCat] = useState("");
  const [scanForProduct, setScanForProduct] = useState(false);
  // Équipe
  const [operators, setOperators] = useState(DEFAULT_OPERATORS);
  const [editingOperator, setEditingOperator] = useState(null); // null | operator | 'new'
  const [operatorForm, setOperatorForm] = useState(EMPTY_OPERATOR);
  const [deleteOpConfirm, setDeleteOpConfirm] = useState(null);
  const [paramTab, setParamTab] = useState("produits"); // 'produits' | 'equipe'
  const barcodeBuffer = useRef("");
  const barcodeTimer = useRef(null);

  const allCategories = Array.from(new Set(products.map(p => p.category).filter(Boolean)));
  const categories = ["Tous", ...allCategories];

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  // ── Caméra ZXing ──
  const openCamera = (target) => {
    setCameraTarget(target);
    setCameraError("");
    setCameraOpen(true);
  };

  const closeCamera = () => {
    if (codeReaderRef.current) {
      try { codeReaderRef.current.reset(); } catch(e) {}
      codeReaderRef.current = null;
    }
    setCameraOpen(false);
    setCameraTarget(null);
    setCameraError("");
  };

  const onCameraResult = (code) => {
    closeCamera();
    if (cameraTarget === "mouvement") {
      const prod = products.find(p => p.barcode === code);
      if (prod) { setForm(f => ({ ...f, produitId: String(prod.id) })); showToast(`✓ ${prod.name}`, "success"); }
      else showToast(`Code scanné : ${code} — non reconnu`, "error");
    }
    if (cameraTarget === "product") {
      setProductForm(f => ({ ...f, barcode: code }));
      showToast(`✓ Code scanné : ${code}`, "success");
    }
  };

  useEffect(() => {
    if (!cameraOpen || !videoRef.current) return;
    let active = true;
    const script = document.createElement("script");
    script.src = "https://unpkg.com/@zxing/library@0.19.1/umd/index.min.js";
    script.onload = () => {
      if (!active || !videoRef.current) return;
      try {
        const ZXing = window.ZXing;
        const hints = new Map();
        const formats = [
          ZXing.BarcodeFormat.EAN_13, ZXing.BarcodeFormat.EAN_8,
          ZXing.BarcodeFormat.CODE_128, ZXing.BarcodeFormat.CODE_39,
          ZXing.BarcodeFormat.QR_CODE, ZXing.BarcodeFormat.UPC_A,
        ];
        hints.set(ZXing.DecodeHintType.POSSIBLE_FORMATS, formats);
        const reader = new ZXing.BrowserMultiFormatReader(hints);
        codeReaderRef.current = reader;
        reader.decodeFromConstraints(
          { video: { facingMode: "environment" } },
          videoRef.current,
          (result, err) => {
            if (!active) return;
            if (result) { onCameraResult(result.getText()); }
            if (err && !(err instanceof ZXing.NotFoundException)) {
              setCameraError("Impossible d'accéder à la caméra. Vérifiez les permissions.");
            }
          }
        );
      } catch(e) {
        setCameraError("Erreur d'initialisation du scanner.");
      }
    };
    script.onerror = () => setCameraError("Impossible de charger le scanner.");
    document.head.appendChild(script);
    return () => { active = false; closeCamera(); };
  }, [cameraOpen]);

  useEffect(() => {
    if (!scanMode && !scanForProduct) return;
    const handler = (e) => {
      if (e.key === "Enter") {
        const code = barcodeBuffer.current;
        barcodeBuffer.current = "";
        if (scanMode) {
          const prod = products.find(p => p.barcode === code);
          prod ? (setForm(f => ({ ...f, produitId: String(prod.id) })), showToast(`✓ ${prod.name}`, "success")) : showToast("Code-barres non reconnu", "error");
        }
        if (scanForProduct) {
          setProductForm(f => ({ ...f, barcode: code }));
          setScanForProduct(false);
          showToast(`✓ Code : ${code}`, "success");
        }
      } else if (e.key.length === 1) {
        barcodeBuffer.current += e.key;
        clearTimeout(barcodeTimer.current);
        barcodeTimer.current = setTimeout(() => { barcodeBuffer.current = ""; }, 100);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [scanMode, scanForProduct, products]);

  const handleManualBarcode = () => {
    const prod = products.find(p => p.barcode === barcodeInput);
    if (prod) { setForm(f => ({ ...f, produitId: String(prod.id) })); setBarcodeInput(""); showToast(`✓ ${prod.name}`, "success"); }
    else showToast("Code-barres introuvable", "error");
  };

  const submitMouvement = () => {
    if (!form.produitId || !form.qte || !form.user) return showToast("Champs requis manquants", "error");
    const pid = parseInt(form.produitId);
    const qte = parseFloat(form.qte);
    const prod = products.find(p => p.id === pid);
    if (modalType === "sortie" && stock[pid] < qte) return showToast("Stock insuffisant !", "error");
    const newStock = { ...stock, [pid]: modalType === "entrée" ? stock[pid] + qte : stock[pid] - qte };
    setStock(newStock);
    setMouvements(prev => [{ id: Date.now(), type: modalType, produit: pid, qte, date: Date.now(), user: form.user, note: form.note, ...(modalType === "entrée" ? { fournisseur: form.fournisseur } : {}) }, ...prev]);
    if (newStock[pid] <= prod.seuil) {
      showToast(`⚠ Stock bas : ${prod.name}`, "warning");
      if (!commandes.find(c => c.produitId === pid && c.status === "pending"))
        setCommandes(prev => [...prev, { id: Date.now(), produitId: pid, date: Date.now(), status: "pending", suggestedQte: prod.seuil * 3 }]);
    } else showToast(`✓ ${prod.name} enregistré`, "success");
    setForm({ produitId: "", qte: "", note: "", user: form.user, fournisseur: "Solenis" });
    setModalType(null); setScanMode(false);
  };

  const saveProduct = () => {
    if (!productForm.name.trim()) return showToast("Le nom est obligatoire", "error");
    const finalCat = (productForm.category === "__new__" ? customCat : productForm.category).trim();
    if (!finalCat) return showToast("La catégorie est obligatoire", "error");
    if (editingProduct === "new") {
      const newId = Math.max(0, ...products.map(p => p.id)) + 1;
      setProducts(prev => [...prev, { ...productForm, id: newId, category: finalCat, seuil: Number(productForm.seuil), stockInit: Number(productForm.stockInit) }]);
      setStock(prev => ({ ...prev, [newId]: Number(productForm.stockInit) }));
      showToast(`✓ "${productForm.name}" créé`, "success");
    } else {
      setProducts(prev => prev.map(p => p.id === editingProduct.id ? { ...p, ...productForm, category: finalCat, seuil: Number(productForm.seuil) } : p));
      showToast(`✓ "${productForm.name}" mis à jour`, "success");
    }
    setEditingProduct(null); setProductForm(EMPTY_PRODUCT); setCustomCat("");
  };

  const deleteProduct = (id) => {
    setProducts(prev => prev.filter(p => p.id !== id));
    setStock(prev => { const s = { ...prev }; delete s[id]; return s; });
    setCommandes(prev => prev.filter(c => c.produitId !== id));
    setDeleteConfirm(null);
    showToast("Produit supprimé", "success");
  };

  const openEdit = (prod) => {
    setEditingProduct(prod);
    setProductForm({ name: prod.name, unit: prod.unit, barcode: prod.barcode || "", category: prod.category, seuil: prod.seuil, stockInit: stock[prod.id] ?? 0, fournisseur: prod.fournisseur || "Solenis", reference: prod.reference || "" });
    setCustomCat("");
  };

  // ── Équipe ──
  const activeOperators = operators.filter(o => o.actif);

  const saveOperator = () => {
    if (!operatorForm.name.trim()) return showToast("Le prénom est obligatoire", "error");
    if (editingOperator === "new") {
      const newId = Math.max(0, ...operators.map(o => o.id)) + 1;
      setOperators(prev => [...prev, { ...operatorForm, id: newId }]);
      showToast(`✓ "${operatorForm.name}" ajouté à l'équipe`, "success");
    } else {
      setOperators(prev => prev.map(o => o.id === editingOperator.id ? { ...o, ...operatorForm } : o));
      // Mettre à jour les mouvements si le nom a changé
      if (operatorForm.name !== editingOperator.name) {
        setMouvements(prev => prev.map(m => m.user === editingOperator.name ? { ...m, user: operatorForm.name } : m));
      }
      showToast(`✓ "${operatorForm.name}" mis à jour`, "success");
    }
    setEditingOperator(null); setOperatorForm(EMPTY_OPERATOR);
  };

  const deleteOperator = (id) => {
    setOperators(prev => prev.filter(o => o.id !== id));
    setDeleteOpConfirm(null);
    showToast("Salarié supprimé", "success");
  };

  const toggleOperatorActif = (id) => {
    setOperators(prev => prev.map(o => o.id === id ? { ...o, actif: !o.actif } : o));
  };

  const alertesBas = products.filter(p => stock[p.id] <= p.seuil);
  const commandesEnAttente = commandes.filter(c => c.status === "pending");
  const produitsFiltres = products.filter(p => (filterCat === "Tous" || p.category === filterCat) && p.name.toLowerCase().includes(searchQ.toLowerCase()));
  const paramProduits = products.filter(p => (paramCat === "Tous" || p.category === paramCat) && (p.name.toLowerCase().includes(paramSearch.toLowerCase()) || (p.reference || "").toLowerCase().includes(paramSearch.toLowerCase())));

  // ─── STYLES ───────────────────────────────────────────────────────────────
  return (
    <div style={{ fontFamily: "'DM Mono','Courier New',monospace", minHeight: "100vh", background: "#0d1117", color: "#e6edf3", maxWidth: 480, margin: "0 auto", position: "relative" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@700;800&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        html,body{background:#0d1117}
        ::-webkit-scrollbar{width:4px}::-webkit-scrollbar-thumb{background:#1e6b9c;border-radius:2px}

        /* BUTTONS */
        .bp{background:#1e6b9c;border:none;color:#fff;padding:14px 20px;border-radius:12px;font-family:inherit;font-size:14px;cursor:pointer;transition:background .15s;font-weight:500}
        .bp:hover,.bp:active{background:#2d82bc}
        .bd{background:#da3633;border:none;color:#fff;padding:14px 20px;border-radius:12px;font-family:inherit;font-size:14px;cursor:pointer;transition:background .15s;font-weight:500}
        .bd:hover,.bd:active{background:#f85149}
        .bo{background:none;border:1px solid #30363d;color:#8b949e;padding:12px 16px;border-radius:10px;font-family:inherit;font-size:13px;cursor:pointer;transition:all .15s}
        .bo:hover,.bo:active{border-color:#58a6ff;color:#58a6ff}
        .bo.active{border-color:#58a6ff;color:#58a6ff;background:rgba(88,166,255,.1)}
        .bg{background:rgba(255,255,255,.04);border:none;color:#8b949e;cursor:pointer;padding:10px 12px;border-radius:8px;font-size:15px;transition:all .15s;min-width:40px;min-height:40px}
        .bg:hover,.bg:active{background:rgba(255,255,255,.08);color:#e6edf3}
        .bgr{background:rgba(248,81,73,.06);border:none;color:#8b949e;cursor:pointer;padding:10px 12px;border-radius:8px;font-size:15px;transition:all .15s;min-width:40px;min-height:40px}
        .bgr:hover,.bgr:active{background:rgba(248,81,73,.12);color:#f85149}

        /* INPUTS */
        input,select,textarea{background:#161b22;border:1px solid #30363d;color:#e6edf3;padding:14px 14px;border-radius:10px;font-family:inherit;font-size:15px;outline:none;width:100%;transition:border .15s;-webkit-appearance:none}
        input:focus,select:focus,textarea:focus{border-color:#58a6ff}
        select{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%238b949e' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 14px center;padding-right:36px}
        select option{background:#161b22}

        /* BADGES */
        .badge{padding:3px 8px;border-radius:6px;font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;display:inline-block}
        .bok{background:rgba(63,185,80,.15);color:#3fb950;border:1px solid rgba(63,185,80,.3)}
        .bwarn{background:rgba(210,153,34,.15);color:#d2991e;border:1px solid rgba(210,153,34,.3)}
        .bcrit{background:rgba(248,81,73,.18);color:#f85149;border:1px solid rgba(248,81,73,.3)}
        .bent{background:rgba(63,185,80,.12);color:#3fb950}
        .bsor{background:rgba(248,81,73,.12);color:#f85149}
        .bcat{background:rgba(88,166,255,.1);color:#58a6ff;border:1px solid rgba(88,166,255,.2);padding:3px 8px;border-radius:6px;font-size:10px;font-weight:600;letter-spacing:.04em;text-transform:uppercase}

        /* CARDS */
        .card{background:#161b22;border:1px solid #21262d;border-radius:14px}
        .card-inner{background:#0d1117;border:1px solid #21262d;border-radius:10px}
        .rh{transition:background .1s}
        .rh:active{background:rgba(255,255,255,.03)}

        /* BOTTOM NAV */
        .bnav{position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:480px;background:#0d1117;border-top:1px solid #21262d;display:flex;z-index:50;padding-bottom:env(safe-area-inset-bottom,0)}
        .bnav-btn{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:10px 4px 8px;gap:4px;background:none;border:none;cursor:pointer;font-family:inherit;font-size:9px;letter-spacing:.06em;text-transform:uppercase;color:#8b949e;transition:color .15s;position:relative;min-height:56px}
        .bnav-btn.active{color:#58a6ff}
        .bnav-icon{font-size:20px;line-height:1}
        .bnav-dot{position:absolute;top:8px;right:calc(50% - 16px);width:8px;height:8px;background:#d2991e;border-radius:50%;border:2px solid #0d1117}

        /* TOPBAR */
        .topbar{padding:16px 16px 0;display:flex;align-items:center;justify-content:space-between}

        /* TOAST */
        .toast{position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:999;padding:12px 20px;border-radius:12px;font-size:13px;max-width:340px;width:calc(100% - 32px);text-align:center;animation:toastIn .25s ease;font-weight:500}
        @keyframes toastIn{from{opacity:0;transform:translateX(-50%) translateY(-10px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
        .ts{background:#1c2a1e;border:1px solid #3fb950;color:#3fb950}
        .te{background:#2a1c1c;border:1px solid #f85149;color:#f85149}
        .tw{background:#2a221c;border:1px solid #d2991e;color:#d2991e}

        /* MODAL / SHEET */
        .sheet-bg{position:fixed;inset:0;background:rgba(0,0,0,.7);z-index:200;display:flex;align-items:flex-end;justify-content:center;backdrop-filter:blur(4px)}
        .sheet{background:#161b22;border-radius:20px 20px 0 0;padding:0 0 env(safe-area-inset-bottom,16px);width:100%;max-width:480px;max-height:92vh;overflow-y:auto;animation:sheetUp .25s ease}
        @keyframes sheetUp{from{transform:translateY(40px);opacity:0}to{transform:translateY(0);opacity:1}}
        .sheet-handle{width:36px;height:4px;background:#30363d;border-radius:2px;margin:12px auto 20px}
        .sheet-content{padding:0 16px 24px}

        /* PROGRESS */
        .pb{height:5px;background:#21262d;border-radius:3px;overflow:hidden;margin-top:6px}
        .pf{height:100%;border-radius:3px;transition:width .3s}

        /* FAB */
        .fab-row{display:flex;gap:10px;padding:12px 16px 0}
        .fab{flex:1;padding:16px;border-radius:14px;font-family:inherit;font-size:15px;font-weight:600;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;transition:all .15s}
        .fab-in{background:linear-gradient(135deg,#1e6b9c,#2d82bc);color:#fff}
        .fab-out{background:linear-gradient(135deg,#da3633,#f85149);color:#fff}
        .fab:active{transform:scale(.97)}

        /* PULSE */
        .pulse{animation:pulseBorder 1s infinite}
        @keyframes pulseBorder{0%,100%{border-color:#58a6ff}50%{border-color:#1e6b9c}}

        /* FIELD LABEL */
        .fl{font-size:11px;color:#8b949e;margin-bottom:6px;display:block;text-transform:uppercase;letter-spacing:.08em}

        /* PRODUCT CARD */
        .pc{background:#0d1117;border:1px solid #21262d;border-radius:12px;padding:14px;display:flex;align-items:center;gap:12px}
        .pc:active{border-color:#30363d}

        /* STAT */
        .stat{background:#161b22;border:1px solid #21262d;border-radius:14px;padding:16px}

        /* CHIP */
        .chip{background:rgba(255,255,255,.05);border:1px solid #30363d;color:#8b949e;padding:8px 14px;border-radius:20px;font-family:inherit;font-size:12px;cursor:pointer;white-space:nowrap;border:1px solid #30363d;transition:all .15s}
        .chip.active{background:rgba(88,166,255,.12);border-color:#58a6ff;color:#58a6ff}

        /* SCROLL CHIPS ROW */
        .chips-row{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}
        .chips-row::-webkit-scrollbar{display:none}

        /* SECTION TITLE */
        .sec-title{font-size:11px;color:#8b949e;text-transform:uppercase;letter-spacing:.1em;font-weight:600;margin-bottom:10px}

        /* LIST ROW */
        .list-row{padding:14px 0;border-bottom:1px solid #21262d;display:flex;align-items:center;gap:12px}
        .list-row:last-child{border-bottom:none}
      `}</style>

      {/* ── MODAL CAMÉRA ── */}
      {cameraOpen && (
        <div style={{ position: "fixed", inset: 0, background: "#000", zIndex: 500, display: "flex", flexDirection: "column" }}>
          {/* Header */}
          <div style={{ padding: "16px 16px 0", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 18, color: "#fff" }}>📷 Scanner</div>
            <button onClick={closeCamera} style={{ background: "rgba(255,255,255,.15)", border: "none", color: "#fff", width: 40, height: 40, borderRadius: "50%", fontSize: 18, cursor: "pointer" }}>✕</button>
          </div>
          <div style={{ fontSize: 13, color: "rgba(255,255,255,.6)", textAlign: "center", padding: "8px 16px", flexShrink: 0 }}>
            Pointez la caméra vers le code-barres
          </div>
          {/* Viewfinder */}
          <div style={{ flex: 1, position: "relative", display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
            <video ref={videoRef} style={{ width: "100%", height: "100%", objectFit: "cover" }} autoPlay playsInline muted />
            {/* Cadre de scan */}
            <div style={{ position: "absolute", width: 240, height: 140, border: "2px solid #58a6ff", borderRadius: 12, boxShadow: "0 0 0 9999px rgba(0,0,0,.5)" }}>
              {/* Coins */}
              {[{t:0,l:0},{t:0,r:0},{b:0,l:0},{b:0,r:0}].map((pos,i) => (
                <div key={i} style={{ position:"absolute", width:20, height:20, borderColor:"#58a6ff", borderStyle:"solid", borderWidth:0,
                  ...( pos.t===0 ? {top:-2}:{bottom:-2}), ...( pos.l===0 ? {left:-2}:{right:-2}),
                  borderTopWidth: pos.t===0 ? 3:0, borderBottomWidth: pos.b===0 ? 3:0,
                  borderLeftWidth: pos.l===0 ? 3:0, borderRightWidth: pos.r===0 ? 3:0,
                  borderRadius: pos.t===0&&pos.l===0?"8px 0 0 0":pos.t===0&&pos.r===0?"0 8px 0 0":pos.b===0&&pos.l===0?"0 0 0 8px":"0 0 8px 0"
                }} />
              ))}
              {/* Ligne scan animée */}
              <div style={{ position:"absolute", left:4, right:4, height:2, background:"linear-gradient(90deg,transparent,#58a6ff,transparent)", animation:"scanLine 1.5s ease-in-out infinite", top:"50%" }} />
            </div>
            {cameraError && (
              <div style={{ position:"absolute", bottom:20, left:16, right:16, background:"rgba(248,81,73,.9)", color:"#fff", padding:"12px 16px", borderRadius:10, fontSize:13, textAlign:"center" }}>
                {cameraError}
              </div>
            )}
          </div>
          <style>{`@keyframes scanLine{0%,100%{top:20%}50%{top:80%}}`}</style>
          {/* Saisie manuelle en bas */}
          <div style={{ padding: "16px", background: "#161b22", flexShrink: 0 }}>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,.4)", textAlign:"center", marginBottom:10, textTransform:"uppercase", letterSpacing:"0.08em" }}>ou saisir manuellement</div>
            <div style={{ display:"flex", gap:8 }}>
              <input placeholder="Code-barres..." value={barcodeInput} onChange={e => setBarcodeInput(e.target.value)}
                onKeyDown={e => { if(e.key==="Enter" && barcodeInput){ onCameraResult(barcodeInput); setBarcodeInput(""); }}}
                style={{ flex:1, background:"#0d1117" }} inputMode="numeric" />
              <button className="bp" style={{ padding:"14px 16px", borderRadius:10 }}
                onClick={() => { if(barcodeInput){ onCameraResult(barcodeInput); setBarcodeInput(""); }}}>OK</button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST */}
      {toast && <div className={`toast t${toast.type[0]}`}>{toast.msg}</div>}

      {/* ── MODAL SUPPRESSION PRODUIT ── */}
      {deleteConfirm && (
        <div className="sheet-bg" onClick={() => setDeleteConfirm(null)}>
          <div className="sheet" style={{ maxHeight: "40vh" }} onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-content">
              <div style={{ fontSize: 32, textAlign: "center", marginBottom: 12 }}>🗑</div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 17, textAlign: "center", marginBottom: 8 }}>Supprimer ?</div>
              <div style={{ fontSize: 13, color: "#8b949e", textAlign: "center", marginBottom: 20 }}>
                <strong style={{ color: "#e6edf3" }}>{deleteConfirm.name}</strong> sera retiré du catalogue.
              </div>
              <button className="bd" style={{ width: "100%", marginBottom: 10 }} onClick={() => deleteProduct(deleteConfirm.id)}>Supprimer définitivement</button>
              <button className="bo" style={{ width: "100%" }} onClick={() => setDeleteConfirm(null)}>Annuler</button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL SUPPRESSION SALARIÉ ── */}
      {deleteOpConfirm && (
        <div className="sheet-bg" onClick={() => setDeleteOpConfirm(null)}>
          <div className="sheet" style={{ maxHeight: "40vh" }} onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-content">
              <div style={{ fontSize: 32, textAlign: "center", marginBottom: 12 }}>👤</div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 17, textAlign: "center", marginBottom: 8 }}>Supprimer ce salarié ?</div>
              <div style={{ fontSize: 13, color: "#8b949e", textAlign: "center", marginBottom: 20 }}>
                <strong style={{ color: "#e6edf3" }}>{deleteOpConfirm.name}</strong> sera retiré de la liste. L'historique des mouvements sera conservé.
              </div>
              <button className="bd" style={{ width: "100%", marginBottom: 10 }} onClick={() => deleteOperator(deleteOpConfirm.id)}>Supprimer</button>
              <button className="bo" style={{ width: "100%" }} onClick={() => setDeleteOpConfirm(null)}>Annuler</button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL SALARIÉ (nouveau / édition) ── */}
      {editingOperator && (
        <div className="sheet-bg" onClick={() => setEditingOperator(null)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-content">
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(88,166,255,.12)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>👤</div>
                <div>
                  <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 18 }}>
                    {editingOperator === "new" ? "Nouveau salarié" : "Modifier le salarié"}
                  </div>
                  <div style={{ fontSize: 12, color: "#8b949e" }}>Équipe Couzeo</div>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div>
                  <label className="fl">Prénom / Nom *</label>
                  <input placeholder="ex: Jean-Pierre" value={operatorForm.name} onChange={e => setOperatorForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div>
                  <label className="fl">Fonction</label>
                  <select value={operatorForm.role} onChange={e => setOperatorForm(f => ({ ...f, role: e.target.value }))}>
                    {ROLES.map(r => <option key={r}>{r}</option>)}
                  </select>
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px", background: "#0d1117", borderRadius: 10, border: "1px solid #21262d" }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 500, marginBottom: 2 }}>Compte actif</div>
                    <div style={{ fontSize: 12, color: "#8b949e" }}>Apparaît dans la liste des opérateurs</div>
                  </div>
                  <div
                    onClick={() => setOperatorForm(f => ({ ...f, actif: !f.actif }))}
                    style={{ width: 48, height: 26, borderRadius: 13, background: operatorForm.actif ? "#1e6b9c" : "#30363d", cursor: "pointer", position: "relative", transition: "background .2s", flexShrink: 0 }}>
                    <div style={{ position: "absolute", top: 3, left: operatorForm.actif ? 25 : 3, width: 20, height: 20, borderRadius: "50%", background: "#fff", transition: "left .2s" }} />
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
                <button className="bp" style={{ flex: 1, fontSize: 15 }} onClick={saveOperator}>
                  {editingOperator === "new" ? "✓ Ajouter" : "✓ Enregistrer"}
                </button>
                <button className="bo" style={{ padding: "14px 18px" }} onClick={() => setEditingOperator(null)}>✕</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL MOUVEMENT ── */}
      {modalType && (
        <div className="sheet-bg" onClick={() => { setModalType(null); setScanMode(false); }}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-content">
              {/* Header */}
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", background: modalType === "entrée" ? "rgba(63,185,80,.15)" : "rgba(248,81,73,.15)", fontSize: 22 }}>
                  {modalType === "entrée" ? "↓" : "↑"}
                </div>
                <div>
                  <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 18 }}>{modalType === "entrée" ? "Entrée de stock" : "Sortie de stock"}</div>
                  <div style={{ fontSize: 12, color: "#8b949e" }}>Couzeo</div>
                </div>
              </div>

              {/* Scanner */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                  <button className="bp" style={{ flex: 1, fontSize: 14, display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}
                    onClick={() => openCamera("mouvement")}>
                    <span style={{ fontSize: 20 }}>📷</span> Caméra
                  </button>
                  <button className="bo" style={{ flex: 1, fontSize: 14, display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}
                    onClick={() => setScanMode(!scanMode)}>
                    <span style={{ fontSize: 18 }}>⌨️</span> Manuel
                  </button>
                </div>
                {scanMode && (
                  <div style={{ display: "flex", gap: 8 }}>
                    <input placeholder="Saisir le code-barres..." value={barcodeInput} onChange={e => setBarcodeInput(e.target.value)}
                      onKeyDown={e => e.key === "Enter" && handleManualBarcode()} style={{ flex: 1 }} inputMode="numeric" autoFocus />
                    <button className="bp" style={{ padding: "14px 16px", borderRadius: 10, fontSize: 13 }} onClick={handleManualBarcode}>OK</button>
                  </div>
                )}
              </div>

              {/* Fields */}
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div>
                  <label className="fl">Produit *</label>
                  <select value={form.produitId} onChange={e => setForm(f => ({ ...f, produitId: e.target.value }))}>
                    <option value="">— Choisir un produit —</option>
                    {products.map(p => <option key={p.id} value={p.id}>{CAT_ICON(p.category)} {p.name} · {stock[p.id]} {p.unit}</option>)}
                  </select>
                </div>
                <div>
                  <label className="fl">Quantité *</label>
                  <input type="number" min="0.1" step="0.1" placeholder="0" value={form.qte} onChange={e => setForm(f => ({ ...f, qte: e.target.value }))} inputMode="decimal" />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label className="fl">Opérateur</label>
                    <select value={form.user} onChange={e => setForm(f => ({ ...f, user: e.target.value }))}>
                      {activeOperators.map(o => <option key={o.id} value={o.name}>{o.name} — {o.role}</option>)}
                    </select>
                  </div>
                  {modalType === "entrée" && (
                    <div>
                      <label className="fl">Fournisseur</label>
                      <select value={form.fournisseur} onChange={e => setForm(f => ({ ...f, fournisseur: e.target.value }))}>
                        {FOURNISSEURS_LIST.map(fn => <option key={fn}>{fn}</option>)}
                      </select>
                    </div>
                  )}
                </div>
                <div>
                  <label className="fl">Note</label>
                  <input placeholder="Bassin principal, vestiaires..." value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} />
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
                <button className={modalType === "entrée" ? "bp" : "bd"} style={{ flex: 1, fontSize: 15 }} onClick={submitMouvement}>
                  {modalType === "entrée" ? "↓ Valider l'entrée" : "↑ Valider la sortie"}
                </button>
                <button className="bo" style={{ padding: "14px 18px" }} onClick={() => { setModalType(null); setScanMode(false); }}>✕</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL PRODUIT ── */}
      {editingProduct && (
        <div className="sheet-bg" onClick={() => { setEditingProduct(null); setScanForProduct(false); }}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <div className="sheet-handle" />
            <div className="sheet-content">
              <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
                <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(88,166,255,.12)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22 }}>⚙</div>
                <div>
                  <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 18 }}>{editingProduct === "new" ? "Nouveau produit" : "Modifier"}</div>
                  <div style={{ fontSize: 12, color: "#8b949e" }}>{editingProduct !== "new" ? editingProduct.name : "Catalogue Couzeo"}</div>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <div>
                  <label className="fl">Nom du produit *</label>
                  <input placeholder="ex: Chlore granulé" value={productForm.name} onChange={e => setProductForm(f => ({ ...f, name: e.target.value }))} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label className="fl">Catégorie *</label>
                    <select value={productForm.category} onChange={e => { setProductForm(f => ({ ...f, category: e.target.value })); setCustomCat(""); }}>
                      <option value="">— Choisir —</option>
                      {allCategories.map(c => <option key={c}>{c}</option>)}
                      <option value="__new__">+ Nouvelle...</option>
                    </select>
                    {productForm.category === "__new__" && (
                      <input style={{ marginTop: 8 }} placeholder="Nom de la catégorie" value={customCat} onChange={e => setCustomCat(e.target.value)} />
                    )}
                  </div>
                  <div>
                    <label className="fl">Unité</label>
                    <select value={productForm.unit} onChange={e => setProductForm(f => ({ ...f, unit: e.target.value }))}>
                      {UNITS.map(u => <option key={u}>{u}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="fl">Seuil d'alerte</label>
                    <input type="number" min="0" step="0.5" value={productForm.seuil} onChange={e => setProductForm(f => ({ ...f, seuil: e.target.value }))} inputMode="decimal" />
                  </div>
                  <div>
                    <label className="fl">{editingProduct === "new" ? "Stock initial" : "Stock actuel"}</label>
                    <input type="number" min="0" step="0.1" value={productForm.stockInit} onChange={e => setProductForm(f => ({ ...f, stockInit: e.target.value }))} inputMode="decimal" />
                  </div>
                  <div>
                    <label className="fl">Fournisseur</label>
                    <select value={productForm.fournisseur} onChange={e => setProductForm(f => ({ ...f, fournisseur: e.target.value }))}>
                      {FOURNISSEURS_LIST.map(fn => <option key={fn}>{fn}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="fl">Référence</label>
                    <input placeholder="CHG-001" value={productForm.reference} onChange={e => setProductForm(f => ({ ...f, reference: e.target.value }))} />
                  </div>
                </div>
                <div>
                  <label className="fl">Code-barres</label>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input placeholder="3701234560001" value={productForm.barcode} onChange={e => setProductForm(f => ({ ...f, barcode: e.target.value }))}
                      style={{ flex: 1 }} inputMode="numeric" />
                    <button className="bp" style={{ whiteSpace: "nowrap", padding: "0 16px", fontSize: 18, borderRadius: 10 }}
                      onClick={() => openCamera("product")}>📷</button>
                  </div>
                </div>

                {/* Aperçu alerte */}
                <div style={{ padding: 12, background: "#0d1117", borderRadius: 10, border: "1px solid #21262d" }}>
                  <div style={{ fontSize: 10, color: "#8b949e", marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.08em" }}>Aperçu alerte</div>
                  <div style={{ fontSize: 12, color: "#8b949e" }}>
                    Alerte en dessous de <strong style={{ color: "#d2991e" }}>{productForm.seuil} {productForm.unit}</strong> · Commande suggérée : <strong style={{ color: "#58a6ff" }}>{Number(productForm.seuil) * 3} {productForm.unit}</strong>
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
                <button className="bp" style={{ flex: 1, fontSize: 15 }} onClick={saveProduct}>
                  {editingProduct === "new" ? "✓ Créer" : "✓ Enregistrer"}
                </button>
                <button className="bo" style={{ padding: "14px 18px" }} onClick={() => { setEditingProduct(null); setScanForProduct(false); }}>✕</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════
          VIEWS
      ══════════════════════════════════════════════ */}
      <div style={{ paddingBottom: 80 }}>

        {/* ── DASHBOARD ── */}
        {view === "dashboard" && (
          <div>
            {/* Header */}
            <div style={{ padding: "20px 16px 0" }}>
              <div style={{ fontSize: 10, color: "#8b949e", letterSpacing: "0.15em", textTransform: "uppercase" }}>Centre aquatique</div>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 26, color: "#58a6ff", letterSpacing: "-0.02em" }}>COUZEO</div>
              <div style={{ fontSize: 12, color: "#8b949e", marginTop: 2 }}>{new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</div>
            </div>

            {/* FAB entrée/sortie */}
            <div className="fab-row" style={{ marginTop: 16 }}>
              <button className="fab fab-in" onClick={() => { setModalType("entrée"); setForm({ produitId: "", qte: "", note: "", user: "Marc", fournisseur: "Solenis" }); }}>
                <span style={{ fontSize: 20 }}>↓</span> Entrée
              </button>
              <button className="fab fab-out" onClick={() => { setModalType("sortie"); setForm({ produitId: "", qte: "", note: "", user: "Marc", fournisseur: "Solenis" }); }}>
                <span style={{ fontSize: 20 }}>↑</span> Sortie
              </button>
            </div>

            {/* Stats */}
            <div style={{ padding: "16px 16px 0", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {[
                { label: "Produits", value: products.length, color: "#58a6ff", icon: "▦" },
                { label: "Alertes", value: alertesBas.length, color: alertesBas.length > 0 ? "#d2991e" : "#3fb950", icon: "⚠" },
                { label: "Commandes", value: commandesEnAttente.length, color: commandesEnAttente.length > 0 ? "#d2991e" : "#3fb950", icon: "◫" },
                { label: "Mvts aujourd'hui", value: mouvements.filter(m => new Date(m.date).toDateString() === new Date().toDateString()).length, color: "#a5d6ff", icon: "⇅" },
              ].map((s, i) => (
                <div key={i} className="stat">
                  <div style={{ fontSize: 18, opacity: 0.5, marginBottom: 4 }}>{s.icon}</div>
                  <div style={{ fontSize: 30, fontFamily: "'Syne',sans-serif", fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</div>
                  <div style={{ fontSize: 10, color: "#8b949e", marginTop: 4, textTransform: "uppercase", letterSpacing: "0.06em" }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Alertes */}
            {alertesBas.length > 0 && (
              <div style={{ padding: "16px 16px 0" }}>
                <div className="sec-title" style={{ color: "#d2991e" }}>⚠ Stocks à réapprovisionner</div>
                <div className="card" style={{ overflow: "hidden" }}>
                  {alertesBas.map((p, i) => {
                    const pct = Math.min(100, Math.round((stock[p.id] / p.seuil) * 100));
                    return (
                      <div key={p.id} style={{ padding: "12px 14px", borderBottom: i < alertesBas.length - 1 ? "1px solid #21262d" : "none" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                          <div style={{ fontSize: 13, fontWeight: 500 }}>{CAT_ICON(p.category)} {p.name}</div>
                          <span className={`badge ${stock[p.id] === 0 ? "bcrit" : "bwarn"}`}>{stock[p.id]} / {p.seuil} {p.unit}</span>
                        </div>
                        <div className="pb"><div className="pf" style={{ width: `${pct}%`, background: stock[p.id] === 0 ? "#f85149" : "#d2991e" }}></div></div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Derniers mouvements */}
            <div style={{ padding: "16px 16px 0" }}>
              <div className="sec-title">Derniers mouvements</div>
              <div className="card" style={{ overflow: "hidden" }}>
                {mouvements.slice(0, 5).map((m, i) => {
                  const prod = products.find(p => p.id === m.produit);
                  return (
                    <div key={m.id} style={{ padding: "12px 14px", borderBottom: i < 4 ? "1px solid #21262d" : "none", display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={{ width: 32, height: 32, borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", background: m.type === "entrée" ? "rgba(63,185,80,.1)" : "rgba(248,81,73,.1)", fontSize: 16, flexShrink: 0 }}>
                        {m.type === "entrée" ? "↓" : "↑"}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{prod?.name || "—"}</div>
                        <div style={{ fontSize: 11, color: "#8b949e" }}>{m.user} · {formatDateShort(m.date)}</div>
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: m.type === "entrée" ? "#3fb950" : "#f85149", flexShrink: 0 }}>
                        {m.type === "entrée" ? "+" : "-"}{m.qte} {prod?.unit}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── STOCK ── */}
        {view === "stock" && (
          <div>
            <div style={{ padding: "20px 16px 0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <div>
                  <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 22 }}>Inventaire</div>
                  <div style={{ fontSize: 12, color: "#8b949e" }}>{products.length} produits</div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="fab fab-in" style={{ padding: "10px 14px", borderRadius: 10, fontSize: 13 }} onClick={() => { setModalType("entrée"); setForm({ produitId: "", qte: "", note: "", user: "Marc", fournisseur: "Solenis" }); }}>↓</button>
                  <button className="fab fab-out" style={{ padding: "10px 14px", borderRadius: 10, fontSize: 13 }} onClick={() => { setModalType("sortie"); setForm({ produitId: "", qte: "", note: "", user: "Marc", fournisseur: "Solenis" }); }}>↑</button>
                </div>
              </div>
              <input placeholder="🔍 Rechercher un produit..." value={searchQ} onChange={e => setSearchQ(e.target.value)} style={{ marginBottom: 12 }} />
              <div className="chips-row" style={{ marginBottom: 14 }}>
                {categories.map(c => <button key={c} className={`chip ${filterCat === c ? "active" : ""}`} onClick={() => setFilterCat(c)}>{c}</button>)}
              </div>
            </div>

            <div style={{ padding: "0 16px" }}>
              <div className="card" style={{ overflow: "hidden" }}>
                {produitsFiltres.length === 0 && (
                  <div style={{ padding: 32, textAlign: "center", color: "#8b949e" }}>Aucun produit trouvé</div>
                )}
                {produitsFiltres.map((p, i) => {
                  const qty = stock[p.id] ?? 0;
                  const pct = Math.min(100, Math.round(qty / Math.max(p.seuil * 3, 1) * 100));
                  const sc = qty === 0 ? "bcrit" : qty <= p.seuil ? "bwarn" : "bok";
                  const sl = qty === 0 ? "Rupture" : qty <= p.seuil ? "Bas" : "OK";
                  return (
                    <div key={p.id} style={{ padding: "14px", borderBottom: i < produitsFiltres.length - 1 ? "1px solid #21262d" : "none" }}>
                      <div style={{ display: "flex", alignItems: "flex-start", gap: 10, marginBottom: 8 }}>
                        <div style={{ fontSize: 20, flexShrink: 0, marginTop: 1 }}>{CAT_ICON(p.category)}</div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 500, fontSize: 14, marginBottom: 2 }}>{p.name}</div>
                          {p.reference && <div style={{ fontSize: 10, color: "#8b949e", fontFamily: "monospace" }}>{p.reference}</div>}
                        </div>
                        <div style={{ textAlign: "right", flexShrink: 0 }}>
                          <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 22, color: qty <= p.seuil ? "#f85149" : "#e6edf3", lineHeight: 1 }}>{qty}</div>
                          <div style={{ fontSize: 10, color: "#8b949e" }}>{p.unit}</div>
                        </div>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div className="pb" style={{ flex: 1 }}><div className="pf" style={{ width: `${pct}%`, background: qty === 0 ? "#f85149" : qty <= p.seuil ? "#d2991e" : "#3fb950" }}></div></div>
                        <span className={`badge ${sc}`} style={{ flexShrink: 0, fontSize: 10 }}>{sl}</span>
                        <span style={{ fontSize: 10, color: "#8b949e", flexShrink: 0 }}>seuil {p.seuil}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── MOUVEMENTS ── */}
        {view === "mouvements" && (
          <div>
            <div style={{ padding: "20px 16px 12px" }}>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 22, marginBottom: 2 }}>Historique</div>
              <div style={{ fontSize: 12, color: "#8b949e" }}>{mouvements.length} opérations</div>
            </div>
            <div style={{ padding: "0 16px" }}>
              <div className="card" style={{ overflow: "hidden" }}>
                {mouvements.map((m, i) => {
                  const prod = products.find(p => p.id === m.produit);
                  return (
                    <div key={m.id} style={{ padding: "14px", borderBottom: i < mouvements.length - 1 ? "1px solid #21262d" : "none", display: "flex", gap: 12, alignItems: "center" }}>
                      <div style={{ width: 36, height: 36, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", background: m.type === "entrée" ? "rgba(63,185,80,.1)" : "rgba(248,81,73,.1)", fontSize: 18, flexShrink: 0 }}>
                        {m.type === "entrée" ? "↓" : "↑"}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 500, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{prod?.name || "—"}</div>
                        <div style={{ fontSize: 11, color: "#8b949e" }}>{m.user} · {formatDateShort(m.date)}</div>
                        {m.note && <div style={{ fontSize: 11, color: "#58a6ff", marginTop: 2 }}>{m.note}</div>}
                      </div>
                      <div style={{ textAlign: "right", flexShrink: 0 }}>
                        <div style={{ fontSize: 16, fontWeight: 700, color: m.type === "entrée" ? "#3fb950" : "#f85149" }}>
                          {m.type === "entrée" ? "+" : "-"}{m.qte} {prod?.unit}
                        </div>
                        {m.fournisseur && <div style={{ fontSize: 10, color: "#8b949e" }}>{m.fournisseur}</div>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ── COMMANDES ── */}
        {view === "commandes" && (
          <div>
            <div style={{ padding: "20px 16px 12px" }}>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 22, marginBottom: 2 }}>Commandes</div>
              <div style={{ fontSize: 12, color: "#8b949e" }}>Suggestions automatiques de réapprovisionnement</div>
            </div>
            <div style={{ padding: "0 16px" }}>
              {commandesEnAttente.length === 0 ? (
                <div className="card" style={{ padding: 40, textAlign: "center", color: "#8b949e" }}>
                  <div style={{ fontSize: 40, marginBottom: 12 }}>✓</div>
                  <div style={{ fontWeight: 600 }}>Tout est OK !</div>
                  <div style={{ fontSize: 12, marginTop: 4 }}>Aucune commande en attente</div>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {commandesEnAttente.map(c => {
                    const prod = products.find(p => p.id === c.produitId);
                    return (
                      <div key={c.id} className="card" style={{ padding: 16 }}>
                        <div style={{ display: "flex", alignItems: "flex-start", gap: 12, marginBottom: 14 }}>
                          <div style={{ fontSize: 24, flexShrink: 0 }}>{CAT_ICON(prod?.category)}</div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 4 }}>{prod?.name}</div>
                            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                              <span style={{ fontSize: 12, color: "#8b949e" }}>Stock : <strong style={{ color: "#f85149" }}>{stock[prod?.id]} {prod?.unit}</strong></span>
                              <span style={{ fontSize: 12, color: "#8b949e" }}>Seuil : {prod?.seuil} {prod?.unit}</span>
                            </div>
                            <div style={{ marginTop: 6 }}>
                              <span style={{ fontSize: 13 }}>Suggéré : <strong style={{ color: "#58a6ff" }}>{c.suggestedQte} {prod?.unit}</strong></span>
                              {prod?.fournisseur && <span style={{ fontSize: 12, color: "#8b949e", marginLeft: 10 }}>via {prod.fournisseur}</span>}
                            </div>
                            <div style={{ fontSize: 10, color: "#8b949e", marginTop: 4 }}>Générée le {formatDate(c.date)}</div>
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                          <button className="bp" style={{ flex: 1, fontSize: 13, padding: "12px" }} onClick={() => { setCommandes(prev => prev.map(x => x.id === c.id ? { ...x, status: "done" } : x)); showToast(`✓ Commande validée`, "success"); }}>Commandé ✓</button>
                          <button className="bo" style={{ fontSize: 13, padding: "12px 16px" }} onClick={() => setCommandes(prev => prev.filter(x => x.id !== c.id))}>Ignorer</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── PARAMÉTRAGE ── */}
        {view === "parametrage" && (
          <div>
            <div style={{ padding: "20px 16px 0" }}>
              <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 22, marginBottom: 14 }}>⚙ Réglages</div>
              {/* Tabs */}
              <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
                {[{ id: "produits", label: "🧪 Produits", count: products.length }, { id: "equipe", label: "👥 Équipe", count: operators.length }].map(tab => (
                  <button key={tab.id} className={`chip ${paramTab === tab.id ? "active" : ""}`}
                    style={{ flex: 1, textAlign: "center", padding: "10px", borderRadius: 12, fontSize: 13, fontWeight: 600 }}
                    onClick={() => setParamTab(tab.id)}>
                    {tab.label} <span style={{ fontSize: 11, opacity: 0.7 }}>({tab.count})</span>
                  </button>
                ))}
              </div>
            </div>

            {/* ── TAB PRODUITS ── */}
            {paramTab === "produits" && (
              <div>
                <div style={{ padding: "0 16px", marginBottom: 14 }}>
                  <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                    <input placeholder="🔍 Rechercher..." value={paramSearch} onChange={e => setParamSearch(e.target.value)} style={{ flex: 1 }} />
                    <button className="bp" style={{ fontSize: 13, padding: "10px 14px", borderRadius: 10, whiteSpace: "nowrap" }} onClick={() => { setEditingProduct("new"); setProductForm(EMPTY_PRODUCT); setCustomCat(""); }}>
                      + Nouveau
                    </button>
                  </div>
                  <div className="chips-row">
                    {categories.map(c => <button key={c} className={`chip ${paramCat === c ? "active" : ""}`} onClick={() => setParamCat(c)}>{c}</button>)}
                  </div>
                </div>

                <div style={{ padding: "0 16px" }}>
                  {allCategories.filter(cat => paramCat === "Tous" || paramCat === cat).map(cat => {
                    const prods = paramProduits.filter(p => p.category === cat);
                    if (!prods.length) return null;
                    return (
                      <div key={cat} style={{ marginBottom: 20 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                          <span style={{ fontSize: 16 }}>{CAT_ICON(cat)}</span>
                          <span className="bcat">{cat}</span>
                          <span style={{ fontSize: 11, color: "#8b949e" }}>{prods.length} produit{prods.length > 1 ? "s" : ""}</span>
                        </div>
                        <div className="card" style={{ overflow: "hidden" }}>
                          {prods.map((p, i) => {
                            const qty = stock[p.id] ?? 0;
                            const sc = qty === 0 ? "bcrit" : qty <= p.seuil ? "bwarn" : "bok";
                            const sl = qty === 0 ? "Rupture" : qty <= p.seuil ? "Bas" : "OK";
                            return (
                              <div key={p.id} style={{ padding: "13px 14px", borderBottom: i < prods.length - 1 ? "1px solid #21262d" : "none", display: "flex", alignItems: "center", gap: 10 }}>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4, flexWrap: "wrap" }}>
                                    <span style={{ fontWeight: 500, fontSize: 14 }}>{p.name}</span>
                                    <span className={`badge ${sc}`} style={{ fontSize: 10, padding: "2px 6px" }}>{sl}</span>
                                  </div>
                                  <div style={{ fontSize: 11, color: "#8b949e", display: "flex", gap: 10, flexWrap: "wrap" }}>
                                    <span>{qty} {p.unit} · seuil {p.seuil}</span>
                                    {p.fournisseur && <span>{p.fournisseur}</span>}
                                    {p.reference && <span style={{ fontFamily: "monospace" }}>{p.reference}</span>}
                                  </div>
                                </div>
                                <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                                  <button className="bg" onClick={() => openEdit(p)} style={{ fontSize: 16 }}>✏️</button>
                                  <button className="bgr" onClick={() => setDeleteConfirm(p)} style={{ fontSize: 16 }}>🗑</button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                  {paramProduits.length === 0 && (
                    <div className="card" style={{ padding: 40, textAlign: "center", color: "#8b949e" }}>
                      <div style={{ fontSize: 28, marginBottom: 10 }}>🔍</div>
                      <div>Aucun produit trouvé</div>
                    </div>
                  )}
                  <div className="card" style={{ padding: 16, marginTop: 8, marginBottom: 8 }}>
                    <div className="sec-title">Récapitulatif</div>
                    <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
                      {[
                        { label: "Catégories", items: allCategories.map(c => `${CAT_ICON(c)} ${c}`) },
                        { label: "Fournisseurs", items: [...new Set(products.map(p => p.fournisseur).filter(Boolean))] },
                      ].map(s => (
                        <div key={s.label}>
                          <div style={{ fontSize: 10, color: "#58a6ff", textTransform: "uppercase", letterSpacing: "0.08em", fontWeight: 600, marginBottom: 6 }}>{s.label}</div>
                          {s.items.map(item => <div key={item} style={{ fontSize: 12, color: "#8b949e", marginBottom: 3 }}>{item}</div>)}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ── TAB ÉQUIPE ── */}
            {paramTab === "equipe" && (
              <div style={{ padding: "0 16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <div style={{ fontSize: 12, color: "#8b949e" }}>
                    {activeOperators.length} actif{activeOperators.length > 1 ? "s" : ""} · {operators.filter(o => !o.actif).length} inactif{operators.filter(o => !o.actif).length > 1 ? "s" : ""}
                  </div>
                  <button className="bp" style={{ fontSize: 13, padding: "10px 14px", borderRadius: 10 }}
                    onClick={() => { setEditingOperator("new"); setOperatorForm(EMPTY_OPERATOR); }}>
                    + Ajouter
                  </button>
                </div>

                {/* Actifs */}
                {activeOperators.length > 0 && (
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                      <span className="bcat">Actifs</span>
                      <span style={{ fontSize: 11, color: "#8b949e" }}>{activeOperators.length} personne{activeOperators.length > 1 ? "s" : ""}</span>
                    </div>
                    <div className="card" style={{ overflow: "hidden" }}>
                      {activeOperators.map((op, i) => (
                        <div key={op.id} style={{ padding: "14px", borderBottom: i < activeOperators.length - 1 ? "1px solid #21262d" : "none", display: "flex", alignItems: "center", gap: 12 }}>
                          <div style={{ width: 40, height: 40, borderRadius: 12, background: "linear-gradient(135deg,#1e6b9c,#2d82bc)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontFamily: "'Syne',sans-serif", fontWeight: 800, color: "#fff", flexShrink: 0 }}>
                            {op.name.charAt(0).toUpperCase()}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 2 }}>{op.name}</div>
                            <div style={{ fontSize: 12, color: "#8b949e" }}>{op.role}</div>
                          </div>
                          <div style={{ display: "flex", gap: 4, flexShrink: 0, alignItems: "center" }}>
                            <button className="bg" onClick={() => { setEditingOperator(op); setOperatorForm({ name: op.name, role: op.role, actif: op.actif }); }} style={{ fontSize: 15 }}>✏️</button>
                            <button className="bg" onClick={() => toggleOperatorActif(op.id)} style={{ fontSize: 13, color: "#8b949e", padding: "8px 10px" }} title="Désactiver">⏸</button>
                            <button className="bgr" onClick={() => setDeleteOpConfirm(op)} style={{ fontSize: 15 }}>🗑</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Inactifs */}
                {operators.filter(o => !o.actif).length > 0 && (
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                      <span style={{ background: "rgba(139,148,158,.1)", color: "#8b949e", border: "1px solid rgba(139,148,158,.2)", padding: "3px 8px", borderRadius: 6, fontSize: 10, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.04em" }}>Inactifs</span>
                    </div>
                    <div className="card" style={{ overflow: "hidden", opacity: 0.65 }}>
                      {operators.filter(o => !o.actif).map((op, i) => (
                        <div key={op.id} style={{ padding: "13px 14px", borderBottom: i < operators.filter(o => !o.actif).length - 1 ? "1px solid #21262d" : "none", display: "flex", alignItems: "center", gap: 12 }}>
                          <div style={{ width: 40, height: 40, borderRadius: 12, background: "#21262d", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, fontFamily: "'Syne',sans-serif", fontWeight: 800, color: "#8b949e", flexShrink: 0 }}>
                            {op.name.charAt(0).toUpperCase()}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontWeight: 500, fontSize: 14, color: "#8b949e", marginBottom: 2 }}>{op.name}</div>
                            <div style={{ fontSize: 12, color: "#8b949e" }}>{op.role} · inactif</div>
                          </div>
                          <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                            <button className="bg" onClick={() => toggleOperatorActif(op.id)} style={{ fontSize: 13, padding: "8px 10px" }} title="Réactiver">▶</button>
                            <button className="bgr" onClick={() => setDeleteOpConfirm(op)} style={{ fontSize: 15 }}>🗑</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {operators.length === 0 && (
                  <div className="card" style={{ padding: 40, textAlign: "center", color: "#8b949e" }}>
                    <div style={{ fontSize: 32, marginBottom: 10 }}>👥</div>
                    <div>Aucun salarié enregistré</div>
                  </div>
                )}

                {/* Info */}
                <div className="card" style={{ padding: 14, marginBottom: 8, display: "flex", gap: 10, alignItems: "flex-start" }}>
                  <span style={{ fontSize: 16, flexShrink: 0 }}>ℹ️</span>
                  <div style={{ fontSize: 12, color: "#8b949e", lineHeight: 1.5 }}>
                    Seuls les salariés <strong style={{ color: "#e6edf3" }}>actifs</strong> apparaissent dans la liste de sélection lors des entrées/sorties. Les inactifs ne sont pas supprimés et restent dans l'historique.
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── BOTTOM NAV ── */}
      <div className="bnav">
        {NAV_ITEMS.map(item => (
          <button key={item.id} className={`bnav-btn ${view === item.id ? "active" : ""}`} onClick={() => setView(item.id)}>
            {item.id === "commandes" && commandesEnAttente.length > 0 && <span className="bnav-dot" />}
            <span className="bnav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
