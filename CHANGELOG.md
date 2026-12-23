# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- Repository skeleton: HACS layout, manifest, version policy, validation workflow.
- Mandated minimum Home Assistant version: 2026.12.2.
- Pure-logic tests and a test workflow (no Home Assistant needed). See `docs/testing.md`.
- Diagram card (`energy-switchboard-card`): draws segments, sources, switches and consumers with animated power flow. Plain JavaScript, no build step. Runs on demo data for now. See `docs/card.md`.
