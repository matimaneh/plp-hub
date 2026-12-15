import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

export const Route = createFileRoute("/")({ component: Aplikasi });

function Aplikasi() {
  const wadah = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let tutup: (() => void) | undefined;
    let batal = false;
    import("../ui/app.js").then(({ pasang }) => {
      if (!batal && wadah.current) tutup = pasang(wadah.current);
    });
    return () => {
      batal = true;
      tutup?.();
    };
  }, []);
  return (
    <div ref={wadah} suppressHydrationWarning>
      <p className="memuat">Membuka PLP HUB</p>
    </div>
  );
}
