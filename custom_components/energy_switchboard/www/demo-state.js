/**
 * Demo data for previewing the card without a live integration.
 * It shows an example installation: two solar plants, a battery, a converter and an ATS.
 * All names and numbers are illustrative.
 */

const DEMO_TOPOLOGY = {
  segments: [
    { id: "main_house", name: "Main house", kind: "ac" },
    { id: "dc_segment", name: "DC segment", kind: "dc" },
    { id: "island_ac", name: "Island AC", kind: "ac" },
    { id: "garage", name: "Garage", kind: "ac" },
  ],
  switches: [
    {
      id: "converter1",
      name: "Converter",
      ports: ["dc_segment", "island_ac"],
      connections: { ON: [["dc_segment", "island_ac"]], OFF: [] },
    },
    {
      id: "ats1",
      name: "ATS",
      ports: ["main_house", "island_ac", "garage"],
      connections: { GRID: [["main_house", "garage"]], ISLAND: [["island_ac", "garage"]] },
    },
  ],
};

const DEMO_SCENARIOS = {
  // The grid is connected and the sun covers everything, with spare power charging the battery.
  grid_connected_sunny: {
    mode: "automatic_optimum",
    reason_code: "SURPLUS_SOLAR",
    segments: [
      { ...DEMO_TOPOLOGY.segments[0], energised: true },
      { ...DEMO_TOPOLOGY.segments[1], energised: true },
      { ...DEMO_TOPOLOGY.segments[2], energised: false },
      { ...DEMO_TOPOLOGY.segments[3], energised: true },
    ],
    sources: [
      { id: "grid", colour: "var(--energy-grid-consumption-color, #488fc2)", name: "Grid", segment: "main_house", power_watts: 0 },
      { id: "pv1", colour: "var(--energy-solar-color, #ff9800)", name: "Solar 1", segment: "main_house", power_watts: 3200 },
      { id: "pv2", colour: "#ffb74d", name: "Solar 2", segment: "dc_segment", power_watts: 1800 },
      { id: "battery", colour: "var(--energy-battery-out-color, #4db6ac)", name: "Battery", segment: "dc_segment", power_watts: 1800, charge_level_percent: 64 },
    ],
    switches: [
      { ...DEMO_TOPOLOGY.switches[0], state: "OFF" },
      { ...DEMO_TOPOLOGY.switches[1], state: "GRID" },
    ],
    consumers: [
      { id: "heat_pump", name: "Heat pump", segment: "main_house", power_watts: 900 },
      { id: "ev_charger", name: "Car charger", segment: "garage", power_watts: 2300 },
    ],
    flows: [
      { from_id: "pv1", to_id: "main_house", power_watts: 3200, origin_id: "pv1" },
      { from_id: "main_house", to_id: "heat_pump", power_watts: 900, origin_id: "pv1" },
      { from_id: "main_house", to_id: "ats1", power_watts: 2300, origin_id: "pv1" },
      { from_id: "ats1", to_id: "garage", power_watts: 2300, origin_id: "pv1", estimated: true },
      { from_id: "garage", to_id: "ev_charger", power_watts: 2300, origin_id: "pv1" },
      { from_id: "pv2", to_id: "dc_segment", power_watts: 1800, origin_id: "pv2" },
      { from_id: "dc_segment", to_id: "battery", power_watts: 1800, origin_id: "pv2" },
    ],
  },

  // The grid is lost in the evening. The battery supplies the garage through the converter and the ATS.
  island_evening: {
    mode: "safe_island",
    reason_code: "ISLAND_GRID_LOSS",
    segments: [
      { ...DEMO_TOPOLOGY.segments[0], energised: false },
      { ...DEMO_TOPOLOGY.segments[1], energised: true },
      { ...DEMO_TOPOLOGY.segments[2], energised: true },
      { ...DEMO_TOPOLOGY.segments[3], energised: true },
    ],
    sources: [
      { id: "grid", colour: "var(--energy-grid-consumption-color, #488fc2)", name: "Grid", segment: "main_house", power_watts: 0 },
      { id: "pv1", colour: "var(--energy-solar-color, #ff9800)", name: "Solar 1", segment: "main_house", power_watts: 0 },
      { id: "pv2", colour: "#ffb74d", name: "Solar 2", segment: "dc_segment", power_watts: 0 },
      { id: "battery", colour: "var(--energy-battery-out-color, #4db6ac)", name: "Battery", segment: "dc_segment", power_watts: 1400, charge_level_percent: 41 },
    ],
    switches: [
      { ...DEMO_TOPOLOGY.switches[0], state: "ON" },
      { ...DEMO_TOPOLOGY.switches[1], state: "ISLAND" },
    ],
    consumers: [
      { id: "heat_pump", name: "Heat pump", segment: "main_house", power_watts: 0 },
      { id: "ev_charger", name: "Car charger", segment: "garage", power_watts: 1400 },
    ],
    flows: [
      { from_id: "battery", to_id: "dc_segment", power_watts: 1400, origin_id: "battery" },
      { from_id: "dc_segment", to_id: "converter1", power_watts: 1400, origin_id: "battery" },
      { from_id: "converter1", to_id: "island_ac", power_watts: 1400, origin_id: "battery", estimated: true },
      { from_id: "island_ac", to_id: "ats1", power_watts: 1400, origin_id: "battery", estimated: true },
      { from_id: "ats1", to_id: "garage", power_watts: 1400, origin_id: "battery", estimated: true },
      { from_id: "garage", to_id: "ev_charger", power_watts: 1400, origin_id: "battery" },
    ],
  },
};

export const DEMO_SCENARIO_NAMES = Object.keys(DEMO_SCENARIOS);

/** Returns a copy of the demo payload, in the same format the integration will send. */
export function createDemoPayload(scenarioName) {
  const scenario = DEMO_SCENARIOS[scenarioName];
  if (!scenario) {
    throw new Error(`Unknown demo scenario "${scenarioName}". Choose one of: ${DEMO_SCENARIO_NAMES.join(", ")}.`);
  }
  return structuredClone(scenario);
}
