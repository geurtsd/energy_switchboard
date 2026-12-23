# Contributing

Thank you for helping. Please read this first.

## Ground rules
- Safety first. This software orchestrates relays, chargers, inverters and thermostats. It never replaces hardware interlocks, anti-islanding protection or certified transfer switches.
- No personal data in the repository: no real entity IDs, tokens, IP addresses or coordinates. Use the `*.example.yaml` files and mock fixtures.
- Follow `docs/coding-conventions.md`: full-word names, units in names, one job per function, no device-specific logic in the engine.

## Workflow
1. Open an issue describing the change.
2. Fork, branch, and make the change with tests.
3. Run `ruff check .`, `ruff format .` `pytest` and `npm test` before pushing (see `docs/testing.md`).
4. Update `CHANGELOG.md` under `[Unreleased]`.
5. Open a pull request. The validation workflow must pass.

## Changing the minimum Home Assistant version
Change `MINIMUM_HOME_ASSISTANT_VERSION` in `const.py` and `homeassistant` in `hacs.json` together, and add a changelog entry. The validation workflow fails if they differ.

## Licence
By contributing you agree that your contribution is licensed under Apache-2.0.
