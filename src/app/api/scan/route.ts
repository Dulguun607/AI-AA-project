import { isMock } from "@/lib/env";
import { currentUser } from "@/lib/session";
import { DAILY_SCAN_LIMIT, runScan, scansToday } from "@/lib/scan";
import type { ScanEvent } from "@/lib/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

// FR-04, FR-18 — хоёр сканыг зэрэг ажиллуулж явцыг SSE-ээр дамжуулна
export async function POST() {
  const user = await currentUser();
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const emit = (e: ScanEvent) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(e)}\n\n`));
      try {
        if (!user) {
          emit({ type: "fatal", code: "unauthorized", message: "Нэвтрээгүй байна" });
          return;
        }
        const limit = isMock() ? 20 : DAILY_SCAN_LIMIT;
        if ((await scansToday(user.id)) >= limit) {
          emit({ type: "fatal", code: "rate_limit", message: `Өнөөдрийн скан дууссан (өдөрт ${limit} удаа). Маргааш дахин оролдоно уу.` });
          return;
        }
        await runScan(user, emit);
      } catch (e) {
        console.error("[api/scan]", e);
        emit({ type: "fatal", code: "unknown", message: "Скан дутуу дууслаа." });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive" },
  });
}
