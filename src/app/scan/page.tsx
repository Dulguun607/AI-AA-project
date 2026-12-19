"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { TopBar, MockBanner } from "@/components/TopBar";
import { Button, DarkPanel, Eyebrow, InfoStrip, LinkButton, Spinner } from "@/components/ui";
import { Icon } from "@/components/icons";
import { useStatus } from "@/components/useStatus";
import type { ScanEvent, ScanStream } from "@/lib/types";

type RowState = { state: "pending" | "running" | "done" | "error"; found: number; processed: number; total: number };
const initial: RowState = { state: "pending", found: 0, processed: 0, total: 0 };

// §3 — "нэг скан, хоёр гаралт". Хоёр мөр ЗЭРЭГ явна.
export default function ScanPage() {
  const { status } = useStatus();
  const router = useRouter();
  const [rows, setRows] = useState<Record<ScanStream, RowState>>({ subs: initial, accounts: initial });
  const [fatal, setFatal] = useState<{ code: string; message: string } | null>(null);
  const [running, setRunning] = useState(false);
  const started = useRef(false);

  const run = useCallback(async () => {
    setRunning(true);
    setFatal(null);
    setRows({ subs: initial, accounts: initial });
    let done: Extract<ScanEvent, { type: "done" }> | null = null;
    let hadFatal = false;
    try {
      const res = await fetch("/api/scan", { method: "POST" });
      const reader = res.body!.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done: end } = await reader.read();
        if (end) break;
        buf += decoder.decode(value, { stream: true });
        const parts = buf.split("\n\n");
        buf = parts.pop() ?? "";
        for (const part of parts) {
          const line = part.split("\n").find((l) => l.startsWith("data: "));
          if (!line) continue;
          const e = JSON.parse(line.slice(6)) as ScanEvent;
          if (e.type === "progress") setRows((r) => ({ ...r, [e.stream]: { state: e.state, found: e.found, processed: e.processed, total: e.total } }));
          else if (e.type === "fatal") { hadFatal = true; setFatal(e); }
          else if (e.type === "done") done = e;
        }
      }
    } catch {
      hadFatal = true;
      setFatal({ code: "network", message: "Холболт тасарлаа." });
    } finally {
      setRunning(false);
    }
    const d = done as Extract<ScanEvent, { type: "done" }> | null;
    if (d && !d.partial && !hadFatal) {
      setTimeout(() => router.push(`/money?scanned=1&subs=${d.subs}&accounts=${d.accounts}`), 700);
    }
  }, [router]);

  useEffect(() => {
    if (status && !status.loggedIn) router.replace("/");
    if (status?.loggedIn && !started.current) {
      started.current = true;
      run();
    }
  }, [status, run, router]);

  const pct = (r: RowState) => (r.state === "done" || r.state === "error" ? 1 : r.total ? r.processed / r.total : 0);
  const overall = Math.round(((pct(rows.subs) + pct(rows.accounts)) / 2) * 100);
  const partial = rows.subs.state === "error" || rows.accounts.state === "error";
  const finished = !running && (rows.subs.state === "done" || rows.subs.state === "error") && (rows.accounts.state === "done" || rows.accounts.state === "error");

  return (
    <>
      <TopBar status={status} />
      {status?.mock && <MockBanner />}
      <main className="mx-auto grid max-w-shell items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_1fr] lg:gap-14">
        <div>
          <Eyebrow>Скан · 1 удаа</Eyebrow>
          <h1 className="mt-3 text-[34px] font-bold leading-[42px] tracking-tight text-navy sm:text-[42px] sm:leading-[50px]">
            {finished && !partial && !fatal ? "Шалгаж дууслаа" : "Таны шуудангийг уншиж байна"}
          </h1>
          <p className="mt-3 text-text-2">Төлбөрийн баримт болон бүртгэлийн баталгаажуулалтын имэйлийг шалгаж байна.</p>

          <div className="mt-6">
            <InfoStrip icon="lock" title="Зөвхөн эдгээр хоёр төрлийн имэйл уншигдаж байна">Захидлын агуулга хадгалагдахгүй.</InfoStrip>
          </div>

          <div className="mt-6 flex items-center justify-between text-small">
            <span className="font-semibold text-navy">Явц</span>
            <span className="num font-bold text-brand">{overall}%</span>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-badge bg-border" role="progressbar" aria-valuenow={overall} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-badge bg-brand transition-all duration-500" style={{ width: `${overall}%` }} />
          </div>

          {fatal && (
            <div className="mt-6 rounded-card border border-border bg-surface p-4 shadow-card">
              <p>{fatal.message}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {fatal.code === "token" && <LinkButton href="/api/auth/login">Дахин холбох</LinkButton>}
                {fatal.code !== "rate_limit" && fatal.code !== "token" && <Button variant="secondary" onClick={run}>Дахин оролдох</Button>}
                <Button variant="ghost" onClick={() => router.push("/money")}>Үр дүн рүү очих</Button>
              </div>
            </div>
          )}
          {finished && partial && !fatal && (
            <div className="mt-6 flex flex-wrap gap-2">
              <Button variant="secondary" onClick={run}>Дахин оролдох</Button>
              <Button variant="ghost" onClick={() => router.push(`/money?scanned=1&subs=${rows.subs.found}&accounts=${rows.accounts.found}`)}>Олдсоныг харах</Button>
            </div>
          )}
        </div>

        <DarkPanel className="min-h-[420px]">
          <Eyebrow onDark>Автомат шалгалт</Eyebrow>
          <h2 className="mt-2 text-[26px] font-bold">Шалгалтын явц</h2>
          <ol className="mt-8 space-y-3">
            <Step n={1} title="Gmail холбогдсон" sub="Дууссан" state="done" />
            <Step n={2} title="Төлбөрийн баримт" row={rows.subs} />
            <Step n={3} title="Бүртгэлийн имэйл" row={rows.accounts} />
          </ol>
          <p className="mt-8 text-small text-white/60">Илэрсэн захиалга таны баталгаажуулалтаас өмнө идэвхжихгүй.</p>
        </DarkPanel>
      </main>
    </>
  );
}

function Step({ n, title, sub, state, row }: { n: number; title: string; sub?: string; state?: RowState["state"]; row?: RowState }) {
  const st = state ?? row?.state ?? "pending";
  const text = sub ?? (
    st === "pending" ? "Хүлээгдэж байна" :
    st === "running" ? `Шалгаж байна… ${row?.found ?? 0} олдлоо` :
    st === "done" ? `${row?.found ?? 0} олдлоо` :
    `Дутуу дууссан. ${row?.found ?? 0} олдлоо.`);
  const active = st === "running";
  return (
    <li className={`flex items-center gap-3 rounded-btn border px-4 py-3 transition-colors ${active ? "border-lime/50 bg-lime/[0.12]" : "border-white/10 bg-white/[0.04]"}`}>
      <span className={`num inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-small font-bold ${st === "done" ? "bg-brand text-white" : active ? "bg-lime text-navy" : "bg-white/10 text-white/70"}`}>
        {st === "done" ? <Icon name="check" className="h-4 w-4" strokeWidth={2.6} /> : st === "running" ? <Spinner /> : st === "error" ? "!" : `0${n}`}
      </span>
      <div className="min-w-0 flex-1">
        <div className="font-semibold">{title}</div>
        <div className="num text-[12px] text-white/65">{text}</div>
      </div>
    </li>
  );
}
