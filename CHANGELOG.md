# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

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
