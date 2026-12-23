import assert from "node:assert/strict";
import { test } from "node:test";

import { createDemoPayload } from "../../custom_components/energy_switchboard/www/demo-state.js";
import { computeLayout, routeToPathData } from "../../custom_components/energy_switchboard/www/layout.js";
import { normaliseViewModel } from "../../custom_components/energy_switchboard/www/view-model.js";

const viewModel = normaliseViewModel(createDemoPayload("grid_connected_sunny"));
const layout = computeLayout(viewModel);
const nodeOf = (id) => layout.nodes[id];

test("every element gets a position", () => {
  const expectedCount =
    viewModel.segments.length + viewModel.sources.length + viewModel.switches.length + viewModel.consumers.length;
  assert.equal(Object.keys(layout.nodes).length, expectedCount);
  for (const node of Object.values(layout.nodes)) {
    assert.ok(Number.isFinite(node.x) && Number.isFinite(node.y), node.id);
  }
});

test("a source is left of its segment and a consumer is right of its segment", () => {
  for (const source of viewModel.sources) {
    assert.ok(nodeOf(source.id).x < nodeOf(source.segmentId).x, source.id);
  }
  for (const consumer of viewModel.consumers) {
    assert.ok(nodeOf(consumer.id).x > nodeOf(consumer.segmentId).x, consumer.id);
  }
});

test("the ATS sits between its input segments and its output segment", () => {
  assert.ok(nodeOf("main_house").x < nodeOf("ats1").x);
  assert.ok(nodeOf("island_ac").x < nodeOf("ats1").x);
  assert.ok(nodeOf("ats1").x < nodeOf("garage").x);
});

test("a converter sits between the segments it joins", () => {
  assert.ok(nodeOf("dc_segment").x < nodeOf("converter1").x);
  assert.ok(nodeOf("converter1").x < nodeOf("island_ac").x);
});

test("no two elements overlap", () => {
  const nodes = Object.values(layout.nodes);
  for (let first = 0; first < nodes.length; first += 1) {
    for (let second = first + 1; second < nodes.length; second += 1) {
      const a = nodes[first];
      const b = nodes[second];
      const overlapsHorizontally = Math.abs(a.x - b.x) < (a.width + b.width) / 2;
      const overlapsVertically = Math.abs(a.y - b.y) < (a.height + b.height) / 2;
      assert.ok(!(overlapsHorizontally && overlapsVertically), `${a.id} overlaps ${b.id}`);
    }
  }
});

test("the same input always gives the same layout", () => {
  assert.deepEqual(computeLayout(viewModel), computeLayout(viewModel));
});

test("the layout does not depend on live values, only on the topology", () => {
  const islandLayout = computeLayout(normaliseViewModel(createDemoPayload("island_evening")));
  assert.deepEqual(islandLayout.nodes, layout.nodes);
});

test("positions given by the user win", () => {
  const moved = computeLayout(viewModel, { ats1: { x: 1000, y: 50 } });
  assert.equal(moved.nodes.ats1.x, 1000);
  assert.equal(moved.nodes.ats1.y, 50);
  assert.equal(moved.nodes.garage.x, layout.nodes.garage.x);
});

test("positions for unknown elements are ignored", () => {
  assert.doesNotThrow(() => computeLayout(viewModel, { nothing_here: { x: 1, y: 1 } }));
});

test("the diagram is large enough to hold every element", () => {
  for (const node of Object.values(layout.nodes)) {
    assert.ok(node.x + node.width / 2 <= layout.widthPixels);
    assert.ok(node.y + node.height / 2 <= layout.heightPixels);
  }
});

test("an installation without any element gives an empty layout", () => {
  const emptyLayout = computeLayout(normaliseViewModel({}));
  assert.deepEqual(emptyLayout.edges, []);
  assert.ok(emptyLayout.widthPixels > 0);
});

test("a loop between two switches does not hang the layout", () => {
  const payload = {
    segments: [{ id: "a" }, { id: "b" }],
    sources: [{ id: "s", segment: "a" }],
    switches: [
      { id: "x", ports: ["a", "b"], connections: { ON: [["a", "b"]] }, state: "ON" },
      { id: "y", ports: ["b", "a"], connections: { ON: [["b", "a"]] }, state: "ON" },
    ],
  };
  assert.doesNotThrow(() => computeLayout(normaliseViewModel(payload)));
});

test("a line through points runs smoothly and can be reversed", () => {
  const points = [
    { x: 0, y: 10 },
    { x: 200, y: 90 },
  ];
  assert.equal(routeToPathData(points), "M 0 10 C 100 10, 100 90, 200 90");
  assert.equal(routeToPathData(points, true), "M 200 90 C 100 90, 100 10, 0 10");
});

test("a line that skips columns passes through every skipped column", () => {
  const edge = layout.edges.find((candidate) => candidate.id === "main_house>ats1");
  assert.ok(edge.points.length > 2);
});

function samplePointsAlongRoute(points) {
  const samples = [];
  for (let part = 0; part < points.length - 1; part += 1) {
    const [from, to] = [points[part], points[part + 1]];
    const middleX = (from.x + to.x) / 2;
    for (let step = 0; step <= 40; step += 1) {
      const t = step / 40;
      const along = 3 * (1 - t) * t * t + t * t * t;
      const startShare = (1 - t) ** 3 + 3 * (1 - t) ** 2 * t;
      samples.push({
        x: (1 - t) ** 3 * from.x + 3 * (1 - t) ** 2 * t * middleX + 3 * (1 - t) * t * t * middleX + t ** 3 * to.x,
        y: startShare * from.y + along * to.y,
      });
    }
  }
  return samples;
}

test("no line runs through an element it does not connect", () => {
  for (const scenarioName of ["grid_connected_sunny", "island_evening"]) {
    const scenarioLayout = computeLayout(normaliseViewModel(createDemoPayload(scenarioName)));
    for (const edge of scenarioLayout.edges) {
      const strangers = Object.values(scenarioLayout.nodes).filter((node) => node.id !== edge.fromId && node.id !== edge.toId);
      for (const sample of samplePointsAlongRoute(edge.points)) {
        for (const node of strangers) {
          const isInside = Math.abs(sample.x - node.x) < node.width / 2 && Math.abs(sample.y - node.y) < node.height / 2;
          assert.ok(!isInside, `line ${edge.id} runs through ${node.id}`);
        }
      }
    }
  }
});
