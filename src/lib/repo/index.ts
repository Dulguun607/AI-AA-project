import "server-only";
import { hasDatabase } from "../env";
import { memoryRepo } from "./memory";
import { pgRepo } from "./pg";
import type { Repo } from "./types";

export function repo(): Repo {
  return hasDatabase() ? pgRepo : memoryRepo;
}
export type { Repo, AuditAction } from "./types";
