import assert from "node:assert/strict";
import { test } from "node:test";

import { createDemoPayload, DEMO_SCENARIO_NAMES } from "../../custom_components/energy_switchboard/www/demo-state.js";
import {
  getClosedConnections,
  normaliseViewModel,
  ViewModelError,
} from "../../custom_components/energy_switchboard/www/view-model.js";

test("every demo scenario is a valid view model", () => {
  for (const scenarioName of DEMO_SCENARIO_NAMES) {
    assert.doesNotThrow(() => normaliseViewModel(createDemoPayload(scenarioName)), scenarioName);
  }
});

test("snake_case input becomes the names used inside the card", () => {
  const viewModel = normaliseViewModel(createDemoPayload("grid_connected_sunny"));
  assert.equal(viewModel.modeName, "automatic_optimum");
  assert.equal(viewModel.reasonCode, "SURPLUS_SOLAR");
  assert.equal(viewModel.sources[1].powerWatts, 3200);
  assert.equal(viewModel.sources[3].chargeLevelPercent, 64);
});

test("an id used twice is refused with a clear message", () => {
  const payload = createDemoPayload("grid_connected_sunny");
  payload.consumers[0].id = "grid";
  assert.throws(() => normaliseViewModel(payload), (error) => {
    assert.ok(error instanceof ViewModelError);
    assert.match(error.message, /"grid" is used more than once/);
    return true;
  });
});

test("a consumer pointing at a missing segment is refused and named in the message", () => {
  const payload = createDemoPayload("grid_connected_sunny");
  payload.consumers[0].segment = "basement";
  assert.throws(() => normaliseViewModel(payload), /consumer "heat_pump" refers to segment "basement"/);
});

test("a flow pointing at an unknown element is refused", () => {
  const payload = createDemoPayload("grid_connected_sunny");
  payload.flows.push({ from_id: "pv1", to_id: "nowhere", power_watts: 10 });
  assert.throws(() => normaliseViewModel(payload), /"nowhere", which does not exist/);
});

test("a switch with one port is refused", () => {
  const payload = createDemoPayload("grid_connected_sunny");
  payload.switches[0].ports = ["dc_segment"];
  assert.throws(() => normaliseViewModel(payload), /at least two ports/);
});

test("empty input is refused", () => {
  assert.throws(() => normaliseViewModel(null), ViewModelError);
});

test("closed connections follow the switch state, and an unknown state connects nothing", () => {
  const viewModel = normaliseViewModel(createDemoPayload("grid_connected_sunny"));
  const ats = viewModel.switches.find((switchModel) => switchModel.id === "ats1");
  assert.deepEqual(getClosedConnections(ats), [["main_house", "garage"]]);
  assert.deepEqual(getClosedConnections({ ...ats, state: "SOMETHING_NEW" }), []);
  assert.deepEqual(getClosedConnections({ ...ats, state: null }), []);
});
