/** Small functions that turn values into text a person can read. */

import { NAME_MAXIMUM_CHARACTERS } from "./card-constants.js";

const WATTS_PER_KILOWATT = 1000;

/** 1234 -> "1.2 kW", 350 -> "350 W". The sign is dropped: direction is shown by the flow. */
export function formatPower(powerWatts) {
  const absolutePowerWatts = Math.abs(powerWatts);
  if (absolutePowerWatts < WATTS_PER_KILOWATT) {
    return `${Math.round(absolutePowerWatts)} W`;
  }
  return `${(absolutePowerWatts / WATTS_PER_KILOWATT).toFixed(1)} kW`;
}

/** "SURPLUS_SOLAR" -> "Surplus solar". Used for mode names and reason codes. */
export function humaniseCode(code) {
  if (!code) {
    return "";
  }
  const words = String(code).toLowerCase().replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Shortens long names so they fit under a node. */
export function shortenName(name) {
  if (name.length <= NAME_MAXIMUM_CHARACTERS) {
    return name;
  }
  return `${name.slice(0, NAME_MAXIMUM_CHARACTERS - 1)}…`;
}

/** Makes text safe to place inside SVG or HTML. */
export function escapeMarkup(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
