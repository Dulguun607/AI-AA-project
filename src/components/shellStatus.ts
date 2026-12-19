"use client";
import { createContext, useContext } from "react";
import type { Status } from "./useStatus";

export const StatusCtx = createContext<{ status: Status | null; reload: () => Promise<void> }>({ status: null, reload: async () => {} });
export const useShellStatus = () => useContext(StatusCtx);
