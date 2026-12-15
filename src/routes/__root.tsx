import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import css from "../ui/gaya.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width,initial-scale=1,viewport-fit=cover" },
      { name: "theme-color", content: "#010c1e" },
      { name: "description", content: "Auction, squad, dan kegiatan komunitas Pak Login Pak." },
      { name: "apple-mobile-web-app-capable", content: "yes" },
      { name: "apple-mobile-web-app-status-bar-style", content: "black-translucent" },
      { name: "apple-mobile-web-app-title", content: "PLP HUB" },
      { title: "PLP HUB" },
    ],
    links: [
      { rel: "stylesheet", href: css },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", href: "/ikon-192.png" },
      { rel: "apple-touch-icon", href: "/ikon-180.png" },
    ],
  }),
  component: () => (
    <html lang="id">
      <head>
        <HeadContent />
      </head>
      <body>
        <Outlet />
        <Scripts />
      </body>
    </html>
  ),
  notFoundComponent: () => <p className="w">Halaman tidak ditemukan.</p>,
});
