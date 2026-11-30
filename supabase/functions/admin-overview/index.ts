import { createClient } from "https://esm.sh/@supabase/supabase-js@2.56.0";
const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("ADMIN_APP_ORIGIN") ?? "https://offstep.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Content-Type": "application/json",
};
function json(status: number, body: unknown) { return new Response(JSON.stringify(body), { status, headers: corsHeaders }); }
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "GET") return json(405, { error: "Method not allowed" });
  const authorization = req.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return json(401, { error: "Authentication required" });
  const supabaseUrl = Deno.env.get("SUPABASE_URL"), anonKey = Deno.env.get("SUPABASE_ANON_KEY"), serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceKey) return json(500, { error: "Server configuration incomplete" });
  const token = authorization.slice("Bearer ".length);
  const authClient = createClient(supabaseUrl, anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) return json(401, { error: "Invalid session" });
  if (authData.user.app_metadata?.role !== "admin") return json(403, { error: "Administrator access required" });
  const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const [products, orders, pending, customers, revenue, recent] = await Promise.all([
    db.from("products").select("id", { count: "exact", head: true }).eq("is_active", true),
    db.from("orders").select("id", { count: "exact", head: true }),
    db.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
    db.from("profiles").select("id", { count: "exact", head: true }),
    db.rpc("lurania_admin_revenue_totals"),
    db.from("orders").select("id, order_number, status, currency, total_cents, created_at").order("created_at", { ascending: false }).limit(8),
  ]);
  const errors = [products.error, orders.error, pending.error, customers.error, revenue.error, recent.error].filter(Boolean);
  if (errors.length) return json(500, { error: "Could not load dashboard data" });
  const revenueByCurrency = Object.fromEntries((revenue.data ?? []).map((row: {currency:string;revenue_cents:number;paid_orders:number}) => [row.currency, { revenue_cents: Number(row.revenue_cents), paid_orders: Number(row.paid_orders) }]));
  return json(200, { generated_at:new Date().toISOString(), metrics:{active_products:products.count??0,total_orders:orders.count??0,pending_orders:pending.count??0,customers:customers.count??0,revenue_by_currency:revenueByCurrency}, recent_orders:recent.data??[] });
});
