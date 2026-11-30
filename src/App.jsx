import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowUpRight, Box, ChevronDown, CircleHelp, CreditCard, FileBox,
  LayoutDashboard, LogOut, Menu, Package, RefreshCw, ShieldCheck, ShoppingBag,
  Truck, Users, X, Search, Plus, Pencil, Trash2, Upload, Globe2
} from "lucide-react";
import { isSupabaseConfigured, supabase } from "./lib/supabase";
import LiveView from "./LiveView";

const nav = [
  { label:"Vue générale", icon:LayoutDashboard, key:"overview" },
  { label:"Vue en direct", icon:Globe2, key:"live" },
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
const ADMIN_USERNAME = "#fromasbath";
const ADMIN_AUTH_EMAIL = "asbathismael@gmail.com";
const PUBLIC_STORE_URL = "https://offstep.github.io/Ania-web-project-/";

function GoogleMark(){return <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.93c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.4 37.98 46.98 31.93 46.98 24.55Z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19Z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-6c-2.14 1.44-4.89 2.3-8.17 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z"/></svg>}
function TelegramMark(){return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.8 4.2 18.5 20c-.25 1.12-.91 1.4-1.84.87l-5.08-3.74-2.45 2.36c-.27.27-.5.5-1.02.5l.36-5.16 9.4-8.5c.41-.36-.09-.56-.63-.2L5.62 13.4.6 11.83c-1.09-.34-1.11-1.09.23-1.62L20.48 2.7c.9-.33 1.69.22 1.32 1.5Z"/></svg>}
function Login({onLogin,onSocialLogin,busy,error}) {
 const [username,setUsername]=useState(""); const [password,setPassword]=useState("");
 return <main className="login-shell"><section className="login-card"><div className="brand-mark">L</div><p className="eyebrow">ESPACE SÉCURISÉ</p><h1>Administration</h1><p className="muted">Connectez-vous pour gérer votre boutique LURANIA.</p><form onSubmit={e=>{e.preventDefault();onLogin(username,password);}}><label>Nom d’utilisateur<input type="text" autoComplete="username" required value={username} onChange={e=>setUsername(e.target.value)} placeholder="#fromasbath"/></label><label>Mot de passe<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<p className="error">{error}</p>}<button className="primary full" disabled={busy}>{busy?"Connexion…":"Se connecter"} →</button></form><div className="login-divider"><span>OU CONTINUER AVEC</span></div><div className="social-login"><button type="button" className="social-button" disabled={busy} onClick={()=>onSocialLogin("google")}><GoogleMark/><span>Google</span></button><button type="button" className="social-button" disabled={busy} onClick={()=>onSocialLogin("custom:telegram")}><TelegramMark/><span>Telegram</span></button></div><div className="secure-note"><ShieldCheck size={15}/> Accès réservé aux administrateurs autorisés</div></section></main>;
}
function Stat({label,value,note,icon:Icon}){return <article className="stat-card"><div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={18}/></span></div><strong>{value}</strong><div className="stat-note"><Activity size={14}/> {note}</div></article>}

export default function App(){
 const [session,setSession]=useState(null),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[showDestination,setShowDestination]=useState(false);
 const [error,setError]=useState(""),[notice,setNotice]=useState(""),[page,setPage]=useState("overview"),[overview,setOverview]=useState(null),[overviewError,setOverviewError]=useState("");
 const [mobileNav,setMobileNav]=useState(false),[rows,setRows]=useState([]),[search,setSearch]=useState("");
 const [editor,setEditor]=useState(null);
 const [products,setProducts]=useState([]),[file,setFile]=useState(null); const [productForm,setProductForm]=useState(null),[productImage,setProductImage]=useState(null),[digitalFile,setDigitalFile]=useState(null),[imagePreview,setImagePreview]=useState("");
 useEffect(()=>{if(!supabase){setLoading(false);return;}supabase.auth.getSession().then(({data})=>setSession(data.session));const {data:listener}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>listener.subscription.unsubscribe();},[]);
 useEffect(()=>{let active=true;(async()=>{if(!session){setShowDestination(false);setLoading(false);return;}const {data,error:e}=await supabase.auth.getUser();if(!active)return;if(e||data.user?.app_metadata?.role!=="admin"){setError("Ce compte n'a pas les droits administrateur. Contactez le propriétaire.");await supabase.auth.signOut();setSession(null);setShowDestination(false);}else{setShowDestination(true);}setLoading(false);})();return()=>{active=false};},[session]);
 async function loadOverview(){if(!session)return;setOverviewError("");const {data,error:e}=await supabase.functions.invoke("admin-overview",{method:"GET"});if(e){setOverviewError(e.message||"Impossible de charger les données.");return;}setOverview(data);}
 const configs={
  orders:["orders","*, order_items(*)"],products:["products","*"],stock:["product_inventory","*, products(name,product_type)"],
  customers:["profiles","id,full_name,avatar_url,created_at"],coupons:["coupons","*"],shipments:["shipments","*, orders(order_number,status,total_cents,currency)"],
  digital:["digital_assets","*, products(name)"],audit:["admin_audit_logs","*"]
 };
 async function loadRows(){if(!session||!configs[page])return;setBusy(true);setError("");try{const [table,select]=configs[page];const {data,error:e}=await supabase.from(table).select(select).order("created_at",{ascending:false}).limit(200);if(e)throw e;setRows(data||[]);}catch(e){setError(safeErr(e));}finally{setBusy(false);}}
 useEffect(()=>{if(!session)return;if(page==="overview")loadOverview();else loadRows();},[session,page]);
 useEffect(()=>{if(page==="digital"&&session)supabase.from("products").select("id,name").eq("product_type","digital").then(({data})=>setProducts(data||[]));},[page,session]);
 const login=async(username,password)=>{setBusy(true);setError("");if(username.trim()!==ADMIN_USERNAME){setError("Identifiants incorrects ou connexion impossible.");setBusy(false);return;}const {error:e}=await supabase.auth.signInWithPassword({email:ADMIN_AUTH_EMAIL,password});if(e)setError("Identifiants incorrects ou connexion impossible.");setBusy(false);};
 const socialLogin=async(provider)=>{setBusy(true);setError("");const redirectTo=new URL(import.meta.env.BASE_URL,window.location.origin).toString();const options={provider,options:{redirectTo}};if(provider==="google")options.options.queryParams={prompt:"select_account"};const {error:e}=await supabase.auth.signInWithOAuth(options);if(e){setError(provider==="google"?"Connexion Google indisponible. Vérifiez que Google OAuth est activé dans Supabase.":"Connexion Telegram indisponible. Vérifiez que le fournisseur custom:telegram est configuré dans Supabase.");setBusy(false);}};
 const logout=async()=>{await supabase.auth.signOut();setOverview(null);setRows([]);setPage("overview");};
 async function save(table,payload,id){setBusy(true);setError("");try{const key=table==="product_inventory"?"product_id":"id";const q=id?supabase.from(table).update(payload).eq(key,id):supabase.from(table).insert(payload);const {error:e}=await q;if(e)throw e;if(table==="products"&&!id&&payload.product_type==="physical"){const {data:created}=await supabase.from("products").select("id").eq("slug",payload.slug).maybeSingle();if(created?.id)await supabase.from("product_inventory").upsert({product_id:created.id,stock_quantity:0,reserved_quantity:0});}setNotice("Modifications enregistrées.");await loadRows();}catch(e){setError(safeErr(e));}finally{setBusy(false);}}
 async function performDelete(table,id){if(table==="digital_assets"){const {data:asset}=await supabase.from("digital_assets").select("storage_path").eq("id",id).maybeSingle();if(asset?.storage_path){const {error:storageError}=await supabase.storage.from("digital-deliveries").remove([asset.storage_path]);if(storageError)throw storageError;}}const {error:e}=await supabase.from(table).delete().eq("id",id);if(e)throw e;setNotice("Élément supprimé.");await loadRows();}
 async function remove(table,id){setEditor({kind:"delete",record:{table,id},values:{}});}
 function changeOrder(id,status){setEditor({kind:"order",record:{id},values:{status}});}
 function blankProduct(){return {name:"",slug:"",brand:"LURANIA",category:"",description:"",price:"",currency:"EUR",product_type:"physical",is_active:false};}
 function startAddProduct(){setProductForm(blankProduct());setProductImage(null);setDigitalFile(null);setImagePreview("");setError("");}
 function editProduct(p){setProductForm({...blankProduct(),...p,price:String((Number(p.price_cents)||0)/100)});setProductImage(null);setDigitalFile(null);setImagePreview(p.image_url||"");setError("");}
 async function submitProduct(e){e.preventDefault();if(!productForm)return;const price=Number(String(productForm.price).replace(",","."));if(!productForm.name.trim())return setError("Le nom est obligatoire.");if(!Number.isFinite(price)||price<0)return setError("Prix invalide.");setBusy(true);setError("");try{
 const slug=(productForm.slug||productForm.name).toLowerCase().trim().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/(^-|-$)/g,"");let image_url=productForm.image_url||null;
 if(productImage){const path="products/"+crypto.randomUUID()+"-"+productImage.name.replace(/[^a-zA-Z0-9._-]/g,"_");const {error:e}=await supabase.storage.from("product-media").upload(path,productImage);if(e)throw e;image_url=supabase.storage.from("product-media").getPublicUrl(path).data.publicUrl;}
 const payload={name:productForm.name.trim(),slug,brand:productForm.brand||"LURANIA",category:productForm.category||"",description:productForm.description||"",price_cents:Math.round(price*100),currency:productForm.currency||"EUR",product_type:productForm.product_type,image_url,is_active:!!productForm.is_active};let id=productForm.id;
 if(id){const {error:e}=await supabase.from("products").update(payload).eq("id",id);if(e)throw e;}else{const {data,error:e}=await supabase.from("products").insert(payload).select("id").single();if(e)throw e;id=data.id;}
 if(productForm.product_type==="physical"){const {error:e}=await supabase.from("product_inventory").upsert({product_id:id,stock_quantity:0,reserved_quantity:0});if(e)throw e;}
 if(productForm.product_type==="digital"&&digitalFile){const path=id+"/"+crypto.randomUUID()+"-"+digitalFile.name.replace(/[^a-zA-Z0-9._-]/g,"_");const {error:e}=await supabase.storage.from("digital-deliveries").upload(path,digitalFile);if(e)throw e;const {error:de}=await supabase.from("digital_assets").insert({product_id:id,storage_path:path,file_name:digitalFile.name,is_active:true});if(de)throw de;}
 setNotice("Produit enregistré.");setProductForm(null);setProductImage(null);setDigitalFile(null);setImagePreview("");await loadRows();
 }catch(e){setError(safeErr(e));}finally{setBusy(false);}}

 function openEditor(kind,record=null){
  const r=record||{};
  if(kind==="coupon")setEditor({kind,record,values:{code:r.code||"",discount_type:r.discount_type||"percentage",discount_value:r.discount_value??10,currency:r.currency||"EUR",starts_at:r.starts_at?new Date(r.starts_at).toISOString().slice(0,16):"",expires_at:r.expires_at?new Date(r.expires_at).toISOString().slice(0,16):"",max_redemptions:r.max_redemptions??"",minimum_order_cents:r.minimum_order_cents??0,is_active:r.is_active??true}});
  if(kind==="stock")setEditor({kind,record,values:{stock_quantity:r.stock_quantity??0}});
  if(kind==="shipment")setEditor({kind,record,values:{order_id:r.order_id||"",carrier:r.carrier||"",tracking_number:r.tracking_number||"",tracking_url:r.tracking_url||"",status:r.status||"unfulfilled",admin_note:r.admin_note||""}});
 }
 const changeEditor=(key,value)=>setEditor(v=>({...v,values:{...v.values,[key]:value}}));
 async function submitEditor(e){
  e.preventDefault();if(!editor)return;const {kind,record,values:v}=editor;
  if(kind==="coupon"){
   const value=Number(v.discount_value),type=v.discount_type;
   if(!v.code.trim()||!Number.isInteger(value)||value<=0||(type==="percentage"&&value>100))return setError("Vérifie le code et la valeur de la remise.");
   const payload={code:v.code.trim().toUpperCase(),discount_type:type,discount_value:value,currency:v.currency,starts_at:v.starts_at?new Date(v.starts_at).toISOString():null,expires_at:v.expires_at?new Date(v.expires_at).toISOString():null,max_redemptions:v.max_redemptions===""?null:Number(v.max_redemptions),minimum_order_cents:Number(v.minimum_order_cents)||0,is_active:!!v.is_active};
   await save("coupons",payload,record?.id);
  }
  if(kind==="stock"){
   const n=Number(v.stock_quantity);if(!Number.isInteger(n)||n<0)return setError("La quantité doit être un entier positif.");
   await save("product_inventory",{stock_quantity:n},record.product_id);
  }

  if(kind==="order"){
   const allowed=["processing","shipped","delivered","cancelled"];
   if(!allowed.includes(v.status))return setError("Statut de commande invalide.");
   setBusy(true);const {error:e}=await supabase.from("orders").update({status:v.status}).eq("id",record.id);setBusy(false);
   if(e)return setError(safeErr(e));setNotice("Statut de commande mis à jour.");await loadRows();
  }
  if(kind==="delete"){
   setBusy(true);try{await performDelete(record.table,record.id);}catch(err){setError(safeErr(err));}finally{setBusy(false);}
  }
  if(kind==="shipment"){
   if(!record&&!v.order_id.trim())return setError("L'identifiant de commande est obligatoire.");
   const allowed=["unfulfilled","label_created","in_transit","delivered","exception","returned"];
   if(!allowed.includes(v.status))return setError("Statut de livraison invalide.");
   const payload={carrier:v.carrier.trim()||null,tracking_number:v.tracking_number.trim()||null,tracking_url:v.tracking_url.trim()||null,status:v.status,admin_note:v.admin_note.trim()||null};
   if(!record)payload.order_id=v.order_id.trim();
   if(v.status==="in_transit")payload.shipped_at=record?.shipped_at||new Date().toISOString();
   if(v.status==="delivered")payload.delivered_at=record?.delivered_at||new Date().toISOString();
   await save("shipments",payload,record?.id);
  }
  setEditor(null);
 }
 function addCoupon(){openEditor("coupon");}
 function editCoupon(r){openEditor("coupon",r);}
 function updateStock(r){openEditor("stock",r);}
 function editShipment(r){openEditor("shipment",r);}
 function createShipment(){openEditor("shipment");}
 async function uploadAsset(){if(!file)return setError("Choisis un fichier.");const product_id=document.getElementById("digital-product")?.value;if(!product_id)return setError("Choisis un produit numérique.");setBusy(true);try{const path=product_id+"/"+crypto.randomUUID()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");const {error:e}=await supabase.storage.from("digital-deliveries").upload(path,file,{upsert:false});if(e)throw e;const {error:dbError}=await supabase.from("digital_assets").insert({product_id,storage_path:path,file_name:file.name,is_active:true});if(dbError)throw dbError;setNotice("Fichier déposé dans le stockage privé.");setFile(null);await loadRows();}catch(e){setError(safeErr(e));}finally{setBusy(false);}}
 const filtered=useMemo(()=>rows.filter(r=>JSON.stringify(r).toLowerCase().includes(search.toLowerCase())),[rows,search]);
 if(!isSupabaseConfigured)return <main className="login-shell"><section className="login-card"><div className="brand-mark">L</div><h1>Configuration requise</h1><p className="muted">Ajoutez VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY dans les variables GitHub Actions.</p></section></main>;
 if(loading)return <div className="loading-screen"><div className="brand-mark">L</div><p>Vérification de l'accès…</p></div>;
 if(!session)return <Login onLogin={login} onSocialLogin={socialLogin} busy={busy} error={error}/>;
 if(showDestination)return <main className="login-shell"><section className="login-card"><div className="brand-mark">L</div><p className="eyebrow">ACCÈS ADMINISTRATEUR CONFIRMÉ</p><h1>Où souhaitez-vous aller ?</h1><p className="muted">Votre compte administrateur est reconnu. Choisissez votre espace LURANIA.</p><button className="primary full" onClick={()=>setShowDestination(false)}>Administration <ArrowUpRight size={17}/></button><button className="social-button full" style={{marginTop:12,justifyContent:"center"}} onClick={()=>window.location.assign(PUBLIC_STORE_URL)}><ShoppingBag size={18}/> Boutique publique <ArrowUpRight size={17}/></button><button className="text-button" style={{marginTop:18}} onClick={logout}>Se déconnecter</button></section></main>;
 const activeLabel=nav.find(n=>n.key===page)?.label||"Vue générale";
 const metrics=overview?.metrics||{},recent=overview?.recent_orders||[];
 const revenueRows=Object.entries(metrics.revenue_by_currency||{}).map(([currency,row])=>({currency,...row}));
 return <div className="app-shell">
  {mobileNav&&<button className="scrim" onClick={()=>setMobileNav(false)} aria-label="Fermer le menu"/>}
  <aside className={`sidebar ${mobileNav?"open":""}`}><div className="side-brand"><div className="brand-mark small">L</div><div><b>LURANIA</b><small>ADMINISTRATION</small></div><button className="icon-button close-nav" onClick={()=>setMobileNav(false)}><X/></button></div><div className="workspace"><span className="workspace-dot"/> Boutique principale <ChevronDown size={14}/></div><p className="nav-caption">GESTION</p><nav>{nav.map(item=><button key={item.key} className={page===item.key?"nav-item active":"nav-item"} onClick={()=>{setPage(item.key);setMobileNav(false);setSearch("");setError("");setNotice("");}}><item.icon size={18}/><span>{item.label}</span>{item.key==="orders"&&metrics.pending_orders>0&&<i>{metrics.pending_orders}</i>}</button>)}</nav><div className="sidebar-bottom"><div className="help-card"><CircleHelp size={18}/><b>Besoin d'aide ?</b><span>Centre d'assistance LURANIA</span></div><button className="profile" onClick={logout}><div className="avatar">{session.user.email?.[0]?.toUpperCase()||"A"}</div><div><b>Administrateur</b><small>{session.user.email}</small></div><LogOut size={17}/></button></div></aside>
  <main className="main-area"><header className="topbar"><button className="icon-button menu-toggle" onClick={()=>setMobileNav(true)}><Menu/></button><div className="breadcrumb">LURANIA <span>/</span> {activeLabel}</div><div className="top-actions"><span className="live-dot"/> Système connecté <button className="icon-button" onClick={()=>page==="overview"?loadOverview():loadRows()}><RefreshCw size={17}/></button></div></header>
   <div className="page-content"><div className="page-heading"><div><p className="eyebrow">ESPACE DE PILOTAGE</p><h1>{activeLabel}</h1><p className="muted">Gérez votre boutique LURANIA depuis cet espace sécurisé.</p></div><div className="date-chip">● Données en direct</div></div>
    {error&&<div className="error-box">{error}</div>}{notice&&<div className="notice">{notice}</div>}
    {page==="live"?<LiveView/>:page==="overview"?<><div className="stats-grid"><Stat label="Produits actifs" value={metrics.active_products??"—"} note="Catalogue publié" icon={Package}/><Stat label="Commandes" value={metrics.total_orders??"—"} note="Toutes périodes" icon={ShoppingBag}/><Stat label="En attente" value={metrics.pending_orders??"—"} note="À traiter" icon={Activity}/><Stat label="Clients" value={metrics.customers??"—"} note="Comptes enregistrés" icon={Users}/></div>{overviewError&&<div className="error-box">{overviewError}</div>}<section className="panel revenue-panel"><div><p className="eyebrow">PERFORMANCE</p><h2>Chiffre d'affaires</h2><p className="muted">Total des commandes payées</p></div><div className="revenue-values">{revenueRows.length?revenueRows.map(r=><strong key={r.currency}>{money(r.revenue_cents,r.currency)} <small>{r.currency} · {r.paid_orders||0} paiements</small></strong>):<strong>—</strong>}</div></section><section className="panel"><div className="panel-heading"><div><h2>Commandes récentes</h2><p className="muted">Dernières activités de la boutique</p></div><button className="text-button" onClick={()=>setPage("orders")}>Voir tout <ArrowUpRight size={15}/></button></div>{recent.length?<Table headers={["Commande","Statut","Date","Total"]} rows={recent.map(o=>[o.order_number||o.id,o.status,fmtDate(o.created_at),money(o.total_cents,o.currency)])}/>:<Empty text="Aucune commande récente."/ >}</section></>:
    <section className="panel">
     <div className="panel-heading"><div><h2>{activeLabel}</h2><p className="muted">{rows.length} élément(s) chargés · 200 maximum</p></div><div className="module-actions">{["products","coupons"].includes(page)&&<button className="primary small-button" onClick={page==="products"?startAddProduct:addCoupon}><Plus size={14}/> Ajouter</button>}{page==="shipments"&&<button className="primary small-button" onClick={createShipment}><Plus size={14}/> Créer</button>}</div></div>
     {["products","orders","customers","coupons","shipments","audit"].includes(page)&&<div className="searchbar"><Search size={15}/><input placeholder="Rechercher dans les résultats…" value={search} onChange={e=>setSearch(e.target.value)}/></div>}
     {page==="products"&&productForm&&<form className="product-editor" onSubmit={submitProduct}>
      <div className="editor-heading"><div><p className="eyebrow">{productForm.id?"MODIFICATION":"NOUVEAU PRODUIT"}</p><h2>{productForm.id?"Modifier le produit":"Ajouter un produit"}</h2><p className="muted">Informations et fichiers du produit.</p></div><button type="button" className="text-button" onClick={()=>setProductForm(null)}>Fermer ✕</button></div>
      <div className="type-picker"><button type="button" className={productForm.product_type==="physical"?"type-choice selected":"type-choice"} onClick={()=>setProductForm({...productForm,product_type:"physical"})}><Package/><b>Produit physique</b><small>Stock et variantes</small></button><button type="button" className={productForm.product_type==="digital"?"type-choice selected":"type-choice"} onClick={()=>setProductForm({...productForm,product_type:"digital"})}><FileBox/><b>Produit numérique</b><small>Fichier à télécharger</small></button></div>
      <div className="editor-grid"><label>Nom du produit *<input required value={productForm.name} onChange={e=>setProductForm({...productForm,name:e.target.value,slug:productForm.slug||e.target.value.toLowerCase().replace(/[^a-z0-9]+/g,"-")})}/></label><label>Slug<input value={productForm.slug||""} onChange={e=>setProductForm({...productForm,slug:e.target.value})}/></label><label>Catégorie<input value={productForm.category||""} onChange={e=>setProductForm({...productForm,category:e.target.value})}/></label><label>Marque<input value={productForm.brand||""} onChange={e=>setProductForm({...productForm,brand:e.target.value})}/></label><label>Prix *<input required type="number" min="0" step="0.01" value={productForm.price} onChange={e=>setProductForm({...productForm,price:e.target.value})}/></label><label>Devise<select value={productForm.currency||"EUR"} onChange={e=>setProductForm({...productForm,currency:e.target.value})}><option>EUR</option><option>USD</option><option>XOF</option></select></label></div>
      <label className="editor-wide">Description<textarea rows="3" value={productForm.description||""} onChange={e=>setProductForm({...productForm,description:e.target.value})}/></label>
      <div className="file-upload-grid"><label className="file-drop"><span><Upload/><b>Image du produit</b><small>JPG, PNG, WebP</small></span><input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0]||null;setProductImage(f);if(f)setImagePreview(URL.createObjectURL(f));}}/>{imagePreview&&<img src={imagePreview} alt="Aperçu"/>}</label>
      {productForm.product_type==="digital"?<label className="file-drop"><span><FileBox/><b>Fichier numérique</b><small>PDF, ZIP ou autre fichier</small></span><input type="file" onChange={e=>setDigitalFile(e.target.files?.[0]||null)}/>{digitalFile&&<small>{digitalFile.name}</small>}</label>:<div className="physical-note"><Package/><b>Stock initial : 0</b><span>Vous pourrez ajuster le stock depuis la rubrique Stock.</span></div>}</div>
      <label className="publish-toggle"><input type="checkbox" checked={!!productForm.is_active} onChange={e=>setProductForm({...productForm,is_active:e.target.checked})}/> Publier immédiatement</label>
      <div className="editor-actions"><button type="button" className="social-button" onClick={()=>setProductForm(null)}>Annuler</button><button className="primary" disabled={busy}>{busy?"Enregistrement…":"Enregistrer le produit"}</button></div>
     </form>}
     {busy&&!productForm?<Empty text="Chargement…"/>:page==="digital"? <><div className="upload-row"><select id="digital-product"><option value="">Produit numérique</option>{products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select><input type="file" onChange={e=>setFile(e.target.files?.[0]||null)}/><button className="primary small-button" disabled={!file||busy} onClick={uploadAsset}><Upload size={14}/> Envoyer</button></div><ModuleTable page={page} rows={filtered} onEdit={editShipment} onDelete={remove} onOrder={changeOrder} onProduct={editProduct} onCoupon={editCoupon} onStock={updateStock}/></>:<ModuleTable page={page} rows={filtered} onEdit={editShipment} onDelete={remove} onOrder={changeOrder} onProduct={editProduct} onCoupon={editCoupon} onStock={updateStock}/ >}
    </section>}

    {editor&&<div className="admin-modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)setEditor(null);}}>
     <form className="admin-modal" onSubmit={submitEditor}>
      <div className="editor-heading"><div><p className="eyebrow">FORMULAIRE DE GESTION</p><h2>{editor.kind==="coupon"?(editor.record?"Modifier le coupon":"Créer un coupon"):editor.kind==="stock"?"Ajuster le stock":editor.kind==="order"?"Modifier le statut de commande":editor.kind==="delete"?"Confirmer la suppression":editor.record?"Modifier la livraison":"Créer une livraison"}</h2></div><button type="button" className="text-button" onClick={()=>setEditor(null)}>Fermer ✕</button></div>
      {editor.kind==="coupon"&&<div className="editor-grid">
       <label>Code promo *<input required value={editor.values.code} onChange={e=>changeEditor("code",e.target.value.toUpperCase())}/></label>
       <label>Type de remise<select value={editor.values.discount_type} onChange={e=>changeEditor("discount_type",e.target.value)}><option value="percentage">Pourcentage</option><option value="fixed">Montant fixe (centimes)</option></select></label>
       <label>Valeur *<input required type="number" min="1" max={editor.values.discount_type==="percentage"?100:undefined} value={editor.values.discount_value} onChange={e=>changeEditor("discount_value",e.target.value)}/></label>
       <label>Devise<select value={editor.values.currency} onChange={e=>changeEditor("currency",e.target.value)}><option>EUR</option><option>USD</option><option>XOF</option></select></label>
       <label>Début<input type="datetime-local" value={editor.values.starts_at} onChange={e=>changeEditor("starts_at",e.target.value)}/></label>
       <label>Expiration<input type="datetime-local" value={editor.values.expires_at} onChange={e=>changeEditor("expires_at",e.target.value)}/></label>
       <label>Nombre maximum d'utilisations<input type="number" min="1" value={editor.values.max_redemptions} onChange={e=>changeEditor("max_redemptions",e.target.value)}/></label>
       <label>Commande minimum (centimes)<input type="number" min="0" value={editor.values.minimum_order_cents} onChange={e=>changeEditor("minimum_order_cents",e.target.value)}/></label>
       <label className="publish-toggle"><input type="checkbox" checked={!!editor.values.is_active} onChange={e=>changeEditor("is_active",e.target.checked)}/> Coupon actif</label>
      </div>}
      {editor.kind==="order"&&<label>Nouveau statut<select value={editor.values.status} onChange={e=>changeEditor("status",e.target.value)}>{![ "processing","shipped","delivered","cancelled" ].includes(editor.values.status)&&<option value={editor.values.status}>{editor.values.status}</option>}{["processing","shipped","delivered","cancelled"].map(s=><option key={s} value={s}>{s}</option>)}</select></label>}
      {editor.kind==="delete"&&<p className="muted">Confirmer la suppression de cet élément ? Cette action est définitive.</p>}
      {editor.kind==="stock"&&<label>Quantité physique disponible *<input required type="number" min="0" step="1" value={editor.values.stock_quantity} onChange={e=>changeEditor("stock_quantity",e.target.value)}/></label>}
      {editor.kind==="shipment"&&<div className="editor-grid">
       {!editor.record&&<label>UUID de la commande *<input required value={editor.values.order_id} onChange={e=>changeEditor("order_id",e.target.value)} placeholder="Identifiant de la commande"/></label>}
       <label>Transporteur<input value={editor.values.carrier} onChange={e=>changeEditor("carrier",e.target.value)} placeholder="DHL, La Poste…"/></label>
       <label>Numéro de suivi<input value={editor.values.tracking_number} onChange={e=>changeEditor("tracking_number",e.target.value)}/></label>
       <label>Lien de suivi<input type="url" value={editor.values.tracking_url} onChange={e=>changeEditor("tracking_url",e.target.value)}/></label>
       <label>Statut<select value={editor.values.status} onChange={e=>changeEditor("status",e.target.value)}>{["unfulfilled","label_created","in_transit","delivered","exception","returned"].map(s=><option key={s} value={s}>{s}</option>)}</select></label>
       <label style={{gridColumn:"1 / -1"}}>Note interne<textarea rows="3" value={editor.values.admin_note} onChange={e=>changeEditor("admin_note",e.target.value)}/></label>
      </div>}
      <div className="editor-actions"><button type="button" className="social-button" onClick={()=>setEditor(null)}>Annuler</button><button className="primary" disabled={busy}>{busy?"Traitement…":editor.kind==="delete"?"Supprimer définitivement":"Enregistrer"}</button></div>
     </form>
    </div>}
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
 case "orders":return <><td>{r.order_number||r.id}</td><td>{r.status}</td><td>{money(r.total_cents,r.currency)}</td><td>{fmtDate(r.created_at)}</td><td><button className="table-action" onClick={()=>onOrder(r.id,r.status)}><Pencil size={13}/> Modifier le statut</button></td></>;
 case "stock":return <><td>{r.products?.name||r.product_id}</td><td>{r.stock_quantity}</td><td>{r.reserved_quantity}</td><td>{Math.max(0,r.stock_quantity-r.reserved_quantity)}</td><td><button className="table-action" onClick={()=>onStock(r)}><Pencil size={13}/> Ajuster</button></td></>;
 case "customers":return <><td>{r.full_name||"—"}</td><td>{r.id}</td><td>{fmtDate(r.created_at)}</td></>;
 case "coupons":return <><td><b>{r.code}</b></td><td>{r.discount_type==="percentage"?r.discount_value+"%":money(r.discount_value,r.currency)}</td><td>{r.redeemed_count||0}/{r.max_redemptions||"∞"}</td><td>{r.is_active?"Actif":"Désactivé"}</td><td><button className="table-action" onClick={()=>onCoupon(r)}><Pencil size={13}/> Modifier</button><button className="table-action danger-action" onClick={()=>onDelete("coupons",r.id)}><Trash2 size={13}/></button></td></>;
 case "shipments":return <><td>{r.orders?.order_number||r.order_id}</td><td>{r.carrier||"—"}</td><td>{r.tracking_number||"—"}</td><td>{r.status}</td><td><button className="table-action" onClick={()=>onEdit(r)}><Pencil size={13}/> Modifier</button></td></>;
 case "digital":return <><td>{r.file_name}</td><td>{r.products?.name||r.product_id}</td><td>{r.is_active?"Actif":"Inactif"}</td><td><button className="table-action danger-action" onClick={()=>onDelete("digital_assets",r.id)}><Trash2 size={13}/> Retirer</button></td></>;
 case "audit":return <><td>{r.action}</td><td>{r.resource_type}</td><td>{r.resource_id||"—"}</td><td>{fmtDate(r.created_at)}</td></>;
 default:return null;
 }};
 const heads={products:["Produit","Catégorie","Type","Prix","Visibilité","Actions"],orders:["Référence","Statut","Total","Date","Changer statut"],stock:["Produit","Stock","Réservé","Disponible","Actions"],customers:["Nom","Identifiant","Inscrit le"],coupons:["Code","Remise","Utilisations","État","Actions"],shipments:["Commande","Transporteur","Suivi","Statut","Actions"],digital:["Fichier","Produit","État","Actions"],audit:["Action","Type","Ressource","Date"]}[page]||[];
 return <div className="table-wrap"><table><thead><tr>{heads.map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={r.id||r.product_id||i}>{render(r)}</tr>)}</tbody></table></div>;
}
