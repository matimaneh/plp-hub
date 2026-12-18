import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import css from "../ui/tayang.css?url";

export const Route = createFileRoute("/tayang")({
  head: () => ({ meta: [{ title: "Tayangan PLP HUB" }, { name: "robots", content: "noindex" }], links: [{ rel: "stylesheet", href: css }] }),
  component: Tayang,
});

// Layar tayangan untuk OBS Browser Source (1920x1080).
function Tayang() {
  const wadah = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let tutup: (() => void) | undefined;
    let batal = false;
    document.documentElement.classList.add("tayang");
    import("../ui/tayang.js").then(({ pasangTayang }) => {
      if (!batal && wadah.current) tutup = pasangTayang(wadah.current);
    });
    return () => {
      batal = true;
      tutup?.();
      document.documentElement.classList.remove("tayang");
    };
  }, []);
  return <div ref={wadah} suppressHydrationWarning />;
}
