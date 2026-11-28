// Called by the database (see migration push_notifications) on every scanned
// check-in and check-out. Sends a push notification to every active manager
// who turned notifications on.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
import { buildMessage } from "./message.ts";

const FAR_METERS = 300;

function distanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(a));
}

function formatMeters(m: number): string {
  return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`;
}

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  // Keys live in the database (private.settings), readable only by the service role.
  const { data: config } = await db.rpc("notify_config");
  const cfg = (config ?? {}) as Record<string, string>;
  if (!cfg.notify_secret || req.headers.get("x-notify-secret") !== cfg.notify_secret) {
    return new Response("forbidden", { status: 403 });
  }
  const { visit_id, event } = await req.json().catch(() => ({}));
  if (!visit_id || (event !== "in" && event !== "out")) return new Response("bad request", { status: 400 });

  const { data: v } = await db
    .from("visits")
    .select("*, project:projects(*), profile:profiles!visits_user_id_fkey(*)")
    .eq("id", visit_id)
    .single();
  if (!v) return new Response("no visit", { status: 404 });

  const { data: subs } = await db
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth, profile:profiles!inner(role, active, language)")
    .eq("profile.role", "manager")
    .eq("profile.active", true);
  if (!subs?.length) return new Response("no subscribers");

  webpush.setVapidDetails(cfg.vapid_subject, cfg.vapid_public, cfg.vapid_private);

  const lat = event === "in" ? v.in_lat : v.out_lat;
  const lng = event === "in" ? v.in_lng : v.out_lng;
  const warnings = (lang: "th" | "en") => {
    const w: string[] = [];
    if (lat == null || lng == null) w.push(lang === "th" ? "ไม่มีตำแหน่ง GPS" : "No GPS location");
    else if (v.project?.lat != null && v.project?.lng != null) {
      const d = distanceMeters(v.project.lat, v.project.lng, lat, lng);
      if (d > FAR_METERS) w.push(lang === "th" ? `ห่างจากหน้างาน ${formatMeters(d)}` : `Far from site: ${formatMeters(d)}`);
    }
    if (v.device_flag === "new_phone") w.push(lang === "th" ? "ใช้โทรศัพท์เครื่องอื่น" : "Different phone");
    if (v.device_flag === "shared_phone") w.push(lang === "th" ? "โทรศัพท์นี้มีคนอื่นใช้ด้วย" : "Phone used by another person");
    return w;
  };

  let sent = 0;
  await Promise.all(subs.map(async (s) => {
    // deno-lint-ignore no-explicit-any
    const lang = ((s as any).profile?.language === "en" ? "en" : "th") as "th" | "en";
    const msg = buildMessage({
      event,
      name: v.profile?.full_name ?? "",
      project: v.project?.name ?? "",
      task: v.task,
      workDone: v.work_done,
      checkInAt: v.check_in_at,
      checkOutAt: v.check_out_at,
      warnings: warnings(lang),
    }, lang);
    const payload = JSON.stringify({
      ...msg,
      tag: `${v.id}-${event}`,
      url: `/manager/timetable?staff=${v.user_id}`,
    });
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 3600 });
      sent++;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await db.from("push_subscriptions").delete().eq("id", s.id);
    }
  }));
  return new Response(JSON.stringify({ sent }), { headers: { "Content-Type": "application/json" } });
});
