import { useEffect, useState } from "react";
import {
  Activity, ArrowDownRight, ArrowUpRight, Box, ChevronDown, CircleHelp,
  CreditCard, FileBox, LayoutDashboard, LogOut, Menu, Package, RefreshCw,
  Search, Settings, ShieldCheck, ShoppingBag, Truck, Users, X
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "./lib/supabase";

const nav = [
  { label: "Vue générale", icon: LayoutDashboard, key: "overview" },
  { label: "Commandes", icon: ShoppingBag, key: "orders" },
  { label: "Produits", icon: Package, key: "products" },
  { label: "Stock", icon: Box, key: "stock" },
  { label: "Clients", icon: Users, key: "customers" },
  { label: "Coupons", icon: CreditCard, key: "coupons" },
  { label: "Livraisons", icon: Truck, key: "shipments" },
  { label: "Fichiers numériques", icon: FileBox, key: "digital" },
  { label: "Journal admin", icon: Activity, key: "audit" },
];
const money = (amount, currency) => new Intl.NumberFormat("fr-FR", {
  style: "currency", currency: currency || "EUR", maximumFractionDigits: 0
}).format(Number(amount || 0));

function Login({ onLogin, busy, error }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  return <main className="login-shell">
    <section className="login-card">
      <div className="brand-mark">L</div>
      <p className="eyebrow">ESPACE SÉCURISÉ</p>
      <h1>Administration</h1>
      <p className="muted">Connectez-vous pour gérer votre boutique LURANIA.</p>
      <form onSubmit={e => { e.preventDefault(); onLogin(email, password); }}>
        <label>Adresse e-mail<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="admin@lurania.com" /></label>
        <label>Mot de passe<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••••" /></label>
        {error && <p className="error">{error}</p>}
        <button className="primary full" disabled={busy}>{busy ? "Connexion…" : "Se connecter"} <span>→</span></button>
      </form>
      <div className="secure-note"><ShieldCheck size={15}/> Accès réservé aux administrateurs autorisés</div>
    </section>
  </main>;
}

function Stat({ label, value, note, icon: Icon, trend }) {
  return <article className="stat-card">
    <div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={18}/></span></div>
    <strong>{value}</strong>
    <div className="stat-note">{trend === "up" ? <ArrowUpRight size={14}/> : <Activity size={14}/>} {note}</div>
  </article>;
}

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [overviewError, setOverviewError] = useState("");
  const [mobileNav, setMobileNav] = useState(false);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({data}) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) { setLoading(false); return; }
    let active = true;
    (async () => {
      const { data, error: userError } = await supabase.auth.getUser();
      if (!active) return;
      if (userError || data.user?.app_metadata?.role !== "admin") {
        setError("Ce compte n'a pas les droits administrateur. Contactez le propriétaire.");
        await supabase.auth.signOut();
        setSession(null);
      }
      setLoading(false);
    })();
    return () => { active = false; };
  }, [session]);

  const loadOverview = async () => {
    if (!session || !supabase) return;
    setOverviewError("");
    const { data, error: fnError } = await supabase.functions.invoke("admin-overview", { method: "GET" });
    if (fnError) { setOverviewError(fnError.message || "Impossible de charger les données."); return; }
    setOverview(data);
  };

  useEffect(() => { if (session) loadOverview(); }, [session]);

  const login = async (email, password) => {
    setBusy(true); setError("");
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    if (authError) setError("Identifiants incorrects ou connexion impossible.");
    setBusy(false);
  };

  const logout = async () => { await supabase.auth.signOut(); setOverview(null); setPage("overview"); };

  if (!isSupabaseConfigured) return <main className="login-shell"><section className="login-card"><div className="brand-mark">L</div><h1>Configuration requise</h1><p className="muted">Ajoutez VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY dans les variables d'environnement.</p></section></main>;
  if (loading) return <div className="loading-screen"><div className="brand-mark">L</div><p>Vérification de l'accès…</p></div>;
  if (!session) return <Login onLogin={login} busy={busy} error={error}/>;

  const activeLabel = nav.find(n => n.key === page)?.label || "Vue générale";
  const metrics = overview?.metrics || {};\n  const recent = overview?.recent_orders || [];\n  const revenueRows = Object.entries(metrics.revenue_by_currency || {}).map(([currency, row]) => ({ currency, revenue_cents: row.revenue_cents, paid_orders: row.paid_orders }));

  return <div className="app-shell">
    {mobileNav && <button className="scrim" aria-label="Fermer le menu" onClick={()=>setMobileNav(false)} />}
    <aside className={`sidebar ${mobileNav ? "open" : ""}`}>
      <div className="side-brand"><div className="brand-mark small">L</div><div><b>LURANIA</b><small>ADMINISTRATION</small></div><button className="icon-button close-nav" onClick={()=>setMobileNav(false)}><X/></button></div>
      <div className="workspace"><span className="workspace-dot"/><span>Boutique principale</span><ChevronDown size={14}/></div>
      <p className="nav-caption">GESTION</p>
      <nav>{nav.map(item => <button key={item.key} className={page===item.key?"nav-item active":"nav-item"} onClick={()=>{setPage(item.key);setMobileNav(false);}}><item.icon size={18}/><span>{item.label}</span>{item.key==="orders" && metrics.pending_orders>0 && <i>{overview.pending_orders}</i>}</button>)}</nav>
      <div className="sidebar-bottom"><button className="nav-item" onClick={()=>setPage("settings")}><Settings size={18}/> Paramètres</button><div className="help-card"><CircleHelp size={18}/><b>Besoin d'aide ?</b><span>Centre d'assistance LURANIA</span></div><button className="profile" onClick={logout}><div className="avatar">{session.user.email?.[0]?.toUpperCase() || "A"}</div><div><b>Administrateur</b><small>{session.user.email}</small></div><LogOut size={17}/></button></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><button className="icon-button menu-toggle" onClick={()=>setMobileNav(true)}><Menu/></button><div className="breadcrumb">LURANIA <span>/</span> {activeLabel}</div><div className="top-actions"><span className="live-dot"/> Système connecté <button className="icon-button" onClick={loadOverview} title="Actualiser"><RefreshCw size={17}/></button></div></header>
      <div className="page-content">
        <div className="page-heading"><div><p className="eyebrow">ESPACE DE PILOTAGE</p><h1>{activeLabel}</h1><p className="muted">{page==="overview"?"Voici ce qui se passe dans votre boutique aujourd'hui.":"Gérez cette section depuis votre espace d'administration."}</p></div><div className="date-chip">● Données en direct</div></div>
        {page==="overview" ? <>
          {overviewError && <div className="notice error-box">{overviewError} <button onClick={loadOverview}>Réessayer</button></div>}
          <div className="stats-grid">
            <Stat label="Produits actifs" value={metrics.active_products ?? "—"} note="Catalogue publié" icon={Package}/>
            <Stat label="Commandes" value={metrics.total_orders ?? "—"} note="Toutes périodes" icon={ShoppingBag}/>
            <Stat label="En attente" value={metrics.pending_orders ?? "—"} note="À traiter" icon={Activity}/>
            <Stat label="Clients" value={metrics.customers ?? "—"} note="Comptes enregistrés" icon={Users}/>
          </div>
          <section className="panel revenue-panel"><div><p className="eyebrow">PERFORMANCE</p><h2>Chiffre d'affaires</h2><p className="muted">Total des commandes payées</p></div><div className="revenue-values">{revenueRows.length ? revenueRows.map((r,i)=><strong key={i}>{money((r.revenue_cents || 0) / 100, r.currency)} <small>{r.currency}</small></strong>) : <strong>—</strong>}</div></section>
          <section className="panel"><div className="panel-heading"><div><h2>Commandes récentes</h2><p className="muted">Les dernières activités de la boutique</p></div><button className="text-button" onClick={()=>setPage("orders")}>Voir tout <ArrowUpRight size={15}/></button></div>
            {recent.length ? <div className="table-wrap"><table><thead><tr><th>Commande</th><th>Client</th><th>Date</th><th>Statut</th><th>Total</th></tr></thead><tbody>{recent.map((o,i)=><tr key={o.id||i}><td>#{o.order_number || String(o.id||"").slice(0,8)}</td><td>{o.customer_email||o.email||"—"}</td><td>{o.created_at?new Date(o.created_at).toLocaleDateString("fr-FR"):"—"}</td><td><span className="status">{o.status||"—"}</span></td><td>{money((o.total_cents || 0) / 100,o.currency)}</td></tr>)}</tbody></table></div> : <div className="empty-state"><ShoppingBag size={24}/><b>Aucune commande récente</b><span>Les nouvelles commandes apparaîtront ici.</span></div>}
          </section>
        </> : <section className="panel module-panel"><div className="module-icon"><ShieldCheck size={22}/></div><h2>{activeLabel}</h2><p className="muted">L'accès sécurisé est prêt. L'interface de gestion détaillée de ce module sera ajoutée dans la prochaine étape.</p><span className="status">Module en préparation</span></section>}
        <footer>© {new Date().getFullYear()} LURANIA · Administration sécurisée</footer>
      </div>
    </main>
  </div>;
}
