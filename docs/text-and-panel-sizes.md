# Text and panel sizes

Researched 2026-12-26 against awtrix-ng commit 8137cee (firmware 1.3.0).

## Text size

Fonts are fixed pixel fonts. There is no scaling: you pick a font with
`font("name")` in `draw()`. `y` in `text()` is the baseline, not the top.

Measured in the emulator on a 32x8 panel with `HELLO 123` (rows count from 0 at the top):

| Font                                  | `y` | Rows used | Height |
|---------------------------------------|-----|-----------|--------|
| `small` (default)                     | 6   | 1-5       | 5      |
| `matrix-light6`, `matrix-chunky6`     | 7   | 1-5       | 5      |
| `large`                               | 6   | 0-6       | 7      |
| `matrix-chunky8x6`, `matrix-light8x6` | 8   | 0-6       | 7      |
| `matrix-light8`, `matrix-chunky8`     | 8   | 0-6       | 7      |

The API reference lists `small`, `large`, `matrix-light6` and `matrix-chunky8x6`
for ESP32 clocks. The other names also render in the emulator, so do not rely on
them for an ESP32 clock. All fonts, including the `...x` variants, are on the TC002.

Text wider than the panel is cut off by `text()`. Use `scroll_text()` for long
lines and `text_ink_width()` to centre.

## Panel size

| Clock                  | Panel                    |
|------------------------|--------------------------|
| Ulanzi TC001 (ESP32)   | 32x8                     |
| Self-built ESP32 / S3  | 8 high, 32-128 wide      |
| Ulanzi TC002           | 52x16                    |

The emulator takes `--width` 8-128 and `--height` 8-32. It is set to 32x8 in
`start.sh`. To change it, edit that file, remove the container and start
again (scripts are kept in the data volume):

```bash
docker rm -f awtrix-emulator
```

```bash
./start.sh
```

Scripts should use `width()` and `height()` instead of fixed numbers.
