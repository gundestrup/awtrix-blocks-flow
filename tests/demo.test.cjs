// Tests for web/demo.js, which swaps real data sources for made-up ones in the preview.
const test = require('node:test');
const assert = require('node:assert/strict');

// demo.js reads its settings once, when it is loaded.
const storage = { awtrixDemo: JSON.stringify({ on: true, 'sensorhumidity': '50' }) };
Object.defineProperty(globalThis, 'localStorage', { value: storage, configurable: true });
const Demo = require('../web/demo.js');

test('a script without outside data is left alone', () => {
  const code = 'class A\n  def draw() clear() end\nend\nreturn A()\n';
  assert.equal(Demo.apply(code), code);
});

test('commented out and quoted calls do not count', () => {
  const code = '# http.get("http://a")\nvar s = "mqtt.subscribe"\n';
  assert.equal(Demo.apply(code), code);
});

test('web, MQTT and sensor calls get made-up answers', () => {
  const code = '# @name  X\n' +
    'http.get("http://a/data", def (d, s) end, {\'find\': \'"temp":\'})\n' +
    'mqtt.subscribe("home/temp", def (t, p) end)\n' +
    'var h = sensor.humidity()\n';
  const out = Demo.apply(code);
  const lines = out.split('\n');
  assert.equal(lines[0], '# @name  X', 'the header stays first');
  assert.equal(lines.length, code.split('\n').length, 'line numbers stay the same');
  assert.match(out, /zz_demo\.get\("http:\/\/a\/data"/);
  assert.match(out, /zz_demo\.subscribe\("home\/temp"/);
  assert.match(out, /zz_demo\.humidity\(\)/);
  assert.match(out, /def humidity\(\) return 50 end/);
  assert.match(out, /def temperature\(\) return nil end/);
  assert.match(out, /self\.wave\(5, 25, 0\)/);
});

test('an address built at run time matches any address', () => {
  const out = Demo.apply('http.get("http://a/" + name, cb)\n');
  assert.match(out, /def page\(url\) if true return/);
});

test('turnOn keeps the switch on', () => {
  Demo.turnOn();
  assert.equal(Demo.enabled(), true);
});
