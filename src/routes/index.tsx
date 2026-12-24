import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { CalendarIcon, Maximize, Minimize } from "lucide-react";
import { format } from "date-fns";
import { ASSUMED_LIFESPAN, clockValues, estimatedEndDate, validBirthday } from "../lib/clock";
import { Button } from "../components/ui/button";
import { Calendar } from "../components/ui/calendar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "../components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "LED Clock — Life countdown" },
    { name: "description", content: "An illustrative birthday-based lifespan countdown in months, days, hours, minutes, and seconds. Not a medical prediction." },
    { property: "og:title", content: "LED Clock — Life countdown" },
    { property: "og:description", content: "A black and red illustrative lifespan countdown. Not a prediction of death." },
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
  const [birthday, setBirthday] = useState<Date>();
  const [gender, setGender] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [target, setTarget] = useState<Date | null>(null);
  const [formError, setFormError] = useState("");
  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 250);
    const syncFullscreen = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => { window.clearInterval(timer); document.removeEventListener("fullscreenchange", syncFullscreen); };
  }, []);
  const values = now && target ? clockValues(now, target) : ["00", "00", "00", "00", "00"];
  const labels = ["Months", "Days", "Hours", "Minutes", "Seconds"];
  const date = target ? `Assumed end date · ${format(target, "MMMM d, yyyy")}` : "Your time is more than a number.";
  const elapsed = Boolean(now && target && target <= now);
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
        <span className="header-note">MAKE YOUR TIME COUNT.</span>
      </header>
      <section className="clock-center" aria-label="Digital clock">
        <form className="life-form" onSubmit={event => {
          event.preventDefault();
          if (!now || !birthday || !validBirthday(birthday, now) || !gender) {
            setFormError("Choose a birthday that is not in the future and select your gender.");
            return;
          }
          setTarget(estimatedEndDate(birthday));
          setFormError("");
        }}>
          <div className="life-field">
            <label id="birthday-label">Your birthday</label>
            <Dialog open={calendarOpen} onOpenChange={setCalendarOpen}>
              <DialogTrigger asChild><Button type="button" variant="outline" className="life-input" aria-labelledby="birthday-label" disabled={!now}><CalendarIcon />{birthday ? format(birthday, "MMM d, yyyy") : "Pick your birthday"}</Button></DialogTrigger>
              <DialogContent className="birthday-popup">
                <DialogHeader>
                  <DialogTitle>Pick your birthday</DialogTitle>
                  <DialogDescription>Choose your birth month, year, and day.</DialogDescription>
                </DialogHeader>
                <Calendar mode="single" captionLayout="dropdown" startMonth={new Date(1900, 0)} endMonth={now ?? new Date(2026, 11)} defaultMonth={birthday ?? new Date(1990, 0)} selected={birthday} onSelect={value => { setBirthday(value); if (value) setCalendarOpen(false); }} disabled={date => !now || !validBirthday(date, now)} className="p-3 pointer-events-auto" />
              </DialogContent>
            </Dialog>
          </div>
          <div className="life-field">
            <label id="gender-label">Your gender</label>
            <Select value={gender} onValueChange={setGender}>
              <SelectTrigger className="life-input" aria-labelledby="gender-label"><SelectValue placeholder="Select gender" /></SelectTrigger>
              <SelectContent><SelectItem value="woman">Woman</SelectItem><SelectItem value="man">Man</SelectItem><SelectItem value="nonbinary">Non-binary</SelectItem><SelectItem value="self-described">Self-described</SelectItem><SelectItem value="undisclosed">Prefer not to say</SelectItem></SelectContent>
            </Select>
          </div>
          <Button type="submit" className="countdown-submit" disabled={!now}>{target ? "Update countdown" : "Start countdown"}</Button>
        </form>
        {formError && <p className="life-message" role="alert">{formError}</p>}
        <div className="live-note"><span className="status-dot" /> {target ? "LIFE COUNTDOWN" : "YOUR LIFE COUNTDOWN"} <span className="note-divider">/</span> ILLUSTRATIVE ONLY</div>
        <div className="clock-display" style={{ gridTemplateColumns: values.map(value => `${value.length}fr`).join(" ") }} role="timer" aria-label={target ? `${values.join(" : ")} remaining — months, days, hours, minutes, seconds` : "Enter your birthday and gender to start"} data-testid="clock-display">
          {labels.map((label, i) => <div className="clock-unit" key={label}>
            <div className="digits" data-testid={`value-${label.toLowerCase()}`} aria-label={values[i]}>
              {(values[i] ?? "00").split("").map((value, index) => <Digit key={index} value={value} />)}
              {i < 4 && <span className="colon" aria-hidden="true"><i /><i /></span>}
            </div>
            <span className="unit-label">{label}</span>
          </div>)}
        </div>
        <div className="date-line"><span /> <p>{date}</p> <span /></div>
        <p className="life-disclaimer">Assumes a lifespan of {ASSUMED_LIFESPAN} years for all genders. Gender does not change this estimate.<br />This cannot predict your death date. For reflection only, not medical advice.</p>
        {elapsed && <p className="life-message" role="status">You’ve reached the assumed age—not the end of your life. This countdown is only an illustration.</p>}
      </section>
      <footer className="clock-footer">
        <div className="footer-info"><span className="status-dot" /><span>ILLUSTRATIVE <b>·</b> DETAILS NOT SAVED</span></div>
        <button className="fullscreen-button" onClick={toggleFullscreen} disabled={!now}>
          {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />} {isFullscreen ? "Exit full screen" : "Full screen"}
        </button>
      </footer>
      {error && <p className="fullscreen-error" role="status">{error}</p>}
    </main>
  );
}
