import type { Hub } from "./hub.ts";

export interface Env {
  HUB: DurableObjectNamespace<Hub>;
  MODE: string;
  PLP_PLAYERS_URL?: string;
  PLP_PLAYERS_TOKEN?: string;
  /** rahasia bersama dengan web lama: sidik email dan tanda tangan link Hubungkan ke PLP HUB */
  PLP_SHARED_SECRET?: string;
  SUPER_ADMIN_EMAILS?: string;
  /** token webhook dari pengaturan TRIBE Sociabuzz, disimpan sebagai Workers secret */
  SOCIABUZZ_TOKEN?: string;
  SESSION_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  /** kunci publik notifikasi HP (Text). Pasangannya VAPID_PRIVATE_KEY disimpan sebagai secret */
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
}
