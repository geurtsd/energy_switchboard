import assert from "node:assert/strict";
import { test } from "node:test";

import { DOTS_PER_FLOW, MINIMUM_VISIBLE_POWER_WATTS } from "../../custom_components/energy_switchboard/www/card-constants.js";
import { createDemoPayload } from "../../custom_components/energy_switchboard/www/demo-state.js";
import { computeLayout } from "../../custom_components/energy_switchboard/www/layout.js";
import { renderDiagramSvg } from "../../custom_components/energy_switchboard/www/render-svg.js";
import { normaliseViewModel } from "../../custom_components/energy_switchboard/www/view-model.js";

function drawScenario(scenarioName, changePayload = () => {}) {
  const payload = createDemoPayload(scenarioName);
  changePayload(payload);
  const viewModel = normaliseViewModel(payload);
  const layout = computeLayout(viewModel);
  return { viewModel, layout, svg: renderDiagramSvg(viewModel, layout) };
}

function countOccurrences(text, searchText) {
  return text.split(searchText).length - 1;
}

test("every element appears in the drawing", () => {
  const { layout, svg } = drawScenario("grid_connected_sunny");
  for (const nodeId of Object.keys(layout.nodes)) {
    assert.ok(svg.includes(`data-node-id="${nodeId}"`), nodeId);
  }
});

test("every flowing line has the same number of moving dots", () => {
  const { viewModel, svg } = drawScenario("grid_connected_sunny");
  const flowingLineCount = viewModel.flows.filter((flow) => flow.powerWatts >= MINIMUM_VISIBLE_POWER_WATTS).length;
  assert.equal(countOccurrences(svg, "<animateMotion"), flowingLineCount * DOTS_PER_FLOW);
});

test("a flow below the visible threshold has no dots", () => {
  const { svg } = drawScenario("grid_connected_sunny", (payload) => {
    payload.flows.forEach((flow) => {
      flow.power_watts = MINIMUM_VISIBLE_POWER_WATTS - 1;
    });
  });
  assert.equal(countOccurrences(svg, "<animateMotion"), 0);
});

test("charging the battery is drawn against the line direction", () => {
  const { svg } = drawScenario("grid_connected_sunny");
  assert.match(svg, /data-edge-id="battery&gt;dc_segment"[^>]*data-flow-direction="reversed"|data-flow-direction="reversed"[^>]*data-edge-id="battery&gt;dc_segment"|data-edge-id="battery&gt;dc_segment" data-flow-direction="reversed"/);
});

test("discharging the battery is drawn along the line direction", () => {
  const { svg } = drawScenario("island_evening");
  assert.match(svg, /data-edge-id="battery&gt;dc_segment" data-flow-direction="forward"/);
});

test("a segment without power is dimmed", () => {
  const { svg } = drawScenario("island_evening");
  const mainHouseMarkup = svg.slice(svg.indexOf('data-node-id="main_house"'), svg.indexOf('data-node-id="main_house"') + 300);
  assert.match(mainHouseMarkup, /segment-bar--off/);
  const dcSegmentMarkup = svg.slice(svg.indexOf('data-node-id="dc_segment"'), svg.indexOf('data-node-id="dc_segment"') + 300);
  assert.doesNotMatch(dcSegmentMarkup, /segment-bar--off/);
});

test("the unused input of a switch is drawn as an open line", () => {
  const { svg } = drawScenario("grid_connected_sunny");
  assert.match(svg, /class="edge edge--open" data-edge-id="island_ac&gt;ats1"/);
  assert.doesNotMatch(svg, /class="edge edge--open" data-edge-id="main_house&gt;ats1"/);
});

test("estimated flows are drawn dashed", () => {
  const { svg } = drawScenario("island_evening");
  assert.match(svg, /edge--estimated" data-edge-id="island_ac&gt;ats1"/);
});

test("the state of a switch is written under it", () => {
  const { svg } = drawScenario("island_evening");
  assert.match(svg, /data-switch-state="ISLAND"/);
});

test("names are escaped so they cannot break the drawing", () => {
  const { svg } = drawScenario("grid_connected_sunny", (payload) => {
    payload.consumers[0].name = '<script>alert("x")</script>';
  });
  assert.doesNotMatch(svg, /<script>/);
  assert.match(svg, /&lt;script&gt;/);
});

test("charge level of a storage source is shown", () => {
  const { svg } = drawScenario("grid_connected_sunny");
  assert.match(svg, /64 %/);
});
