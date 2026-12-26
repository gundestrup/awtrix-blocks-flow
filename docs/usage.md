# Using the editor, blocks and emulator

Setup is in the [README](../README.md).

## The original web interface (port 8080)

- **Scripts** tab: edit, then Ctrl-S. The eye button shows the script on the panel.
- **Dashboard** tab: live preview of the panel.
- **Icon Editor** tab: Piskel (loads from the internet).

## Text editor (WYSIWYG)

With the emulator running, start the editor server and open http://127.0.0.1:8081/editor.html:

```bash
python3 serve.py
```

- Click on the panel and type. Choose font and colour below the panel.
- Drag text to move it, or use the arrow keys. Delete removes it.
- The script is written for you. Edit it and the panel follows.
- Only `text(x, y, "...", 0xRRGGBB)` lines on a line of their own can be moved by mouse.
- **Save script** stores it in the emulator, **Copy script** is for pasting into the clock.
- While open, the editor keeps its preview app `wysiwyg` on the emulator's panel.

### Scripts, modules and data

- The left column lists scripts and modules; **+** starts a new one.
- A module draws nothing: save it, then open a script that imports it.
- **Data** shows what the saved script keeps with `store.set()`, as JSON.
- The preview gets a copy of that data. `@config` settings use their defaults in the preview.
- Rename, delete and settings are still in the original web UI on port 8080.
- Lines such as `text(1, 6, self.label, 0xFFFFFF)` can be moved by mouse too, but not retyped.

### Icon gallery (both pages)

- **AWTRIX Hub**: browse and search freely. Adding an icon needs your Hub connection key
  (kept in the browser, sent only to awtrix.de).
- **LaMetric**: browse, search and add without a key. The icon is named by its number, e.g. `230`.
- **In the emulator**: icons already there, and a field for your own GIF, JPG or PNG.
- Hub icons are listed in the script's `# @icons` line by the editor. The blocks page does not
  write that line. LaMetric and own icons must be uploaded to the real clock by hand.

### Demo data (both pages)

- Switch on **Demo data** to give `http.get`, `mqtt.subscribe` and `sensor.*` made-up answers.
  Write `5..25` to let a number move up and down.
- Only the preview changes. Saved and copied scripts use the real sources.
- On the blocks page, "every N seconds" runs once a second while demo data is on.
- Not covered: other HTTP methods, Modbus and button presses.

## Blocks (Scratch-like)

With `serve.py` running, open http://127.0.0.1:8081/blocks.html. Drag blocks into
"draw on the panel"; the Berry script is written for you (see "Script" at the bottom).

- Groups: Start, Show, Animate, Actions, Data (fetch, MQTT, saved value, sensor, time), Logic.
- Drag text, icons, boxes, dots and circles on the panel, or use the arrow keys.
  Only blocks whose x and y are plain numbers can be moved.
- Not available as blocks: MQTT publish, shared values, Modbus, device settings, display power,
  timers, loops, regular expressions, logging, multi-colour text and TC002-only features.
  Write those in the editor.
- **+ Data on panel** makes the blocks for a web address, MQTT topic, sensor, time or saved value
  and puts the value on the panel, ready to drag. **+ Icon** opens the gallery.
- Put **fetch** inside "every … seconds". Its example address reads the emulator itself;
  replace it with your own data source before copying the script to the clock.
- A fetched or MQTT value is 0 until it arrives. MQTT needs a broker. The emulator has no sensors.
- **Save script** keeps the blocks in a comment on the last line, so **Open** brings them back.
  **Copy script** leaves it out.
- Blocks make code, not the other way round: editing the code by hand does not change the blocks,
  and saving from the blocks page again replaces the hand edits.
- Uses [Blockly](https://github.com/google/blockly) 13.5.1 (Apache-2.0), in `vendor/blockly/`.

## Display and script at the same time

`side-by-side.html` shows the live panel above the script editor. With `serve.py` running, open
http://127.0.0.1:8081/side-by-side.html. Save with Ctrl-S and watch the panel. A red `ERR:` on the panel means
the script failed; the message is shown in the editor.

## Not like the real clock

Script memory limits are not enforced as on an ESP32, and hardware features differ.
Test finished scripts on the clock.
