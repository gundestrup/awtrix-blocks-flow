// Demo data: lets the preview answer http.get, mqtt.subscribe and sensor.* with made-up values.
// Only the preview script is changed. The script you save or copy keeps using the real sources.
const Demo = (() => {
  const RANGE = /(-?\d{1,15}(?:\.\d{1,15})?)\.\.(-?\d{1,15}(?:\.\d{1,15})?)/;
  const STRING = `"(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*'`;
  const SENSORS = { temperature: '18..24', humidity: '40..60', pressure: '990..1025', light: '0..100', battery: '80', battery_volts: '4.1' };
  const quote = s => '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';
  const unquote = s => s.slice(1, -1).replace(/\\(.)/g, (_, c) => c === 'n' ? '\n' : c);
  let values = {}, rows = [], box, onChange = () => {};
  try { values = JSON.parse(localStorage.awtrixDemo || '{}'); } catch (e) {}

  // Which outside data does this script use?
  function sources(code) {
    const found = new Map();
    const put = (kind, key, label, sample) => found.has(kind + key) || found.set(kind + key, { id: kind + key, kind, key, label, sample });
    code = code.replace(new RegExp(`(${STRING})|#.*`, 'g'), (all, text) => text || '');
    for (const m of code.matchAll(new RegExp(`\\bhttp\\.get\\(\\s*(${STRING})?`, 'g'))) {
      const rest = code.slice(m.index + 9).split(/\bhttp\.get\(/)[0];
      const needle = rest.match(new RegExp(`["']find["']\\s*:\\s*(${STRING})`));
      const url = m[1] && !/^\s*\+/.test(code.slice(m.index + m[0].length)) ? unquote(m[1]) : '';
      put('http', url, url || 'any web address', needle ? `{${unquote(needle[1])} 5..25}` : '{"value": 5..25}');
    }
    for (const m of code.matchAll(new RegExp(`\\bmqtt\\.subscribe\\(\\s*(${STRING})?`, 'g'))) {
      const topic = m[1] ? unquote(m[1]) : '';
      put('mqtt', topic, topic || 'any topic', '5..25');
    }
    for (const m of code.matchAll(/\bsensor\.(\w+)\(/g)) if (SENSORS[m[1]]) put('sensor', m[1], m[1].replace('_', ' '), SENSORS[m[1]]);
    return [...found.values()];
  }

  const enabled = () => !!values.on;
  const valueOf = row => values[row.id] ?? row.sample;
  const store = () => { localStorage.awtrixDemo = JSON.stringify(values); onChange(); };

  // "5..25" becomes a number that moves up and down; the rest stays text.
  const wave = m => `self.wave(${m[1]}, ${m[2]}, ${/\./.test(m[1] + m[2].replace('..', '')) ? 1 : 0})`;
  function textExpression(value) {
    const parts = [];
    for (let m; (m = value.match(RANGE)); value = value.slice(m.index + m[0].length))
      parts.push(quote(value.slice(0, m.index)), `str(${wave(m)})`);
    return [...parts, quote(value)].join(' + ');
  }
  function numberExpression(value) {
    const m = value.trim().match(new RegExp('^' + RANGE.source + '$'));
    return m ? wave(m) : /^-?\d+(\.\d+)?$/.test(value.trim()) ? value.trim() : 'nil';
  }

  function apply(code) {
    const used = sources(code);
    if (!enabled() || !used.length) return code;
    const choose = (kind, name) => used.filter(r => r.kind === kind).map(r =>
      `if ${r.key ? `${name} == ${quote(r.key)}` : 'true'} return ${textExpression(valueOf(r))} end`).join(' ');
    // One line without a line break, so line numbers in error messages stay right.
    const helper = ['import math import string class ZzDemo',
      'def wave(a, b, digits) var v = a + (b - a) * (1 + math.sin(now_ms() / 2500.0)) / 2 return digits ? round(v, 1) : round(v) end',
      `def page(url) ${choose('http', 'url')} return nil end`,
      `def message(topic) ${choose('mqtt', 'topic')} return nil end`,
      'def get(url, cb, opts) var d = self.page(url) if d == nil return opts == nil ? http.get(url, cb) : http.get(url, cb, opts) end',
      'if opts != nil && opts.find("find") != nil var i = string.find(d, opts["find"]) if i < 0 d = nil else',
      'var e = i + opts.find("keep", 256) - 1 if e >= size(d) e = size(d) - 1 end d = d[i .. e] end end',
      'timer.after(25, / -> cb(d, 200)) return 1 end',
      'def subscribe(topic, cb) if self.message(topic) == nil return mqtt.subscribe(topic, cb) end timer.every(1000, / -> cb(topic, self.message(topic))) end',
      ...Object.keys(SENSORS).map(s => {
        const row = used.find(r => r.kind === 'sensor' && r.key === s);
        return `def ${s}() return ${row ? numberExpression(valueOf(row)) : 'nil'} end`;
      }), 'end var zz_demo = ZzDemo() '].join(' ');
    const swapped = code.replace(new RegExp(`${STRING}|#.*|\\bhttp(?=\\.get\\()|\\bmqtt(?=\\.subscribe\\()|\\bsensor(?=\\.)`, 'g'),
      m => ['http', 'mqtt', 'sensor'].includes(m) ? 'zz_demo' : m);
    // Header comments such as "# @config" must stay first.
    const lines = swapped.split('\n'), first = lines.findIndex(l => l.trim() && !l.trim().startsWith('#'));
    if (first >= 0) lines[first] = helper + lines[first];
    return lines.join('\n');
  }

  function draw() {
    box.querySelector('.on').checked = enabled();
    box.querySelector('.rows').replaceChildren(...rows.map(row => {
      const label = document.createElement('label'), name = document.createElement('span'), input = document.createElement('input');
      name.textContent = { http: 'Web', mqtt: 'MQTT', sensor: 'Sensor' }[row.kind] + ': ' + row.label;
      name.title = row.label;
      input.value = valueOf(row);
      input.disabled = !enabled();
      input.oninput = () => { values[row.id] = input.value; store(); };
      label.append(name, input);
      return label;
    }));
    box.querySelector('.hint').textContent = !rows.length
      ? 'This script uses no web, MQTT or sensor data yet.'
      : 'Write 5..25 to let a number move up and down. The saved script still uses the real data.';
  }

  return { apply, enabled,
    mount(element, changed) {
      box = element;
      onChange = changed;
      box.classList.add('demo');
      box.innerHTML = '<label class="switch"><input class="on" type="checkbox"> <b>Demo data</b></label> <span class="hint"></span><div class="rows"></div>';
      box.querySelector('.on').onchange = e => { values.on = e.target.checked; draw(); store(); };
      draw();
    },
    update(code) {
      const next = sources(code), same = JSON.stringify(next) === JSON.stringify(rows);
      rows = next;
      if (!same) draw();
    },
    turnOn() { if (!enabled()) { values.on = true; draw(); store(); } } };
})();

// Node (the tests) loads this file as a module; browsers skip this line.
if (typeof module !== "undefined") module.exports = Demo;
