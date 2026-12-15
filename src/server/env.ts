import type { Hub } from "./hub.ts";

export interface Env {
  HUB: DurableObjectNamespace<Hub>;
  MODE: string;
  SUPER_ADMIN_EMAILS?: string;
  SESSION_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
}
