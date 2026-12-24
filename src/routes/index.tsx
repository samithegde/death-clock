import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Maximize, Minimize } from "lucide-react";
import { clockValues } from "../lib/clock";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "LED Clock — Time, illuminated" },
    { name: "description", content: "A full-screen red LED clock showing months, days, hours, minutes, and seconds." },
    { property: "og:title", content: "LED Clock — Time, illuminated" },
    { property: "og:description", content: "A full-screen black and red digital clock." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

const segments = ["a", "b", "c", "d", "e", "f", "g"];
const digitSegments: Record<string, string> = {
  "0": "abcdef", "1": "bc", "2": "abdeg", "3": "abcdg", "4": "bcfg",
  "5": "acdfg", "6": "acdefg", "7": "abc", "8": "abcdefg", "9": "abcdfg",
};
const paths = [
  "M 12,3 L 48,3 L 54,9 L 48,15 L 12,15 L 6,9 Z",
  "M 50,17 L 56,11 L 56,49 L 50,55 L 44,49 L 44,23 Z",
  "M 50,57 L 56,63 L 56,101 L 50,107 L 44,95 L 44,69 Z",
  "M 12,103 L 48,103 L 54,109 L 48,115 L 12,115 L 6,109 Z",
  "M 4,63 L 10,57 L 16,69 L 16,95 L 10,107 L 4,101 Z",
  "M 4,11 L 10,17 L 16,23 L 16,49 L 10,55 L 4,49 Z",
  "M 12,53 L 48,53 L 54,59 L 48,65 L 12,65 L 6,59 Z",
];

function Digit({ value }: { value: string }) {
  return <svg className="led-digit" viewBox="0 0 60 118" aria-hidden="true">
    {segments.map((segment, i) => <path key={segment} d={paths[i]} className={(digitSegments[value] ?? "").includes(segment) ? "segment on" : "segment"} />)}
  </svg>;
}

function Index() {
  const [now, setNow] = useState<Date | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 250);
    const syncFullscreen = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => { window.clearInterval(timer); document.removeEventListener("fullscreenchange", syncFullscreen); };
  }, []);
  const values = now ? clockValues(now) : ["00", "00", "00", "00", "00"];
  const labels = ["Months", "Days", "Hours", "Minutes", "Seconds"];
  const date = now?.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }) ?? "Time, illuminated.";
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      setError("");
    } catch { setError("Full screen isn’t available here. Open the preview in a new tab to try it."); }
  }
  return (
    <main className="clock-screen">
      <header className="clock-header">
        <h1><span className="status-dot" /> LED CLOCK</h1>
        <span className="header-note">TIME, ILLUMINATED.</span>
      </header>
      <section className="clock-center" aria-label="Digital clock">
        <div className="live-note"><span className="status-dot" /> LIVE LOCAL TIME <span className="note-divider">/</span> 24-HOUR FORMAT</div>
        <div className="clock-display" role="timer" aria-label={now ? `${values.join(" : ")} — months, days, hours, minutes, seconds` : "Loading local time"} data-testid="clock-display">
          {labels.map((label, i) => <div className="clock-unit" key={label}>
            <div className="digits" data-testid={`value-${label.toLowerCase()}`} aria-label={values[i]}>
              {(values[i] ?? "00").split("").map((value, index) => <Digit key={index} value={value} />)}
            </div>
            <span className="unit-label">{label}</span>
            {i < 4 && <span className="colon" aria-hidden="true"><i /><i /></span>}
          </div>)}
        </div>
        <div className="date-line"><span /> <p>{date}</p> <span /></div>
      </section>
      <footer className="clock-footer">
        <div className="footer-info"><span className="status-dot" /><span>IN SYNC <b>·</b> {now ? Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll("_", " ") : "LOCAL TIME"}</span></div>
        <button className="fullscreen-button" onClick={toggleFullscreen} disabled={!now}>
          {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />} {isFullscreen ? "Exit full screen" : "Full screen"}
        </button>
      </footer>
      {error && <p className="fullscreen-error" role="status">{error}</p>}
    </main>
  );
}
