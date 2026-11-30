import { useEffect, useMemo, useRef, useState } from "react";
import Globe from "globe.gl";
import { supabase } from "./lib/supabase";
import { Activity, Globe2, MapPin, RefreshCw, Users } from "lucide-react";

const ACTIVE_MS = 2 * 60 * 1000;

export default function LiveView() {
  const host = useRef(null);
  const globe = useRef(null);
  const [visitors, setVisitors] = useState([]);
  const [updated, setUpdated] = useState(null);
  const [error, setError] = useState("");
  const [solarNow, setSolarNow] = useState(new Date());
  const [sunPoint, setSunPoint] = useState({ lat: 0, lng: 0 });

  const load = async () => {
    if (!supabase) return;
    const since = new Date(Date.now() - ACTIVE_MS).toISOString();
    const { data, error: err } = await supabase.from("storefront_visitors")
      .select("visitor_id,current_page,city,country,country_code,latitude,longitude,location_consent,first_seen_at,last_seen_at")
      .gte("last_seen_at", since).order("last_seen_at", { ascending: false }).limit(500);
    if (err) { setError(err.message); return; }
    setError("");
    setVisitors(data || []);
    setUpdated(new Date());
  };

  useEffect(() => {
    load();
    const timer = window.setInterval(load, 20000);
    const channel = supabase?.channel("lurania-live-visitors")
      .on("postgres_changes", { event: "*", schema: "public", table: "storefront_visitors" }, load)
      .subscribe();
    return () => { window.clearInterval(timer); if (channel) supabase.removeChannel(channel); };
  }, []);

  const located = useMemo(() => visitors.filter(v => v.location_consent && Number.isFinite(Number(v.latitude)) && Number.isFinite(Number(v.longitude))).map(v => ({ ...v, latitude: Number(v.latitude), longitude: Number(v.longitude) })), [visitors]);
  const locations = useMemo(() => {
    const groups = new Map();
    located.forEach(v => {
      const key = v.city ? [v.city, v.country || ""].join(", ") : `Position approximative ${Number(v.latitude).toFixed(2)}°, ${Number(v.longitude).toFixed(2)}°`;
      groups.set(key, (groups.get(key) || 0) + 1);
    });
    return [...groups.entries()].sort((a,b) => b[1]-a[1]).slice(0,8);
  }, [located]);

  useEffect(() => {
    if (!host.current || globe.current) return;
    const g = Globe()(host.current)
      .backgroundColor("#071426")
      .globeImageUrl("https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg")
      .bumpImageUrl("https://unpkg.com/three-globe/example/img/earth-topology.png")
      .showAtmosphere(true)
      .atmosphereColor("#75b9ee")
      .atmosphereAltitude(0.2)
      .pointsData([])
      .pointLat("latitude")
      .pointLng("longitude")
      .pointColor(() => "#42c8ff")
      .pointAltitude(0.035)
      .pointRadius(0.48)
      .pointResolution(12)
      .ringsData([])
      .ringLat("latitude")
      .ringLng("longitude")
      .ringColor(() => t => `rgba(66,200,255,${1-t})`)
      .ringMaxRadius(3.2)
      .ringPropagationSpeed(1.8)
      .ringRepeatPeriod(1100)
      .pointLabel(v => {
        const offset = Math.round(Number(v.longitude) / 15);
        const local = new Date(Date.now() + offset * 3600000).toLocaleTimeString("fr-FR", { timeZone: "UTC", hour: "2-digit", minute: "2-digit" });
        const label = v.city || (Number(v.latitude).toFixed(2) + "°, " + Number(v.longitude).toFixed(2) + "°");
        return `<div style="padding:8px 10px;color:#20211d;font:12px sans-serif"><b>${label}</b><br/>${v.country || "Position approximative"}<br/>Heure solaire estimée : ${local}</div>`;
      });
    g.controls().autoRotate = true;
    g.controls().autoRotateSpeed = 0.24;
    g.pointOfView({ lat: 18, lng: 5, altitude: 2.25 }, 0);
    globe.current = g;
    const updateSun = () => {
      const now = new Date();
      const start = Date.UTC(now.getUTCFullYear(), 0, 1);
      const day = Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - start) / 86400000) + 1;
      const hour = now.getUTCHours() + now.getUTCMinutes() / 60 + now.getUTCSeconds() / 3600;
      const gamma = 2 * Math.PI / 365 * (day - 1 + (hour - 12) / 24);
      const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
        - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma)
        - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
      const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
        - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
      const utcMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
      const subLon = ((720 - utcMinutes - eq) / 4 + 540) % 360 - 180;
      const lat = decl * 180 / Math.PI;
      setSolarNow(now);
      setSunPoint({ lat, lng: subLon });
      const rad = Math.PI / 180;
      const x = Math.cos(lat * rad) * Math.sin(subLon * rad);
      const y = Math.sin(lat * rad);
      const z = Math.cos(lat * rad) * Math.cos(subLon * rad);
      const directional = g.scene().children.filter(child => child.isDirectionalLight);
      directional.forEach(light => {
        light.position.set(x * 500, y * 500, z * 500);
        light.intensity = 2.1;
      });
    };
    updateSun();
    const sunTimer = window.setInterval(updateSun, 60000);
    const resize = () => { if (host.current && globe.current) globe.current.width(host.current.clientWidth).height(Math.max(300, Math.min(470, host.current.clientWidth * 0.58))); };
    const observer = new ResizeObserver(resize); observer.observe(host.current); resize();
    return () => { observer.disconnect(); window.clearInterval(sunTimer); g._destructor?.(); globe.current = null; };
  }, []);

  useEffect(() => { if (globe.current) { globe.current.pointsData(located); globe.current.ringsData(located); } }, [located]);

  return <div className="live-view">
    <div className="live-toolbar">
      <div><p className="eyebrow">SHOPIFY-STYLE LIVE VIEW</p><h2>Visiteurs en direct</h2><p className="muted">Présence anonyme · positions approximatives uniquement avec autorisation</p></div>
      <button className="social-button" onClick={load}><RefreshCw size={15}/> Actualiser</button>
    </div>
    <div className="live-stats">
      <article><span><Users size={17}/> Visiteurs actifs</span><strong>{visitors.length}</strong><small>2 dernières minutes</small></article>
      <article><span><MapPin size={17}/> Positions partagées</span><strong>{located.length}</strong><small>Consentement explicite</small></article>
      <article><span><Activity size={17}/> Pages consultées</span><strong>{new Set(visitors.map(v=>v.current_page)).size}</strong><small>Pages uniques en direct</small></article>
    </div>
    <section className="globe-panel">
      <div className="globe-panel-heading"><span><Globe2 size={17}/> Globe mondial</span><span className="live-pulse">● EN DIRECT</span></div>
      <div className="globe-host" ref={host}/>
      <div className="globe-legend"><span><i/> Visiteur géolocalisé avec autorisation</span><small>Point sous le soleil : {sunPoint.lat.toFixed(1)}°, {sunPoint.lng.toFixed(1)}° · UTC {solarNow.toLocaleTimeString("fr-FR", { timeZone: "UTC" })} · {updated ? "Activité actualisée à "+updated.toLocaleTimeString("fr-FR") : "Connexion…"}</small></div>
    </section>
    {error && <div className="error-box">{error}</div>}
    <section className="live-lower">
      <div className="panel"><div className="panel-heading"><div><h2>Répartition géographique</h2><p className="muted">Villes et pays partagés volontairement</p></div></div>
        {locations.length ? locations.map(([name,count])=><div className="live-location" key={name}><span><MapPin size={14}/>{name}</span><b>{count}</b></div>) : <div className="empty-state"><MapPin size={22}/><b>Aucune position partagée pour le moment.</b><small>Les visiteurs peuvent refuser la géolocalisation.</small></div>}
      </div>
      <div className="panel"><div className="panel-heading"><div><h2>Activité récente</h2><p className="muted">Visiteurs anonymes · aucun nom ni adresse IP</p></div></div>
        {visitors.length ? visitors.slice(0,8).map(v=><div className="live-location" key={v.visitor_id}><span><i className="visitor-indicator"/> {v.city ? `${v.city}, ${v.country || ""}` : v.location_consent ? `Position ${Number(v.latitude).toFixed(2)}°, ${Number(v.longitude).toFixed(2)}°` : "Visiteur anonyme"}<small>{v.current_page}</small></span><small>{new Date(v.last_seen_at).toLocaleTimeString("fr-FR")}</small></div>) : <div className="empty-state"><Users size={22}/><b>Aucun visiteur actif.</b><small>Les visites apparaîtront après consentement sur la boutique.</small></div>}
      </div>
    </section>
  </div>;
}
