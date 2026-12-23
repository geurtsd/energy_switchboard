import assert from "node:assert/strict";
import { test } from "node:test";

import { escapeMarkup, formatPower, humaniseCode, shortenName } from "../../custom_components/energy_switchboard/www/text-format.js";

test("power below one kilowatt is shown in watts, rounded", () => {
  assert.equal(formatPower(0), "0 W");
  assert.equal(formatPower(349.6), "350 W");
});

test("power from one kilowatt is shown in kilowatts with one decimal", () => {
  assert.equal(formatPower(1234), "1.2 kW");
  assert.equal(formatPower(2500), "2.5 kW");
});

test("the sign of the power is not shown", () => {
  assert.equal(formatPower(-2500), "2.5 kW");
});

test("codes become readable sentences", () => {
  assert.equal(humaniseCode("SURPLUS_SOLAR"), "Surplus solar");
  assert.equal(humaniseCode("automatic_optimum"), "Automatic optimum");
  assert.equal(humaniseCode(null), "");
});

test("long names are shortened and short names are kept", () => {
  assert.equal(shortenName("Heat pump"), "Heat pump");
  assert.ok(shortenName("A very long consumer name").endsWith("…"));
  assert.ok(shortenName("A very long consumer name").length <= 14);
});

test("markup characters are escaped", () => {
  assert.equal(escapeMarkup('<b>"Tom & Jerry"</b>'), "&lt;b&gt;&quot;Tom &amp; Jerry&quot;&lt;/b&gt;");
});
