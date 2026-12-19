"use client";
import { useCallback, useEffect, useState } from "react";

export interface Status {
  loggedIn: boolean;
  mock: boolean;
  email?: string;
  name?: string | null;
  connectedAt?: string;
  tokenValid?: boolean;
  reminderDays?: number;
  counts?: { subscriptions: number; accounts: number };
  scans?: { used: number; limit: number };
}

export function useStatus() {
  const [status, setStatus] = useState<Status | null>(null);
  const reload = useCallback(async () => {
    try {
      const r = await fetch("/api/auth/status", { cache: "no-store" });
      setStatus(await r.json());
    } catch {
      setStatus({ loggedIn: false, mock: false });
    }
  }, []);
  useEffect(() => {
    reload();
  }, [reload]);
  return { status, reload };
}
