import { useEffect, useState } from "react";
import { useDB } from "@/lib/store";

export function Splash() {
  const db = useDB();
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (sessionStorage.getItem("cosily.splash") === "seen") {
      setVisible(false);
      return;
    }
    const t = setTimeout(() => {
      sessionStorage.setItem("cosily.splash", "seen");
      setVisible(false);
    }, 1400);
    return () => clearTimeout(t);
  }, []);

  if (!visible) return null;

  return (
    <div className="no-print fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-background transition-opacity">
      <img
        src={db.settings.logo || "/icons/app-icon-512.png"}
        alt=""
        width={112}
        height={112}
        className="h-28 w-28 animate-pulse rounded-3xl object-cover"
      />
      <div className="text-center">
        <p className="font-display text-3xl font-semibold">{db.settings.shopName}</p>
        <p className="text-sm text-muted-foreground">{db.settings.tagline}</p>
      </div>
    </div>
  );
}
