import type { Hub } from "./hub.ts";

export interface Env {
  HUB: DurableObjectNamespace<Hub>;
  MODE: string;
  PLP_PLAYERS_URL?: string;
  PLP_PLAYERS_TOKEN?: string;
  SUPER_ADMIN_EMAILS?: string;
  SESSION_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
}
