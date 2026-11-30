import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowUpRight, Box, ChevronDown, CircleHelp, CreditCard, FileBox,
  LayoutDashboard, LogOut, Menu, Package, RefreshCw, ShieldCheck, ShoppingBag,
  Truck, Users, X, Search, Plus, Pencil, Trash2, Upload
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "./lib/supabase";

const nav = [
  { label:"Vue générale", icon:LayoutDashboard, key:"overview" },
  { label:"Commandes", icon:ShoppingBag, key:"orders" },
  { label:"Produits", icon:Package, key:"products" },
  { label:"Stock", icon:Box, key:"stock" },
  { label:"Clients", icon:Users, key:"customers" },
  { label:"Coupons", icon:CreditCard, key:"coupons" },
  { label:"Livraisons", icon:Truck, key:"shipments" },
  { label:"Fichiers numériques", icon:FileBox, key:"digital" },
  { label:"Journal admin", icon:Activity, key:"audit" },
];
const money=(c,currency="EUR")=>new Intl.NumberFormat("fr-FR",{style:"currency",currency,maximumFractionDigits:2}).format(Number(c||0)/100);
const fmtDate=v=>v?new Date(v).toLocaleString("fr-FR"):"—";
const safeErr=e=>e?.message||"Une erreur est survenue.";

function Login({onLogin,busy,error}) {
 const [email,setEmail]=useState(""); const [password,setPassword]=useState("");
 return <main className="login-shell"><section className="login-card"><div className="brand-mark">L</div><p className="eyebrow">ESPACE SÉCURISÉ</p><h1>Administration</h1><p className="muted">Connectez-vous pour gérer votre boutique LURANIA.</p><form onSubmit={e=>{e.preventDefault();onLogin(email,password);}}><label>Adresse e-mail<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Mot de passe<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<p className="error">{error}</p>}<button className="primary full" disabled={busy}>{busy?"Connexion…":"Se connecter"} →</button></form><div className="secure-note"><ShieldCheck size={15}/> Accès réservé aux administrateurs autorisés</div></section></main>;
}
function Stat({label,value,note,icon:Icon}){return <article className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={18}/></span></div><strong>{value}</strong><div className="stat-note"><Activity size={14}/> {note}</div></article>}

export default function App(){
 const [session,setSession]=useState(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false);
 const [error,setError]=useState(""),[notice,setNotice]=useState(""),[page,setPage]=useState("overview"),[overview,setOverview]=useState(null),[overviewError,setOverviewError]=useState("");
 const [mobileNav,setMobileNav]=useState(false),[rows,setRows]=useState([]),[search,setSearch]=useState("");
 const [products,setProducts]=useState([]),[file,setFile]=useState(null);
 useEffect(()=>{if(!supabase){setLoading(false);return;}supabase.auth.getSession().then(({data})=>setSession(data.session));const {data:listener}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>listener.subscription.unsubscribe();},[]);
 useEffect(()=>{let active=true;(async()=>{if(!session){setLoading(false);return;}const {data,error:e}=await supabase.auth.getUser();if(!active)return;if(e||data.user?.app_metadata?.role!=="admin"){setError("Ce compte n'a pas les droits administrateur. Contactez le propriétaire.");await supabase.auth.signOut();setSession(null);}setLoading(false);})();return()=>{active=false};},[session]);
 async function loadOverview(){if(!session)return;setOverviewError("");const {data,error:e}=await supabase.functions.invoke("admin-overview",{method:"GET"});if(e){setOverviewError(e.message||"Impossible de charger les données.");return;}setOverview(data);}
 const configs={
  orders:["orders","*, order_items(*)"],products:["products","*"],stock:["product_inventory","*, products(name,product_type)"],
  customers:["profiles","id,full_name,avatar_url,created_at"],coupons:["coupons","*"],shipments:["shipments","*, orders(order_number,status,total_cents,currency)"],
  digital:["digital_assets","*, products(name)"],audit:["admin_audit_logs","*"]
 };
 async function loadRows(){if(!session||!configs[page])return;setBusy(true);setError("");try{const [table,select]=configs[page];const {data,error:e}=await supabase.from(table).select(select).order("created_at",{ascending:false}).limit(200);if(e)throw e;setRows(data||[]);}catch(e){setError(safeErr(e));}finally{setBusy(false);}}
 useEffect(()=>{if(!session)return;if(page==="overview")loadOverview();else loadRows();},[session,page]);
 useEffect(()=>{if(page==="digital"&&session)supabase.from("products").select("id,name").eq("product_type","digital").then(({data})=>setProducts(data||[]));},[page,session]);
 const login=async(email,password)=>{setBusy(true);setError("");const {error:e}=await supabase.auth.signInWithPassword({email,password});if(e)setError("Identifiants incorrects ou connexion impossible.");setBusy(false);};
 const logout=async()=>{await supabase.auth.signOut();setOverview(null);setRows([]);setPage("overview");};
 async function save(table,payload,id){setBusy(true);setError("");try{const q=id?supabase.from(table).update(payload).eq("id",id):supabase.from(table).insert(payload);const {error:e}=await q;if(e)throw e;setNotice("Modifications enregistrées.");await loadRows();}catch(e){setError(safeErr(e));}finally{setBusy(false);}}
 async function remove(table,id){if(!confirm("Confirmer la suppression ?"))return;const {error:e}=await supabase.from(table).delete().eq("id",id);if(e)setError(safeErr(e));else{setNotice("Élément supprimé.");loadRows();}}
 async function changeOrder(id,status){if(!confirm("Confirmer le changement de statut ?"))return;const {error:e}=await supabase.from("orders").update({status}).eq("id",id);if(e)setError(safeErr(e));else{setNotice("Statut de commande mis à jour.");loadRows();}}
 async function addProduct(){const name=prompt("Nom du produit");if(!name)return;const slug=prompt("Slug (sans espace)",name.toLowerCase().trim().replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,""));if(!slug)return;const price=Number(prompt("Prix en centimes (ex. 16000 = 160,00)", "0"));if(!Number.isFinite(price)||price<0)return setError("Prix invalide.");const type=prompt("Type : physical ou digital","physical");if(!["physical","digital"].includes(type))return setError("Type invalide.");const category=prompt("Catégorie","");const image_url=prompt("URL de l'image (facultatif)","");await save("products",{name,slug,brand:"LURANIA",category:category||"",price_cents:Math.round(price),currency:"EUR",product_type:type,image_url:image_url||null,is_active:false,images:[],variants:[]});}
 async function editProduct(p){const name=prompt("Nom",p.name);if(name===null)return;const price=Number(prompt("Prix en centimes",String(p.price_cents)));if(!Number.isFinite(price)||price<0)return setError("Prix invalide.");const image_url=prompt("URL image",p.image_url||"");const active=confirm("Publier ce produit ? (Annuler = brouillon)");await save("products",{name,price_cents:Math.round(price),image_url:image_url||null,is_active:active},p.id);}
 async function addCoupon(){const code=prompt("Code promo");if(!code)return;const type=prompt("Type : percentage ou fixed","percentage");if(!["percentage","fixed"].includes(type))return setError("Type invalide.");const value=Number(prompt(type==="percentage"?"Pourcentage (ex. 10)":"Montant en centimes","10"));if(!Number.isInteger(value)||value<=0)return setError("Valeur invalide.");await save("coupons",{code:code.toUpperCase().trim(),discount_type:type,discount_value:value,currency:"EUR",is_active:true,minimum_order_cents:0});}
 async function editCoupon(c){const active=confirm("Coupon actif ? OK = actif, Annuler = désactivé");await save("coupons",{is_active:active},c.id);}
 async function updateStock(r){const v=prompt("Nouvelle quantité en stock",String(r.stock_quantity));if(v===null)return;const n=Number(v);if(!Number.isInteger(n)||n<0)return setError("Quantité invalide.");await save("product_inventory",{stock_quantity:n},r.product_id);}
 async function editShipment(s){const carrier=prompt("Transporteur",s.carrier||"");if(carrier===null)return;const tracking_number=prompt("Numéro de suivi",s.tracking_number||"");if(tracking_number===null)return;const tracking_url=prompt("Lien de suivi",s.tracking_url||"");const status=prompt("Statut (unfulfilled, label_created, in_transit, delivered, exception, returned)",s.status||"unfulfilled");const allowed=["unfulfilled","label_created","in_transit","delivered","exception","returned"];if(!allowed.includes(status))return setError("Statut de livraison invalide.");await save("shipments",{carrier,tracking_number,tracking_url:tracking_url||null,status,shipped_at:status==="in_transit"?(s.shipped_at||new Date().toISOString()):s.shipped_at,delivered_at:status==="delivered"?(s.delivered_at||new Date().toISOString()):s.delivered_at},s.id);}
 async function createShipment(){const order_id=prompt("ID UUID de la commande à expédier");if(!order_id)return;await save("shipments",{order_id,status:"unfulfilled"});}
 async function uploadAsset(){if(!file)return setError("Choisis un fichier.");const product_id=document.getElementById("digital-product")?.value;if(!product_id)return setError("Choisis un produit numérique.");setBusy(true);try{const path=product_id+"/"+crypto.randomUUID()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");const {error:e}=await supabase.storage.from("digital-deliveries").upload(path,file,{upsert:false});if(e)throw e;const {error:dbError}=await supabase.from("digital_assets").insert({product_id,storage_path:path,file_name:file.name,is_active:true});if(dbError)throw dbError;setNotice("Fichier déposé dans le stockage privé.");setFile(null);await loadRows();}catch(e){setError(safeErr(e));}finally{setBusy(false);}}
 const filtered=useMemo(()=>rows.filter(r=>JSON.stringify(r).toLowerCase().includes(search.toLowerCase())),[rows,search]);
 if(!isSupabaseConfigured)return <main className="login-shell"><section className="login-card"><div className="brand-mark">L</div><h1>Configuration requise</h1><p className="muted">Ajoutez VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY dans les variables GitHub Actions.</p></section></main>;
 if(loading)return <div className="loading-screen"><div className="brand-mark">L</div><p>Vérification de l'accès…</p></div>;
 if(!session)return <Login onLogin={login} busy={busy} error={error}/>;
 const activeLabel=nav.find(n=>n.key===page)?.label||"Vue générale";
 const metrics=overview?.metrics||{},recent=overview?.recent_orders||[];
 const revenueRows=Object.entries(metrics.revenue_by_currency||{}).map(([currency,row])=>({currency,...row}));
 return <div className="app-shell">
  {mobileNav&&<button className="scrim" onClick={()=>setMobileNav(false)} aria-label="Fermer le menu"/>}
  <aside className={`sidebar ${mobileNav?"open":""}`}><div className="side-brand"><div className="brand-mark small">L</div><div><b>LURANIA</b><small>ADMINISTRATION</small></div><button className="icon-button close-nav" onClick={()=>setMobileNav(false)}><X/></button></div><div className="workspace"><span className="workspace-dot"/> Boutique principale <ChevronDown size={14}/></div><p className="nav-caption">GESTION</p><nav>{nav.map(item=><button key={item.key} className={page===item.key?"nav-item active":"nav-item"} onClick={()=>{setPage(item.key);setMobileNav(false);setSearch("");setError("");setNotice("");}}><item.icon size={18}/><span>{item.label}</span>{item.key==="orders"&&metrics.pending_orders>0&&<i>{metrics.pending_orders}</i>}</button>)}</nav><div className="sidebar-bottom"><div className="help-card"><CircleHelp size={18}/><b>Besoin d'aide ?</b><span>Centre d'assistance LURANIA</span></div><button className="profile" onClick={logout}><div className="avatar">{session.user.email?.[0]?.toUpperCase()||"A"}</div><div><b>Administrateur</b><small>{session.user.email}</small></div><LogOut size={17}/></button></div></aside>
  <main className="main-area"><header className="topbar"><button className="icon-button menu-toggle" onClick={()=>setMobileNav(true)}><Menu/></button><div className="breadcrumb">LURANIA <span>/</span> {activeLabel}</div><div className="top-actions"><span className="live-dot"/> Système connecté <button className="icon-button" onClick={()=>page==="overview"?loadOverview():loadRows()}><RefreshCw size={17}/></button></div></header>
   <div className="page-content"><div className="page-heading"><div><p className="eyebrow">ESPACE DE PILOTAGE</p><h1>{activeLabel}</h1><p className="muted">Gérez votre boutique LURANIA depuis cet espace sécurisé.</p></div><div className="date-chip">● Données en direct</div></div>
    {error&&<div className="error-box">{error}</div>}{notice&&<div className="notice">{notice}</div>}
    {page==="overview"?<><div className="stats-grid"><Stat label="Produits actifs" value={metrics.active_products??"—"} note="Catalogue publié" icon={Package}/><Stat label="Commandes" value={metrics.total_orders??"—"} note="Toutes périodes" icon={ShoppingBag}/><Stat label="En attente" value={metrics.pending_orders??"—"} note="À traiter" icon={Activity}/><Stat label="Clients" value={metrics.customers??"—"} note="Comptes enregistrés" icon={Users}/></div>{overviewError&&<div className="error-box">{overviewError}</div>}<section className="panel revenue-panel"><div><p className="eyebrow">PERFORMANCE</p><h2>Chiffre d'affaires</h2><p className="muted">Total des commandes payées</p></div><div className="revenue-values">{revenueRows.length?revenueRows.map(r=><strong key={r.currency}>{money(r.revenue_cents,r.currency)} <small>{r.currency} · {r.paid_orders||0} paiements</small></strong>):<strong>—</strong>}</div></section><section className="panel"><div className="panel-heading"><div><h2>Commandes récentes</h2><p className="muted">Dernières activités de la boutique</p></div><button className="text-button" onClick={()=>setPage("orders")}>Voir tout <ArrowUpRight size={15}/></button></div>{recent.length?<Table headers={["Commande","Statut","Date","Total"]} rows={recent.map(o=>[o.order_number||o.id,o.status,fmtDate(o.created_at),money(o.total_cents,o.currency)])}/>:<Empty text="Aucune commande récente."/ >}</section></>:
    <section className="panel">
     <div className="panel-heading"><div><h2>{activeLabel}</h2><p className="muted">{rows.length} élément(s) chargés · 200 maximum</p></div><div className="module-actions">{["products","coupons"].includes(page)&&<button className="primary small-button" onClick={page==="products"?addProduct:addCoupon}><Plus size={14}/> Ajouter</button>}{page==="shipments"&&<button className="primary small-button" onClick={createShipment}><Plus size={14}/> Créer</button>}</div></div>
     {["products","orders","customers","coupons","shipments","audit"].includes(page)&&<div className="searchbar"><Search size={15}/><input placeholder="Rechercher dans les résultats…" value={search} onChange={e=>setSearch(e.target.value)}/></div>}
     {busy?<Empty text="Chargement…"/>:page==="digital"? <><div className="upload-row"><select id="digital-product"><option value="">Produit numérique</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><input type="file" onChange={e=>setFile(e.target.files?.[0]||null)}/><button className="primary small-button" disabled={!file||busy} onClick={uploadAsset}><Upload size={14}/> Envoyer</button></div><ModuleTable page={page} rows={filtered} onEdit={editShipment} onDelete={remove} onOrder={changeOrder} onProduct={editProduct} onCoupon={editCoupon} onStock={updateStock}/></>:<ModuleTable page={page} rows={filtered} onEdit={editShipment} onDelete={remove} onOrder={changeOrder} onProduct={editProduct} onCoupon={editCoupon} onStock={updateStock}/>}
    </section>}
    <footer>© {new Date().getFullYear()} LURANIA · Administration sécurisée</footer>
   </div>
  </main>
 </div>;
}
function Empty({text}){return <div className="empty-state"><ShoppingBag size={23}/><b>{text}</b></div>}
function Table({headers,rows}){return <div className="table-wrap"><table><thead><tr>{headers.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((c,j)=><td key={j}>{c??"—"}</td>)}</tr>)}</tbody></table></div>}
function ModuleTable({page,rows,onDelete,onOrder,onProduct,onCoupon,onStock,onEdit}){
 if(!rows.length)return <Empty text="Aucun élément à afficher."/>;
 const render=(r)=>{switch(page){
 case "products":return <><td>{r.name}</td><td>{r.category||"—"}</td><td>{r.product_type}</td><td>{money(r.price_cents,r.currency)}</td><td>{r.is_active?"Publié":"Brouillon"}</td><td><button className="table-action" onClick={()=>onProduct(r)}><Pencil size={13}/> Modifier</button><button className="table-action danger-action" onClick={()=>onDelete("products",r.id)}><Trash2 size={13}/></button></td></>;
 case "orders":return <><td>{r.order_number||r.id}</td><td>{r.status}</td><td>{money(r.total_cents,r.currency)}</td><td>{fmtDate(r.created_at)}</td><td><select className="status-select" value={r.status} onChange={e=>onOrder(r.id,e.target.value)}><option value={r.status}>{r.status}</option>{["processing","shipped","delivered","cancelled"].filter(s=>s!==r.status).map(s=><option key={s} value={s}>{s}</option>)}</select></td></>;
 case "stock":return <><td>{r.products?.name||r.product_id}</td><td>{r.stock_quantity}</td><td>{r.reserved_quantity}</td><td>{Math.max(0,r.stock_quantity-r.reserved_quantity)}</td><td><button className="table-action" onClick={()=>onStock(r)}><Pencil size={13}/> Ajuster</button></td></>;
 case "customers":return <><td>{r.full_name||"—"}</td><td>{r.id}</td><td>{fmtDate(r.created_at)}</td></>;
 case "coupons":return <><td><b>{r.code}</b></td><td>{r.discount_type==="percentage"?r.discount_value+"%":money(r.discount_value,r.currency)}</td><td>{r.redeemed_count||0}/{r.max_redemptions||"∞"}</td><td>{r.is_active?"Actif":"Désactivé"}</td><td><button className="table-action" onClick={()=>onCoupon(r)}>Activer / désactiver</button><button className="table-action danger-action" onClick={()=>onDelete("coupons",r.id)}><Trash2 size={13}/></button></td></>;
 case "shipments":return <><td>{r.orders?.order_number||r.order_id}</td><td>{r.carrier||"—"}</td><td>{r.tracking_number||"—"}</td><td>{r.status}</td><td><button className="table-action" onClick={()=>onEdit(r)}><Pencil size={13}/> Modifier</button></td></>;
 case "digital":return <><td>{r.file_name}</td><td>{r.products?.name||r.product_id}</td><td>{r.is_active?"Actif":"Inactif"}</td><td><button className="table-action danger-action" onClick={()=>onDelete("digital_assets",r.id)}><Trash2 size={13}/> Retirer</button></td></>;
 case "audit":return <><td>{r.action}</td><td>{r.resource_type}</td><td>{r.resource_id||"—"}</td><td>{fmtDate(r.created_at)}</td></>;
 default:return null;
 }};
 const heads={products:["Produit","Catégorie","Type","Prix","Visibilité","Actions"],orders:["Référence","Statut","Total","Date","Changer statut"],stock:["Produit","Stock","Réservé","Disponible","Actions"],customers:["Nom","Identifiant","Inscrit le"],coupons:["Code","Remise","Utilisations","État","Actions"],shipments:["Commande","Transporteur","Suivi","Statut","Actions"],digital:["Fichier","Produit","État","Actions"],audit:["Action","Type","Ressource","Date"]}[page]||[];
 return <div className="table-wrap"><table><thead><tr>{heads.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={r.id||r.product_id||i}>{render(r)}</tr>)}</tbody></table></div>;
}
