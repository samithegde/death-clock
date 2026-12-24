import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { CalendarIcon, List, Map as MapIcon, Maximize, Minimize } from "lucide-react";
import { format } from "date-fns";
import type { WorldMapData } from "@svg-maps/world";
import { clockValues, estimatedEndDate, validBirthday, type ClockUnitMode, type GenderOption } from "../lib/clock";
import { countryLifespan, loadCountries, type CountryOption } from "../lib/life-expectancy";
import { CLOCK_SETTINGS_KEY, parseClockSettings, serializeClockSettings } from "../lib/clock-settings";
import { Button } from "../components/ui/button";
import { Calendar } from "../components/ui/calendar";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "../components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "death clock | by samit" },
    { name: "description", content: "A live countdown based on your birthday and average life expectancy." },
    { property: "og:title", content: "death clock | by samit" },
    { property: "og:description", content: "A live countdown based on average life expectancy." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

const segments = ["a", "b", "c", "d", "e", "f", "g"];
const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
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
  const [calendarMonth, setCalendarMonth] = useState(new Date(1990, 0));
  const [gender, setGender] = useState<GenderOption | "">("");
  const [country, setCountry] = useState("CAN");
  const [countries, setCountries] = useState<CountryOption[]>([]);
  const [countryView, setCountryView] = useState<"map" | "list">("map");
  const [worldMap, setWorldMap] = useState<WorldMapData>();
  const [mapLoadError, setMapLoadError] = useState(false);
  const [lifespan, setLifespan] = useState<number>();
  const [unitMode, setUnitMode] = useState<ClockUnitMode>("months");
  const [setupOpen, setSetupOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [target, setTarget] = useState<Date | null>(null);
  const [formError, setFormError] = useState("");
  const currentYear = now ? now.getFullYear() : new Date().getFullYear();
  const calendarYears = useMemo(
    () => Array.from({ length: currentYear - 1899 }, (_, index) => String(currentYear - index)),
    [currentYear],
  );
  const countriesByIso2 = useMemo(
    () => new Map(countries.map(option => [option.iso2Code.toLowerCase(), option])),
    [countries],
  );
  useEffect(() => {
    const currentTime = new Date();
    setNow(currentTime);
    try {
      const saved = parseClockSettings(window.localStorage.getItem(CLOCK_SETTINGS_KEY));
      if (saved && validBirthday(saved.birthday, currentTime)) {
        setBirthday(saved.birthday);
        setCountry(saved.country);
        setGender(saved.gender);
        setLifespan(saved.lifespan);
        setTarget(estimatedEndDate(saved.birthday, saved.lifespan));
      } else {
        if (saved) setFormError("Saved birthday is no longer valid. Please enter it again.");
        setSetupOpen(true);
      }
    } catch {
      setFormError("Saved details could not be read. Please enter them again.");
      setSetupOpen(true);
    }
    loadCountries().then(setCountries).catch(() => setFormError("Could not load the country list. Check your connection and try again."));
    const timer = window.setInterval(() => setNow(new Date()), 250);
    const syncFullscreen = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", syncFullscreen);
    return () => { window.clearInterval(timer); document.removeEventListener("fullscreenchange", syncFullscreen); };
  }, []);
  useEffect(() => {
    if (!setupOpen || countryView !== "map" || worldMap) return;
    let cancelled = false;
    import("@svg-maps/world").then(({ default: map }) => {
      if (!cancelled) setWorldMap(map);
    }).catch(error => {
      if (!cancelled) {
        console.error("Could not load the world map.", error);
        setMapLoadError(true);
      }
    });
    return () => { cancelled = true; };
  }, [countryView, setupOpen, worldMap]);
  const labels = unitMode === "years"
    ? ["Years", "Months", "Days", "Hours", "Minutes"]
    : unitMode === "days"
      ? ["Days", "Hours", "Minutes", "Seconds"]
      : ["Months", "Days", "Hours", "Minutes", "Seconds"];
  const values = now && target ? clockValues(now, target, unitMode) : labels.map(() => "00");
  const date = target ? `Estimate ends around ${format(target, "MMMM d, yyyy")}` : "Your clock starts here.";
  const elapsed = Boolean(now && target && target <= now);
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      setError("");
    } catch { setError("Full screen is not available here. Try opening the page in a new tab."); }
  }
  return (
    <main className="clock-screen">
      <header className="clock-header">
        <h1>death clock</h1>
        <span className="header-note">a life expectancy countdown.</span>
      </header>
      <section className="clock-center" aria-label="Digital clock">
        <Dialog open={setupOpen} onOpenChange={setSetupOpen}>
          <DialogContent className="setup-popup">
            <DialogHeader>
              <DialogTitle>{target ? "Change your details" : "Set up your clock"}</DialogTitle>
              <DialogDescription>Enter your birthday, country, and gender to get an estimate.</DialogDescription>
            </DialogHeader>
            <form className="life-form" onSubmit={async event => {
              event.preventDefault();
              if (!now || !birthday || !validBirthday(birthday, now) || !country || !gender) {
                setFormError("Choose a valid birthday, country, and gender.");
                return;
              }
              let estimate: number;
              try {
                estimate = await countryLifespan(country, gender);
              } catch {
                setFormError("Could not load an estimate. Check your connection and try again.");
                return;
              }
              try {
                window.localStorage.setItem(CLOCK_SETTINGS_KEY, serializeClockSettings({
                  birthday,
                  country,
                  gender,
                  lifespan: estimate,
                }));
              } catch {
                setFormError("Could not save your details in this browser. Check your storage settings and try again.");
                return;
              }
              setLifespan(estimate);
              setTarget(estimatedEndDate(birthday, estimate));
              setFormError("");
              setSetupOpen(false);
            }}>
              <div className="life-field">
                <label id="birthday-label">Birthday</label>
                <Popover open={calendarOpen} onOpenChange={open => {
                  setCalendarOpen(open);
                  if (open) setCalendarMonth(birthday ?? new Date(1990, 0));
                }}>
                  <PopoverTrigger asChild><Button type="button" variant="outline" className="life-input" aria-labelledby="birthday-label" disabled={!now || !countries.length}><CalendarIcon />{birthday ? format(birthday, "MMM d, yyyy") : "Choose a date"}</Button></PopoverTrigger>
                  <PopoverContent className="birthday-popup" align="start">
                    <div className="birthday-selects">
                      <Select value={String(calendarMonth.getMonth())} onValueChange={month => setCalendarMonth(current => new Date(current.getFullYear(), Number(month), 1))}>
                        <SelectTrigger className="birthday-select" aria-label="Birth month"><SelectValue /></SelectTrigger>
                        <SelectContent>{monthNames.map((month, index) => <SelectItem key={month} value={String(index)}>{month}</SelectItem>)}</SelectContent>
                      </Select>
                      <Select value={String(calendarMonth.getFullYear())} onValueChange={year => setCalendarMonth(current => new Date(Number(year), current.getMonth(), 1))}>
                        <SelectTrigger className="birthday-select" aria-label="Birth year"><SelectValue /></SelectTrigger>
                        <SelectContent>{calendarYears.map(year => <SelectItem key={year} value={year}>{year}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <Calendar mode="single" captionLayout="label" month={calendarMonth} onMonthChange={setCalendarMonth} classNames={{ month_caption: "text-transparent" }} selected={birthday} onSelect={value => { setBirthday(value); if (value) setCalendarOpen(false); }} disabled={date => !now || !validBirthday(date, now)} className="p-1 pointer-events-auto" />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="life-field">
                <label id="country-label">Country</label>
                <div className="country-view-toggle" role="group" aria-label="Country selection view">
                  <button type="button" className={countryView === "map" ? "selected" : ""} aria-pressed={countryView === "map"} onClick={() => { setCountryView("map"); setMapLoadError(false); setFormError(""); }}><MapIcon size={14} />Map</button>
                  <button type="button" className={countryView === "list" ? "selected" : ""} aria-pressed={countryView === "list"} onClick={() => { setCountryView("list"); setMapLoadError(false); setFormError(""); }}><List size={14} />List</button>
                </div>
                {countryView === "map" ? <>
                  <div className="country-map">
                    {worldMap ? <svg className="country-map-art" viewBox={worldMap.viewBox} role="group" aria-label="World map. Select a country.">
                      {worldMap.locations.map(location => {
                        const option = countriesByIso2.get(location.id.toLowerCase());
                        const selected = option?.id === country;
                        return <path
                          key={location.id}
                          d={location.path}
                          className={`country-map-shape${option ? " selectable" : ""}${selected ? " selected" : ""}`}
                          role={option ? "button" : undefined}
                          tabIndex={option ? 0 : undefined}
                          aria-label={option ? `Select ${option.name}` : location.name}
                          aria-pressed={option ? selected : undefined}
                          onClick={option ? () => { setCountry(option.id); setFormError(""); } : undefined}
                          onKeyDown={option ? event => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              setCountry(option.id);
                              setFormError("");
                            }
                          } : undefined}
                        >
                          <title>{location.name}</title>
                        </path>;
                      })}
                    </svg> : <p className="country-map-loading" role={mapLoadError ? "alert" : "status"}>{mapLoadError ? "Map unavailable. Choose List instead." : "Loading country map..."}</p>}
                  </div>
                  <p className="country-map-selection">{countries.find(option => option.id === country)?.name ?? "Select a country on the map"}</p>
                  <p className="country-map-credit">
                    Map data: <a href="https://mapsvg.com/maps/world" target="_blank" rel="noreferrer">MapSVG</a>
                    {" via "}
                    <a href="https://github.com/VictorCazanave/svg-maps/tree/master/packages/world" target="_blank" rel="noreferrer">svg-maps</a>
                    {" · "}
                    <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>
                  </p>
                </> : <Select value={country} onValueChange={value => { setCountry(value); setFormError(""); }}>
                  <SelectTrigger className="life-input" aria-labelledby="country-label"><SelectValue placeholder="Choose a country" /></SelectTrigger>
                  <SelectContent>{countries.map(option => <SelectItem key={option.id} value={option.id}>{option.name}</SelectItem>)}</SelectContent>
                </Select>}
              </div>
              <div className="life-field">
                <label id="gender-label">Gender</label>
                <Select value={gender} onValueChange={value => setGender(value as GenderOption)}>
                  <SelectTrigger className="life-input" aria-labelledby="gender-label"><SelectValue placeholder="Choose an option" /></SelectTrigger>
                  <SelectContent><SelectItem value="woman">Woman</SelectItem><SelectItem value="man">Man</SelectItem><SelectItem value="nonbinary">Non-binary</SelectItem><SelectItem value="self-described">Another gender</SelectItem><SelectItem value="undisclosed">Prefer not to say</SelectItem></SelectContent>
                </Select>
              </div>
              {formError && <p className="life-message" role="alert">{formError}</p>}
              <Button type="submit" className="countdown-submit" disabled={!now || !countries.length}>{target ? "Update clock" : "Start the clock"}</Button>
            </form>
          </DialogContent>
        </Dialog>
        <Button type="button" variant="outline" className="setup-trigger" onClick={() => setSetupOpen(true)}>{target ? "Change details" : "Set up your clock"}</Button>
        <div className="clock-display" style={{ gridTemplateColumns: values.map(value => `${value.length}fr`).join(" ") }} role="timer" aria-label={target ? `${values.join(" : ")} remaining — ${labels.join(", ").toLowerCase()}` : "Set up the clock to begin"} data-testid="clock-display">
          {labels.map((label, i) => <div className="clock-unit" key={label}>
            <div className="digits" data-testid={`value-${label.toLowerCase()}`} aria-label={values[i]}>
              {(values[i] ?? "00").split("").map((value, index) => <Digit key={index} value={value} />)}
              {i < 4 && <span className="colon" aria-hidden="true"><i /><i /></span>}
            </div>
            <span className="unit-label">{label}</span>
          </div>)}
        </div>
        {target && <div className="date-line"><span /> <p>{date}</p> <span /></div>}
        <p className="life-disclaimer">{lifespan ? `${countries.find(option => option.id === country)?.name ?? "country"} average: about ${lifespan} years. Non-binary and other options use the overall average.` : "Choose your country and gender to see an estimate."}<br />Based on <a href="https://data.worldbank.org/indicator/SP.DYN.LE00.IN" target="_blank" rel="noreferrer">World Bank data</a>. An average cannot predict an individual life.<br />Your settings are saved only in this browser. Country and gender are sent to the World Bank only to look up an average.</p>
        {elapsed && <p className="life-message" role="status">This estimate has passed. It says nothing about how much time you have left.</p>}
      </section>
      <footer className="clock-footer">
        <div className="footer-actions">
          <div className="unit-toggle" role="group" aria-label="Largest time unit">
            {(["years", "months", "days"] as const).map(mode => (
              <button
                key={mode}
                type="button"
                className="unit-toggle-option"
                aria-pressed={unitMode === mode}
                onClick={() => setUnitMode(mode)}
              >
                {mode}
              </button>
            ))}
          </div>
          <button className="fullscreen-button" onClick={toggleFullscreen} disabled={!now || !countries.length}>
            {isFullscreen ? <Minimize size={15} /> : <Maximize size={15} />} {isFullscreen ? "Exit full screen" : "Go full screen"}
          </button>
        </div>
      </footer>
      {error && <p className="fullscreen-error" role="status">{error}</p>}
    </main>
  );
}
