"use client";
import { useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, ServiceAvatar, inputCls } from "./ui";
import { Icon } from "./icons";
import { useShellStatus } from "./shellStatus";
import { fmtYearMonth } from "@/lib/format";
import { loadState, storageKey as secKey } from "@/lib/security";
import type { FootprintResponse, RiskItem } from "@/lib/types";

type Filter = "all" | "red" | "yellow" | "active" | "inactive" | "forgotten";
type Sort = "risk" | "new" | "old" | "name";

/** Он бүрээр бүртгүүлсэн сайтын тоо, эрсдэлээр будсан */
export function AccountYears({ data }: { data: FootprintResponse }) {
  const years = useMemo(() => {
    const m = new Map<number, { red: number; yellow: number; white: number }>();
    for (const r of data.risks) {
      if (!r.firstSeenAt) continue;
      const y = Number(r.firstSeenAt.slice(0, 4));
      const e = m.get(y) ?? { red: 0, yellow: 0, white: 0 };
      e[r.riskLevel]++;
      m.set(y, e);
    }
    return [...m.entries()].sort(([a], [b]) => a - b).map(([year, c]) => ({ year, ...c, total: c.red + c.yellow + c.white }));
  }, [data]);
  if (years.length < 2) return null;
  const max = Math.max(...years.map((y) => y.total));
  return (
    <Card className="mt-6 p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[18px] font-bold text-navy">Он цагийн шугам</h2>
        <div className="flex items-center gap-3 text-[12px] text-text-2">
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-risk-red" />Яаралтай</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-risk-yellow" />Анхаарах</span>
          <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-navy/20" />Бусад</span>
        </div>
      </div>
      <p className="num text-small text-text-2">{years[0].year} оноос хойш жил бүр хэдэн сайтад бүртгүүлсэн бэ</p>
      <div className="mt-4 flex h-36 items-end gap-2 sm:gap-3" role="img" aria-label={years.map((y) => `${y.year}: ${y.total}`).join(", ")}>
        {years.map((y) => (
          <div key={y.year} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="num text-[11px] font-semibold text-navy">{y.total}</span>
            <div className="flex w-full flex-col-reverse overflow-hidden rounded-t-[6px]" style={{ height: `${(y.total / max) * 100}%` }}>
              <div className="bg-navy/20" style={{ flex: y.white }} />
              <div className="bg-risk-yellow" style={{ flex: y.yellow }} />
              <div className="bg-risk-red" style={{ flex: y.red }} />
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-2 sm:gap-3">
        {years.map((y) => <div key={y.year} className="num flex-1 text-center text-[11px] text-text-2">{y.year}</div>)}
      </div>
    </Card>
  );
}

const cleanupKey = (email: string | undefined) => `ulmur.cleanup.${email ?? "anon"}`;

/** Бүх бүртгэлийн хайлт, шүүлт, олноор нь «устгах жагсаалт»-д нэмэх */
export function AccountExplorer({ data }: { data: FootprintResponse }) {
  const { status } = useShellStatus();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("risk");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [cleanup, setCleanup] = useState<string[]>([]);
  const [showAll, setShowAll] = useState(false);
  const forgottenIds = useMemo(() => new Set(data.forgotten.map((f) => f.id)), [data]);

  useEffect(() => {
    try { setCleanup(JSON.parse(localStorage.getItem(cleanupKey(status?.email)) ?? "[]")); } catch { setCleanup([]); }
  }, [status?.email]);
  const saveCleanup = (ids: string[]) => {
    setCleanup(ids);
    try { localStorage.setItem(cleanupKey(status?.email), JSON.stringify(ids)); } catch { /* санах ойд үлдээнэ */ }
  };

  const counts: Record<Filter, number> = {
    all: data.risks.length,
    red: data.risks.filter((r) => r.riskLevel === "red").length,
    yellow: data.risks.filter((r) => r.riskLevel === "yellow").length,
    active: data.active,
    inactive: data.inactive,
    forgotten: data.forgotten.length,
  };
  const FILTERS: { v: Filter; label: string }[] = [
    { v: "all", label: "Бүгд" }, { v: "red", label: "Яаралтай" }, { v: "yellow", label: "Анхаарах" },
    { v: "active", label: "Идэвхтэй" }, { v: "inactive", label: "Идэвхгүй" }, { v: "forgotten", label: "Мартагдсан" },
  ];

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    const order = { red: 0, yellow: 1, white: 2 } as const;
    return data.risks
      .filter((r) => !term || r.serviceName.toLowerCase().includes(term) || r.domain.includes(term))
      .filter((r) => filter === "all" || (filter === "red" || filter === "yellow" ? r.riskLevel === filter : filter === "active" ? r.isActive : filter === "inactive" ? !r.isActive : forgottenIds.has(r.id)))
      .sort((a, b) =>
        sort === "name" ? a.serviceName.localeCompare(b.serviceName)
        : sort === "new" ? (b.firstSeenAt ?? "").localeCompare(a.firstSeenAt ?? "")
        : sort === "old" ? (a.firstSeenAt ?? "9").localeCompare(b.firstSeenAt ?? "9")
        : order[a.riskLevel] - order[b.riskLevel] || Number(a.isActive) - Number(b.isActive) || a.serviceName.localeCompare(b.serviceName));
  }, [data, q, filter, sort, forgottenIds]);
  const shown = showAll ? rows : rows.slice(0, 15);
  const byId = useMemo(() => new Map(data.risks.map((r) => [r.id, r])), [data]);
  const cleanupItems = cleanup.map((id) => byId.get(id)).filter((r): r is RiskItem => !!r);

  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const allShownSelected = shown.length > 0 && shown.every((r) => selected.has(r.id));
  const addSelected = () => { saveCleanup([...new Set([...cleanup, ...selected])]); setSelected(new Set()); };
  const markDeleted = (id: string) => {
    saveCleanup(cleanup.filter((x) => x !== id));
    // Аюулгүй байдлын модульд «мартагдсан бүртгэл устгасан» гэж тэмдэглэнэ
    if (forgottenIds.has(id)) {
      try {
        const k = secKey(status?.email);
        const s = loadState(localStorage.getItem(k));
        localStorage.setItem(k, JSON.stringify({ ...s, done: { ...s.done, [`forgotten:${id}`]: true } }));
      } catch { /* алгасна */ }
    }
  };

  return (
    <section className="mt-10">
      {cleanupItems.length > 0 && (
        <Card className="mb-6 overflow-hidden border-navy/20">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-navy px-5 py-3.5 text-white">
            <h2 className="flex items-center gap-2 font-bold"><Icon name="x" className="h-4 w-4 text-lime" />Устгах жагсаалт <span className="num text-white/60">({cleanupItems.length})</span></h2>
            <button className="text-small font-semibold text-white/70 hover:text-white" onClick={() => saveCleanup([])}>Жагсаалтыг цэвэрлэх</button>
          </div>
          <ul className="divide-y divide-border">
            {cleanupItems.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <ServiceAvatar name={r.serviceName} />
                <span className="min-w-0 flex-1"><span className="font-semibold text-navy">{r.serviceName}</span> <span className="text-small text-text-2">· {r.domain}</span></span>
                {r.actionUrl && <a href={r.actionUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center rounded-btn border-[1.5px] border-[#C3CDE3] bg-surface px-3 text-small font-semibold text-navy hover:border-navy/60">Сайт руу орох</a>}
                <button onClick={() => markDeleted(r.id)} className="inline-flex h-9 items-center gap-1.5 rounded-btn bg-brand px-3 text-small font-semibold text-white hover:bg-brand-hover"><Icon name="check" className="h-4 w-4" strokeWidth={2.4} />Устгасан</button>
              </li>
            ))}
          </ul>
          <p className="border-t border-border bg-bg/60 px-5 py-2.5 text-[12px] text-text-2">Сайт бүрийн тохиргоонд «Delete account» эсвэл «Close account» хэсгийг хайгаарай. Жагсаалт зөвхөн энэ хөтчид хадгалагдана.</p>
        </Card>
      )}

      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-[20px] font-bold text-navy">Бүх бүртгэл</h2>
        <span className="num text-small text-text-2">{rows.length} / {data.risks.length}</span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-text-2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Сайт хайх…" aria-label="Бүртгэл хайх" className={`${inputCls} pl-10`} />
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Эрэмбэ" className={`${inputCls.replace("w-full", "")} w-auto pr-8 text-small`}>
          <option value="risk">Эрсдэлээр</option>
          <option value="new">Шинэ нь эхэндээ</option>
          <option value="old">Хуучин нь эхэндээ</option>
          <option value="name">Нэрээр</option>
        </select>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {FILTERS.map((f) => (
          <button key={f.v} type="button" onClick={() => { setFilter(f.v); setShowAll(false); }} aria-pressed={filter === f.v}
            className={`inline-flex h-8 items-center gap-1.5 rounded-badge border-[1.5px] px-3 text-small font-semibold transition-colors ${filter === f.v ? "border-navy bg-navy text-white" : "border-[#C3CDE3] bg-surface text-navy hover:border-navy/60"}`}>
            {f.label}<span className={`num text-[11px] ${filter === f.v ? "text-lime" : "text-text-2"}`}>{counts[f.v]}</span>
          </button>
        ))}
      </div>

      <Card className="mt-4 overflow-hidden">
        <div className="flex items-center gap-3 border-b border-border bg-bg/60 px-5 py-2.5 text-[12px] font-semibold uppercase tracking-wider text-text-2">
          <input type="checkbox" className="h-4 w-4 accent-[var(--brand)]" checked={allShownSelected} aria-label="Харагдаж буйг бүгдийг сонгох"
            onChange={() => setSelected((s) => { const n = new Set(s); shown.forEach((r) => (allShownSelected ? n.delete(r.id) : n.add(r.id))); return n; })} />
          <span className="flex-1">Сайт</span>
          <span className="hidden w-24 sm:block">Бүртгүүлсэн</span>
          <span className="hidden w-24 sm:block">Сүүлд</span>
          <span className="w-24 text-right">Төлөв</span>
        </div>
        {rows.length === 0 ? (
          <div className="px-5 py-10 text-center text-small text-text-2">Хайлтад тохирох бүртгэл олдсонгүй.</div>
        ) : (
          <ul className="divide-y divide-border">
            {shown.map((r) => (
              <li key={r.id}>
                <label className={`flex cursor-pointer items-center gap-3 px-5 py-3 hover:bg-bg/60 ${selected.has(r.id) ? "bg-brand/[0.05]" : ""}`}>
                  <input type="checkbox" className="h-4 w-4 accent-[var(--brand)]" checked={selected.has(r.id)} onChange={() => toggle(r.id)} />
                  <ServiceAvatar name={r.serviceName} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-navy">{r.serviceName}</span>
                      {r.riskLevel === "red" && <Badge tone="red">Яаралтай</Badge>}
                      {r.riskLevel === "yellow" && <Badge tone="yellow">Анхаарах</Badge>}
                      {cleanup.includes(r.id) && <Badge tone="navy">Устгах жагсаалтад</Badge>}
                    </span>
                    <span className="block truncate text-[12px] text-text-2">{r.domain}{r.hasActiveSub ? " · төлбөртэй" : ""}</span>
                  </span>
                  <span className="num hidden w-24 text-small text-text-2 sm:block">{fmtYearMonth(r.firstSeenAt)}</span>
                  <span className="num hidden w-24 text-small text-text-2 sm:block">{fmtYearMonth(r.lastEmailAt)}</span>
                  <span className="w-24 text-right">
                    {forgottenIds.has(r.id) ? <Badge>Мартагдсан</Badge> : r.isActive ? <Badge tone="good">Идэвхтэй</Badge> : <Badge>Идэвхгүй</Badge>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
        {rows.length > 15 && (
          <div className="border-t border-border px-5 py-3 text-center">
            <button className="text-small font-semibold text-brand" onClick={() => setShowAll((v) => !v)}>{showAll ? "Хураах" : `Бүгдийг харах (${rows.length})`}</button>
          </div>
        )}
      </Card>

      {selected.size > 0 && (
        <div className="sticky bottom-4 z-20 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-card bg-navy px-5 py-3 text-white shadow-[0_10px_30px_rgba(11,31,94,.3)]">
          <span className="num text-small"><span className="font-bold text-lime">{selected.size}</span> бүртгэл сонгосон</span>
          <div className="flex gap-2">
            <button className="h-9 rounded-btn px-3 text-small font-semibold text-white/70 hover:text-white" onClick={() => setSelected(new Set())}>Болих</button>
            <Button className="h-9" onClick={addSelected}>Устгах жагсаалтад нэмэх</Button>
          </div>
        </div>
      )}
    </section>
  );
}
