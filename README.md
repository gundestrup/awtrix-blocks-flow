# awtrix-blocks-flow

Build screens for an [AWTRIX NG](https://github.com/Blueforcer/awtrix-ng) pixel clock in the browser,
with or without the clock. Unofficial, not affiliated with AWTRIX, Ulanzi or LaMetric.

- **Blocks**: snap blocks together, Scratch style, and the Berry script is written for you
- **Editor**: click on the panel, type, drag; edit the script and see the result at once
- **Icon gallery**: search the AWTRIX Hub and LaMetric, or add your own picture
- **Demo data**: try web, MQTT and sensor data with made-up values
- **Emulator**: the clock's own software in Docker, so the picture is drawn by the real code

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

## Documentation

- [Using the editor, blocks, gallery and demo data](docs/usage.md)
- [Text and panel sizes](docs/text-and-panel-sizes.md)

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
