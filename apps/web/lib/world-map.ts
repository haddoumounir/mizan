import type { ChoroplethFeature } from "@workspace/ui/components/charts/choropleth";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
// shortcut: the small file, without the smallest countries (Singapore, Malta). Those stay in the
// list next to the map. Use countries-50m.json, seven times larger, when they are needed on it.
import world from "world-atlas/countries-110m.json";

const topology = world as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
export const worldMap = feature(topology, topology.objects.countries);

/** Names on the map that differ from the usual English ones. */
const namesOnMap: Record<string, string> = {
  BA: "Bosnia and Herz.",
  CD: "Dem. Rep. Congo",
  CF: "Central African Rep.",
  CG: "Congo",
  CI: "Côte d'Ivoire",
  DO: "Dominican Rep.",
  EH: "W. Sahara",
  FK: "Falkland Is.",
  GQ: "Eq. Guinea",
  MK: "Macedonia",
  MM: "Myanmar",
  PS: "Palestine",
  SB: "Solomon Is.",
  SS: "S. Sudan",
  SZ: "eSwatini",
  TR: "Turkey",
  TT: "Trinidad and Tobago",
  US: "United States of America",
};
/** The languages a sales file may name its countries in. */
const languages = ["en", "fr", "es", "pt", "de", "it", "ar"];

const simple = (name: string) =>
  name
    .normalize("NFD")
    .replace(/\p{Diacritic}|[^\p{Letter}]/gu, "")
    .toLowerCase();

function readNames() {
  const byName = new Map<string, ChoroplethFeature>();
  for (const country of worldMap.features) byName.set(simple(country.properties.name), country);
  const names = languages.map(
    (language) => new Intl.DisplayNames(language, { type: "region", fallback: "none" }),
  );
  const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  for (const code of letters.flatMap((first) => letters.map((second) => first + second))) {
    const translated = names.map((language) => language.of(code));
    const country = byName.get(simple(namesOnMap[code] ?? translated[0] ?? ""));
    if (!country) continue;
    for (const name of [code, ...translated]) if (name) byName.set(simple(name), country);
  }
  for (const [name, code] of [
    ["UK", "GB"],
    ["USA", "US"],
  ] as const) {
    const country = byName.get(simple(code));
    if (country) byName.set(simple(name), country);
  }
  return byName;
}

const countries = readNames();

/** The country on the map, from its name in one of the languages above or its two-letter code. */
export const findCountry = (name: string) => countries.get(simple(name));
