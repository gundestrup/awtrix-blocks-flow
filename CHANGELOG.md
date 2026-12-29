# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0] - 2026-12-29

### Added

- `scripts/setup.sh` builds the firmware release named in `FIRMWARE_VERSION`.
- A weekly workflow builds and tests a newer firmware release and opens a pull
  request for it.
- `scripts/smoke.py` checks `serve.py` against the running emulator.

### Changed

- The README says why Docker is needed.

### Security

- The Docker image runs as an ordinary user. Run `./scripts/setup.sh` to move to it.
- `serve.py` passes on only API and icon addresses made of URL characters.

## [0.1.0] - 2026-12-29

First numbered version.

### Added

- Block builder, text editor, icon gallery and demo data for AWTRIX NG, served
  by `serve.py`, with the emulator running in Docker.
- Tests for `serve.py` and the demo data, with coverage.
- Checks for security and code quality in CI: Semgrep, SonarCloud, Codecov,
  DeepSource and CodeFactor, with badges in the README.
- An animated tour in the README, made by `scripts/screencast.sh`.

### Changed

- The script and data fields in the editor have names that a screen reader can
  read.

### Security

- `serve.py` refuses every path with `..` in it, also percent-encoded, not only
  under the Blockly folder.
- The pattern for demo ranges such as `5..25` limits the number of digits, so a
  long input cannot stall the page.
