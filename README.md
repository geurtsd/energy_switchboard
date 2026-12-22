# Energy Switchboard

Describe your installation as a power graph; Home Assistant balances solar, battery, grid, island mode, loads and EV charging.

Energy Switchboard lets you describe your installation as segments, sources, switches and consumers, using your own Home Assistant entities. It works out what is powered and where surplus exists, and it can prioritise loads, protect your monthly peak under the Belgian capacity tariff, and plan charging toward a target by a deadline. Safety comes first: it never replaces breakers, interlocks or certified transfer switches.

> **Status:** pre-release skeleton. Nothing is controlled yet.
>
> Repository: https://github.com/geurtsd/energy_switchboard

## Hardware safety disclaimer
Energy Switchboard orchestrates relays, chargers, inverters and thermostats through Home Assistant. It is software. It **never replaces** hardware interlocks, anti-islanding protection, breakers, fuses or certified automatic transfer switches. Your installation must be built to code by a qualified person. You are responsible for the ratings you declare and for how you use this software. It is provided as is, without warranty (see the licence).

## Requirements
- Home Assistant **2026.12.2 or newer**. The integration refuses to start on older versions.

## Installation
**Marketplace or HACS:** add this repository as a custom repository (category: integration), install Energy Switchboard, restart Home Assistant, then add the integration under Settings > Devices & services.

**Manual:** copy `custom_components/energy_switchboard` into the `custom_components` folder of your Home Assistant configuration, restart, then add the integration.

## Configuration
Planned: topology and entity bindings are set up in the UI (config flow and options flow). Sanitised examples will live in `docs/examples/`.

## Architecture (planned)
- Fast loop: reads a snapshot, selects a mode, proposes actions, clamps them to declared ratings, actuates devices set to `control`.
- Slow loop: forecasts, tariff plan, storage strategy and charge goals, written as a plan with a validity window.
- Tariff plans are pluggable. The first plan is the Belgian capacity (peak) tariff.

## Support the project
Energy Switchboard is free and open source. If it saves you money or time, you can support its development:

[Buy me a coffee](https://buymeacoffee.com/kooda)

Bug reports and ideas are welcome in the [issue tracker](https://github.com/geurtsd/energy_switchboard/issues).

## Licence
Apache-2.0. See `LICENSE`.
