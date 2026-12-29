# awtrix-blocks-flow <a href="https://gundestrup.github.io/flow/"><img align="right" src="https://gundestrup.github.io/flow/assets/badges/part-of-flow.svg?v=2" alt="Part of Flow software" height="40"></a>

[![CI](https://github.com/gundestrup/awtrix-blocks-flow/actions/workflows/ci.yml/badge.svg)](https://github.com/gundestrup/awtrix-blocks-flow/actions/workflows/ci.yml)
[![Semgrep](https://github.com/gundestrup/awtrix-blocks-flow/actions/workflows/semgrep.yml/badge.svg)](https://github.com/gundestrup/awtrix-blocks-flow/actions/workflows/semgrep.yml)
[![codecov](https://codecov.io/gh/gundestrup/awtrix-blocks-flow/branch/main/graph/badge.svg)](https://codecov.io/gh/gundestrup/awtrix-blocks-flow)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=gundestrup_awtrix-blocks-flow&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=gundestrup_awtrix-blocks-flow)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=gundestrup_awtrix-blocks-flow&metric=coverage)](https://sonarcloud.io/summary/new_code?id=gundestrup_awtrix-blocks-flow)
[![DeepSource](https://app.deepsource.com/gh/gundestrup/awtrix-blocks-flow.svg/)](https://app.deepsource.com/gh/gundestrup/awtrix-blocks-flow/)
[![CodeFactor](https://www.codefactor.io/repository/github/gundestrup/awtrix-blocks-flow/badge)](https://www.codefactor.io/repository/github/gundestrup/awtrix-blocks-flow)
[![Version 0.1.0](https://img.shields.io/badge/version-0.1.0-blue.svg)](CHANGELOG.md)
[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/license-PolyForm--Noncommercial--1.0.0-blue.svg)](LICENSE.md)

Build screens for an [AWTRIX NG](https://github.com/Blueforcer/awtrix-ng) pixel clock in the browser,
with or without the clock. Unofficial, not affiliated with AWTRIX, Ulanzi or LaMetric.

<picture>
  <source srcset="docs/assets/demo/tour.avif" type="image/avif">
  <img src="docs/assets/demo/tour.webp" alt="Building a clock screen with blocks, dragging it on the panel, adding an icon and sensor data, then typing and moving text in the editor" width="960">
</picture>

- **Blocks**: snap blocks together, Scratch style, and the Berry script is written for you
- **Editor**: click on the panel, type, drag; edit the script and see the result at once
- **Icon gallery**: search the AWTRIX Hub and LaMetric, or add your own picture
- **Demo data**: try web, MQTT and sensor data with made-up values
- **Emulator**: the clock's own software in Docker, so the picture is drawn by the real code

## Why Docker?

The pages are plain HTML and JavaScript, but they do not draw the preview themselves. They send your
script to the clock's own firmware, which runs it and sends back the pixels. That firmware is written
in C++ and cannot run in a web page as it is, so Docker builds and runs a Linux version of it on your
computer.

This way the preview is drawn by the same code as on the clock, not by a JavaScript imitation that
could drift from it. It is still not identical: memory limits and hardware features differ.

Without the emulator there is no live preview, and you cannot save scripts or add icons.

## Set up (once)

You need Docker, Git and Python 3. Tested on macOS with Apple silicon.

```bash
git clone https://github.com/Blueforcer/awtrix-ng
```

```bash
git -C awtrix-ng checkout 8137cee
```

```bash
docker build -t awtrix-linux-dev - < Dockerfile
```

```bash
docker run --rm -v "$PWD/awtrix-ng":/repo -w /repo awtrix-linux-dev bash -c "pio pkg install -e native && cmake --preset host && cmake --build --preset host --target awtrix-linux"
```

`8137cee` (firmware 1.3.0) is the version this was built and tested with.

## Start

```bash
./start.sh
```

```bash
python3 serve.py
```

| Page | Address |
|---|---|
| Blocks | http://127.0.0.1:8081/blocks.html |
| Editor | http://127.0.0.1:8081/editor.html |
| Original web interface | http://127.0.0.1:8080 |

Both servers accept connections from this computer only, and have no password.
Stop the emulator with `docker stop awtrix-emulator`. Scripts, icons and settings are kept in the
Docker volume `awtrix-emulator-data`.

## Use

1. Run `./start.sh` and `python3 serve.py`, then open the [Blocks](http://127.0.0.1:8081/blocks.html)
   or [Editor](http://127.0.0.1:8081/editor.html) page.
2. **Blocks**: drag blocks into "draw on the panel". **+ Data on panel** and **+ Icon** make the
   blocks for you. Drag things on the panel to move them.
3. **Editor**: click on the panel and type, then drag the text. Choose font and colour below the panel.
4. Switch on **Demo data** to see web, MQTT and sensor values without the real sources.
5. **Save script** keeps it in the emulator. **Copy script** is for pasting into the clock's web page.

If the page says the emulator is not running, run `./start.sh` again.

## Documentation

- [Using the editor, blocks, gallery and demo data](docs/usage.md)
- [Text and panel sizes](docs/text-and-panel-sizes.md)
- [Development: tests, checks, screencast and releases](docs/development.md)
- [Changelog](CHANGELOG.md) and [security](SECURITY.md)

## Sources and credits

| Part | Source | How it is used |
|---|---|---|
| Emulator and original web IDE | [Blueforcer/awtrix-ng](https://github.com/Blueforcer/awtrix-ng) (PolyForm Noncommercial 1.0.0) | Runs unchanged in Docker. Our editor follows its look and uses its API. |
| Script API | [Berry app reference](https://github.com/Blueforcer/awtrix-ng/blob/main/docs/examples/berry-app-system-prompt.md), from awtrix-ng | What the editor and blocks generate |
| Block editor | [google/blockly](https://github.com/google/blockly) 13.5.1 (Apache-2.0) | Copied into `web/vendor/blockly/` with its license |
| Icon editor | [piskelapp/piskel](https://github.com/piskelapp/piskel), in the [AWTRIX version](https://github.com/Blueforcer/awtrix-piskel) | Built into the original web IDE, loaded from the internet |
| Icon gallery: AWTRIX Hub | [awtrix.de/icons](https://awtrix.de/icons) | Catalogue, previews and downloads (key needed) |
| Icon gallery: LaMetric | [developer.lametric.com/icons](https://developer.lametric.com/icons) | Search, previews and downloads |
| Inspiration for browsing LaMetric icons | [3615nulsi/ha-awtrix-studio, icons.py](https://github.com/3615nulsi/ha-awtrix-studio/blob/main/custom_components/awtrix_studio/icons.py) (MIT) | Showed which LaMetric addresses to use. No code copied. |

Everything else here was written for this project. The `Dockerfile` started from the macOS example in
the awtrix-ng build guide. Icons belong to the people who made them.

## License

[PolyForm Noncommercial 1.0.0](LICENSE.md), the same license as awtrix-ng: free to use, change and
share for noncommercial purposes. Commercial use needs separate permission.

- Blockly in `web/vendor/blockly/` keeps its own license, [Apache-2.0](web/vendor/blockly/LICENSE).
- The scripts you make with this tool are yours, to use and share as you like.
