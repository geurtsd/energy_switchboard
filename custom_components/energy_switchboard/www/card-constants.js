/**
 * Numbers and names used by the diagram card.
 * Every value has a plain-English comment, so nothing in the other files is a magic number.
 */

// ---- Distances (pixels) ----
export const COLUMN_SPACING_PIXELS = 210; // horizontal distance between two columns of nodes
export const ROW_SPACING_PIXELS = 110; // vertical distance between two nodes in one column
export const DIAGRAM_MARGIN_PIXELS = 60; // empty space around the whole diagram

// ---- Node sizes (pixels) ----
export const CIRCLE_RADIUS_PIXELS = 36; // sources and consumers are circles
export const SEGMENT_BAR_WIDTH_PIXELS = 140; // a segment is drawn as a bus bar
export const SEGMENT_BAR_HEIGHT_PIXELS = 32;
export const SWITCH_BOX_SIZE_PIXELS = 40; // a switch is drawn as a small square

// ---- Flow animation ----
export const MINIMUM_VISIBLE_POWER_WATTS = 5; // below this a flow counts as "no flow"
export const SLOWEST_DOT_SECONDS = 6; // time for a dot to cross a line at very low power
export const FASTEST_DOT_SECONDS = 0.8; // time for a dot to cross a line at high power
export const POWER_FOR_FASTEST_DOTS_WATTS = 5000; // at or above this power dots move fastest
export const DOTS_PER_FLOW = 3; // number of moving dots on one flowing line
export const THINNEST_LINE_PIXELS = 2; // line width at very low power
export const THICKEST_LINE_PIXELS = 7; // line width at high power
export const POWER_FOR_THICKEST_LINE_WATTS = 5000; // at or above this power the line is thickest
export const IDLE_LINE_PIXELS = 2; // width of a line without flow

// ---- Text ----
export const NAME_MAXIMUM_CHARACTERS = 14; // longer names are shortened with an ellipsis

// ---- Colours ----
// The first source gets the first colour, the second source the second, and so on.
// The Home Assistant energy colours are used when the theme defines them.
export const SOURCE_COLOUR_PALETTE = [
  "var(--energy-solar-color, #ff9800)",
  "var(--energy-grid-consumption-color, #488fc2)",
  "var(--energy-battery-out-color, #4db6ac)",
  "var(--energy-gas-color, #8e021b)",
  "#9c27b0",
  "#8bc34a",
];
export const NEUTRAL_COLOUR = "var(--secondary-text-color, #727272)"; // used when a flow has no known origin

// ---- Names shared between files ----
export const NODE_KINDS = {
  SOURCE: "source",
  SEGMENT: "segment",
  SWITCH: "switch",
  CONSUMER: "consumer",
};

// Websocket command the integration will provide for live state.
// Not implemented in the integration yet: the card runs on demo data until it is.
export const LIVE_STATE_COMMAND = "energy_switchboard/subscribe_state";
