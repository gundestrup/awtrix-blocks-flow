// Icon gallery shared by the editor and the blocks page.
// Gallery.open(pick) shows it and calls pick(name) once the icon is in the emulator.
const Gallery = (() => {
  const HUB = 'https://awtrix.de/icons/';
  const LAMETRIC = 'https://developer.lametric.com/';
  const PAGE = 48;
  const sizes = {};          // icon name -> [width, height]
  let catalogue = null, source = 'hub', page = 0, pick = null, asked = 0, panel = [32, 8];

  const dialog = document.createElement('dialog');
  dialog.id = 'gallery';
  dialog.innerHTML = `
    <div class="gbar">
      <div class="gtabs"><button data-source="hub">AWTRIX Hub</button><button data-source="lametric">LaMetric</button><button data-source="mine">In the emulator</button></div>
      <button class="gclose" aria-label="Close">✕</button>
    </div>
    <div class="gbar">
      <input class="gsearch" type="search" placeholder="Search icons, e.g. weather">
      <label><input class="ganim" type="checkbox"> Animated only</label>
      <a class="gsite" target="_blank" rel="noopener">Open website</a>
    </div>
    <div class="gkey gbar">
      <label>Hub key <input type="password" autocomplete="off" size="28"></label>
      <a href="https://awtrix.de/account/settings" target="_blank" rel="noopener">Create a key</a>
      <small>Needed to download from the Hub. Kept in this browser, sent only to awtrix.de.</small>
    </div>
    <div class="gfile gbar"><label>Add your own GIF, JPG or PNG <input type="file" accept=".gif,.jpg,.jpeg,.png"></label></div>
    <div class="gstatus" role="status"></div>
    <div class="ggrid"></div>
    <div class="gbar"><button class="gprev">← Previous</button><button class="gnext">Next →</button></div>`;
  document.body.append(dialog);
  const q = s => dialog.querySelector(s);
  const say = (text, bad) => { q('.gstatus').textContent = text; q('.gstatus').className = 'gstatus' + (bad ? ' bad' : ''); };

  const loadCatalogue = () => catalogue ||= fetch(HUB + 'index.json').then(r => r.json())
    .catch(e => { catalogue = null; throw e; });
  const onHub = name => loadCatalogue().then(c => c.icons.some(row => row[0] === name)).catch(() => false);

  async function files() {
    const reply = await fetch('/api/v1/files?dir=%2FICONS');
    if (!reply.ok) throw new Error('The emulator is not running.');
    return (await reply.json()).files || [];
  }
  const baseName = f => f.name.replace(/\.[^.]+$/, '');
  const url = f => '/ICONS/' + encodeURIComponent(f.name);

  // Learn the size of every stored icon, for the frames around them on the panel.
  async function refresh() {
    await Promise.all((await files()).map(f => new Promise(done => {
      const img = new Image();
      img.onload = () => { sizes[baseName(f)] = [img.naturalWidth, img.naturalHeight]; done(); };
      img.onerror = done;
      img.src = url(f);
    })));
  }

  // The clock reads GIF and JPG only, so a PNG becomes a one-picture GIF. Transparent turns black.
  async function pngToGif(blob) {
    const bitmap = await createImageBitmap(blob);
    const { width: w, height: h } = bitmap;
    if (w > panel[0] || h > panel[1]) throw new Error(`This picture is ${w}×${h}. It must fit ${panel[0]}×${panel[1]}.`);
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const ctx = canvas.getContext('2d');
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bitmap, 0, 0);
    const rgba = ctx.getImageData(0, 0, w, h).data, colours = new Map(), index = [];
    for (let i = 0; i < rgba.length; i += 4) {
      const c = rgba[i] << 16 | rgba[i + 1] << 8 | rgba[i + 2];
      if (!colours.has(c)) colours.set(c, colours.size);
      index.push(colours.get(c));
    }
    if (colours.size > 256) throw new Error('This picture has more than 256 colours.');
    const palette = new Uint8Array(768);
    [...colours.keys()].forEach((c, i) => palette.set([c >> 16, c >> 8 & 255, c & 255], i * 3));
    // Plain 9-bit codes, with a reset before the code size would grow.
    const data = [];
    let bits = 0, count = 0;
    const put = code => { bits |= code << count; count += 9; while (count >= 8) { data.push(bits & 255); bits >>= 8; count -= 8; } };
    index.forEach((v, i) => { if (i % 250 === 0) put(256); put(v); });
    put(257);
    if (count) data.push(bits & 255);
    const blocks = [];
    for (let i = 0; i < data.length; i += 255) { const part = data.slice(i, i + 255); blocks.push(part.length, ...part); }
    const word = n => [n & 255, n >> 8];
    return new Blob([new Uint8Array([71, 73, 70, 56, 57, 97, ...word(w), ...word(h), 0xF7, 0, 0, ...palette,
      0x2C, 0, 0, 0, 0, ...word(w), ...word(h), 0, 8, ...blocks, 0, 0x3B])], { type: 'image/gif' });
  }

  async function install(blob, name) {
    if (blob.type === 'image/png') blob = await pngToGif(blob);
    if (!['image/gif', 'image/jpeg'].includes(blob.type)) throw new Error('This is not a GIF, JPG or PNG picture.');
    const form = new FormData();
    form.append('file', blob, name + (blob.type === 'image/jpeg' ? '.jpg' : '.gif'));
    const reply = await fetch('/api/v1/files?dir=%2FICONS', { method: 'POST', body: form });
    if (!reply.ok) throw new Error('The emulator refused the icon (' + reply.status + ').');
    await refresh();
    return name;
  }

  async function download(icon) {
    if ((await files()).some(f => baseName(f) === icon.name)) return icon.name;
    if (source === 'lametric') {
      const reply = await fetch(LAMETRIC + 'content/apps/icon_thumbs/' + icon.name, { credentials: 'omit' });
      if (!reply.ok) throw new Error('LaMetric answered ' + reply.status + '.');
      return install(await reply.blob(), icon.name);
    }
    const key = q('.gkey input').value.trim();
    if (!key) throw new Error('Hub downloads need your key. Enter it above, or try the LaMetric tab, which needs none.');
    for (const ext of ['gif', 'jpg']) {
      const reply = await fetch(HUB + icon.name + '.' + ext,
        { headers: { Authorization: 'Bearer ' + key }, credentials: 'omit', redirect: 'error' });
      if (reply.status === 404) continue;
      if (!reply.ok) throw new Error('The Hub answered ' + reply.status + '. Check the key.');
      return install(await reply.blob(), icon.name);
    }
    throw new Error('The Hub has no file for this icon.');
  }

  async function find(text, animated) {
    if (source === 'mine') {
      const all = (await files()).filter(f => f.name.toLowerCase().includes(text));
      return { icons: all.map(f => ({ name: baseName(f), title: baseName(f), image: url(f) })), more: false };
    }
    if (source === 'lametric') {
      const params = new URLSearchParams({ page, category: text ? '' : 'Popular', search: text, count: PAGE });
      const reply = await fetch(LAMETRIC + 'api/v1/dev/preloadicons?' + params, { credentials: 'omit' });
      if (!reply.ok) throw new Error('LaMetric answered ' + reply.status + '.');
      const rows = (await reply.json()).icons || [];
      return { more: rows.length >= PAGE, icons: rows.filter(i => Number.isInteger(i.id) && (!animated || i.type === 1))
        .map(i => ({ name: String(i.id), title: String(i.name || i.id), moving: i.type === 1,
          image: LAMETRIC + 'content/apps/icon_thumbs/' + i.id })) };
    }
    const rows = (await loadCatalogue()).icons.filter(([slug, name, w, h, frames]) =>
      /^[-a-z0-9_]{1,32}$/.test(slug) && w <= panel[0] && h <= panel[1] && (!animated || frames > 1) &&
      (slug + ' ' + name).toLowerCase().includes(text));
    return { more: rows.length > (page + 1) * PAGE, icons: rows.slice(page * PAGE, (page + 1) * PAGE)
      .map(([slug, name, w, h, frames]) => ({ name: slug, title: `${name || slug}${w === 8 && h === 8 ? '' : ` ${w}×${h}`}`,
        moving: frames > 1, image: HUB + slug + '/preview.webp' })) };
  }

  async function show() {
    const ticket = ++asked;
    dialog.querySelectorAll('[data-source]').forEach(b => b.classList.toggle('on', b.dataset.source === source));
    q('.gkey').hidden = source !== 'hub';
    q('.gfile').hidden = source !== 'mine';
    q('.ganim').parentElement.hidden = source === 'mine';
    q('.gsite').hidden = source === 'mine';
    q('.gsite').href = source === 'hub' ? 'https://awtrix.de/icons?device=esp32&panel=32x8&caps=audio.rtttl,sensors.light' : LAMETRIC + 'icons';
    say('Loading…');
    try {
      const { icons, more } = await find(q('.gsearch').value.trim().toLowerCase(), q('.ganim').checked);
      if (ticket !== asked) return;   // a newer search is on its way
      q('.ggrid').replaceChildren(...icons.map(icon => {
        const card = document.createElement('button'), img = new Image(), name = document.createElement('span');
        img.loading = 'lazy';
        img.alt = '';
        img.referrerPolicy = 'no-referrer';
        img.src = icon.image;
        name.textContent = (icon.moving ? '▶ ' : '') + icon.title;
        card.title = icon.title + (icon.title === icon.name ? '' : ` (${icon.name})`);
        card.append(img, name);
        card.onclick = async () => {
          say('Adding ' + icon.title + '…');
          try {
            const added = source === 'mine' ? icon.name : await download(icon);
            dialog.close();
            pick(added);
          } catch (e) { say(e.message, true); }
        };
        return card;
      }));
      q('.gprev').disabled = page === 0;
      q('.gnext').disabled = !more;
      say(icons.length ? 'Click an icon to put it on the panel. ▶ means animated.' : more ? 'Nothing animated on this page. Try Next.' : 'No icons found.');
    } catch (e) { if (ticket === asked) say(e.message, true); }
  }

  const restart = () => { page = 0; void show(); };
  let typing;
  q('.gsearch').addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(restart, 300); });
  q('.ganim').addEventListener('change', restart);
  dialog.querySelectorAll('[data-source]').forEach(b => b.onclick = () => { source = b.dataset.source; restart(); });
  q('.gprev').onclick = () => { page--; void show(); };
  q('.gnext').onclick = () => { page++; void show(); };
  q('.gclose').onclick = () => dialog.close();
  q('.gkey input').value = localStorage.awtrixHubKey || '';
  q('.gkey input').addEventListener('change', e => localStorage.awtrixHubKey = e.target.value.trim());
  q('.gfile input').addEventListener('change', async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const stem = file.name.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9_-]/g, '-').slice(0, 28) || 'icon';
      const taken = new Set((await files()).map(baseName));
      let name = stem;
      for (let i = 2; taken.has(name); i++) name = stem + '-' + i;
      await install(file, name);
      dialog.close();
      pick(name);
    } catch (err) { say(err.message, true); }
  });

  return { sizes, onHub, refresh, install,
    open(callback, width, height) { pick = callback; panel = [width, height]; dialog.showModal(); restart(); } };
})();
