import type { GenderOption } from "./clock";

type WorldBankCountry = {
  id: string;
  iso2Code: string;
  name: string;
  region: { value: string };
};

type WorldBankObservation = { value: number | null };
export type CountryOption = { id: string; iso2Code: string; name: string };

const API = "https://api.worldbank.org/v2";

export async function loadCountries(): Promise<CountryOption[]> {
  const response = await fetch(`${API}/country?format=json&per_page=400`);
  if (!response.ok) throw new Error("Could not load countries.");
  const [, countries] = (await response.json()) as [unknown, WorldBankCountry[]];
  return countries
    .filter(country => country.region.value !== "Aggregates")
    .map(country => ({ id: country.id, iso2Code: country.iso2Code, name: country.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function countryLifespan(countryCode: string, gender: GenderOption): Promise<number> {
  const indicator = gender === "woman"
    ? "SP.DYN.LE00.FE.IN"
    : gender === "man"
      ? "SP.DYN.LE00.MA.IN"
      : "SP.DYN.LE00.IN";
  const response = await fetch(
    `${API}/country/${countryCode}/indicator/${indicator}?format=json&per_page=100`,
  );
  if (!response.ok) throw new Error("Could not load the life expectancy estimate.");
  const [, observations] = (await response.json()) as [unknown, WorldBankObservation[]];
  const estimate = observations.find(observation => observation.value !== null)?.value;
  if (estimate === undefined || estimate === null) {
    throw new Error("There is no recent estimate for this country and selection.");
  }
  return Math.round(estimate);
}
