# Development

There is nothing to build: `web/` is plain HTML, CSS and JavaScript, and `serve.py` uses only the
Python standard library.

## Tests

Needs Python 3, Node 22 or newer, and the `coverage` package:

```bash
pip install coverage
```

```bash
./scripts/coverage.sh
```

The reports are written to `coverage/`. The tests need no emulator and no Docker.

Measured: `serve.py` and `web/demo.js`. The two pages and `web/gallery.js` have no automated tests,
so try them in the browser after a change.

## Checks

On every push to `main` and every pull request:

| Check | What it does | Settings |
|---|---|---|
| `ci` | Tests, coverage, VERSION against CHANGELOG.md | [ci.yml](../.github/workflows/ci.yml) |
| Semgrep | Security scan | [semgrep.yml](../.github/workflows/semgrep.yml), [.semgrepignore](../.semgrepignore) |
| Codecov | Coverage | [codecov.yml](../codecov.yml) |
| SonarCloud | Quality and coverage | [sonar-project.properties](../sonar-project.properties) |
| DeepSource | Quality and coverage | on deepsource.com |
| CodeFactor | Quality | [.codefactor.yml](../.codefactor.yml) |
| Dependabot | Updates for GitHub Actions and the Docker base image | [dependabot.yml](../.github/dependabot.yml) |

The repository secrets are `SEMGREP_APP_TOKEN` and `SONAR_TOKEN`. Codecov and DeepSource uploads
need no secret. In SonarCloud, Automatic Analysis must be off
(Administration → Analysis Method), or the scan from CI is rejected.

## Firmware version

`FIRMWARE_VERSION` names the awtrix-ng release the emulator is built from, and
`./scripts/setup.sh` builds it.

The [firmware workflow](../.github/workflows/firmware.yml) runs every Monday. If there is a newer
release, it builds it, runs `scripts/smoke.py` against it and opens a pull request that changes
`FIRMWARE_VERSION`. If the build or the test fails, the run fails and no pull request is opened.

- It may only open pull requests when **Settings → Actions → General → Allow GitHub Actions to create
  and approve pull requests** is on.
- GitHub does not start the other checks on a pull request that a workflow opened. Close and reopen
  it to run them.
- To try the workflow without a new release, run it by hand with "Build and test even when there is
  no newer release".

The smoke test also works on your own computer, with the emulator running. It saves a script called
`smoke-test` and removes it again:

```bash
python3 scripts/smoke.py
```

The test does not open the pages in a browser, so try them after a firmware update.

## Screencast

The animation in the README is made from the real pages:

```bash
docker stop awtrix-emulator
```

```bash
./scripts/screencast.sh
```

It starts a new, empty emulator, drives the pages in headless Chrome, writes
`docs/assets/demo/tour.avif` and `tour.webp`, and removes the emulator again. Needs Chrome, `ffmpeg`
with SVT-AV1 and `img2webp` (`brew install ffmpeg webp`); set `CHROME_BIN` if Chrome is not in
`/Applications`. It takes a few minutes. The steps of the tour are at the end of
[screencast.mjs](../scripts/screencast.mjs).

## Release

1. Put the new number in `VERSION`, and in `CHANGELOG.md` a heading for it with the date:
   `## [0.2.0] - 2027-01-15`. Change the version badge in `README.md` too.
2. `./scripts/release-notes.sh` says whether `VERSION` and the changelog agree.
3. Commit, then tag `v` plus the number and push the tag. The Flow overview shows the latest
   release or tag.
