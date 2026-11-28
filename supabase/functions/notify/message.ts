// Builds the notification text for a check-in or check-out.
export interface VisitInfo {
  event: "in" | "out";
  name: string;
  project: string;
  task: string;
  workDone: string | null;
  checkInAt: string;
  checkOutAt: string | null;
  warnings: string[];
}

const TZ = "Asia/Bangkok";

function time(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .format(new Date(iso));
}

function duration(fromIso: string, toIso: string, lang: "th" | "en"): string {
  const min = Math.max(0, Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 60000));
  const h = Math.floor(min / 60), m = min % 60;
  return lang === "th" ? `${h} ชม. ${m} นาที` : `${h}h ${String(m).padStart(2, "0")}m`;
}

export function buildMessage(v: VisitInfo, lang: "th" | "en"): { title: string; body: string } {
  const th = lang === "th";
  const warn = v.warnings.length ? `\n⚠ ${v.warnings.join(" · ")}` : "";
  if (v.event === "in") {
    return {
      title: `🟢 ${v.name} ${th ? "เข้างาน" : "checked in"}`,
      body: `${v.project} · ${time(v.checkInAt)}\n${th ? "งาน" : "Task"}: ${v.task}${warn}`,
    };
  }
  const out = v.checkOutAt ?? v.checkInAt;
  const done = v.workDone ? `\n${th ? "ทำ" : "Done"}: ${v.workDone}` : "";
  return {
    title: `🔴 ${v.name} ${th ? "ออกงาน" : "checked out"}`,
    body: `${v.project} · ${time(out)} (${duration(v.checkInAt, out, lang)})${done}${warn}`,
  };
}
