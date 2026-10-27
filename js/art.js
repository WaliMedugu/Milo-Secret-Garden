/* Milo's Secret Garden: all of the garden's art, drawn in code.
 *
 * The four mascots are stand-ins until Milo draws the real ones. Each lives
 * in a 200×220 box, so her drawings can take the same slot later: return an
 * <img> from ART.mascot instead of the SVG string.
 */
(function () {
  'use strict';

  const INK = '#3b2430';

  // Seeded random numbers, so the procedural garden grows the same way on every visit.
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  let uidCount = 0;
  const uid = (prefix) => prefix + ++uidCount;
  const f = (n) => Math.round(n * 10) / 10;
  const pick = (r, list) => list[Math.floor(r() * list.length)];
  const clamp01 = (n) => Math.max(0, Math.min(1, n));

  function starPath(cx, cy, r, inner = 0.46, points = 5) {
    let d = '';
    for (let i = 0; i < points * 2; i++) {
      const a = (Math.PI / points) * i - Math.PI / 2;
      const rr = i % 2 ? r * inner : r;
      d += (i ? 'L' : 'M') + f(cx + Math.cos(a) * rr) + ' ' + f(cy + Math.sin(a) * rr);
    }
    return d + 'Z';
  }

  const daisyPetals = (count, ry, rx, fill, stroke) => Array.from({ length: count }, (_, i) =>
    `<ellipse cy="${-ry}" rx="${rx}" ry="${ry}" transform="rotate(${f((360 / count) * i)})" fill="${fill}" stroke="${stroke}" stroke-width=".7"/>`).join('');

  /* ---------- shared defs: patterns, gradients, reusable shapes ---------- */

  const DEFS = `
    <pattern id="pat-bricks" width="120" height="56" patternUnits="userSpaceOnUse">
      <rect width="120" height="56" fill="#e2cbb5"/>
      <rect x="2" y="2" width="56" height="24" rx="5" fill="#c98067"/>
      <rect x="62" y="2" width="56" height="24" rx="5" fill="#d4937a"/>
      <rect x="-28" y="30" width="56" height="24" rx="5" fill="#cf8a70"/>
      <rect x="32" y="30" width="56" height="24" rx="5" fill="#c2765c"/>
      <rect x="92" y="30" width="56" height="24" rx="5" fill="#cf8a70"/>
      <path d="M7 5.5H53M67 5.5H113M-23 33.5H23M37 33.5H83M97 33.5H143" stroke="#fff" stroke-opacity=".22" stroke-width="2" stroke-linecap="round"/>
    </pattern>
    <pattern id="pat-gingham-red" width="8" height="8" patternUnits="userSpaceOnUse">
      <rect width="8" height="8" fill="#fff6f4"/>
      <rect width="4" height="8" fill="#e0445e" opacity=".55"/>
      <rect width="8" height="4" fill="#e0445e" opacity=".55"/>
    </pattern>
    <radialGradient id="g-pearl" cx=".36" cy=".32" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#f5eefb"/><stop offset="1" stop-color="#d3c7e5"/></radialGradient>
    <linearGradient id="g-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffeaa8"/><stop offset=".5" stop-color="#f2c14e"/><stop offset="1" stop-color="#c88d1d"/></linearGradient>
    <radialGradient id="g-cherry" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#ff8f9a"/><stop offset=".5" stop-color="#e52e48"/><stop offset="1" stop-color="#a3122a"/></radialGradient>
    <linearGradient id="g-gem" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd6e6"/><stop offset=".5" stop-color="#f472a8"/><stop offset="1" stop-color="#c23a72"/></linearGradient>
    <linearGradient id="g-spill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff4c8" stop-opacity=".95"/><stop offset="1" stop-color="#fff4c8" stop-opacity="0"/></linearGradient>
    <g id="ivy-leaf">
      <path d="M0 0C-4-3-11-4-11-10C-11-14-7-14-6-12C-7-17-3-21 0-21C3-21 7-17 6-12C7-14 11-14 11-10C11-4 4-3 0 0Z" stroke="#24452a" stroke-opacity=".45" stroke-width="1"/>
      <path d="M0 0V-16M0-8L-6-11M0-8L6-11" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1"/>
    </g>
    <g id="fl-daisy">${daisyPetals(10, 6.4, 2.7, '#fff', '#d9cbbf')}<circle r="4.2" fill="#f6c445" stroke="#c98f1e" stroke-width=".8"/></g>
    <g id="fl-tulip">
      <path d="M0 2V15" stroke="#4f8a46" stroke-width="2" fill="none"/>
      <path d="M-6-9C-7-2-4 2 0 2C4 2 7-2 6-9L3-5.5L0-10L-3-5.5Z" stroke="${INK}" stroke-opacity=".35" stroke-width=".9"/>
    </g>
    <g id="fl-bloom">
      ${[0, 72, 144, 216, 288].map((a) => `<circle cx="${f(Math.cos((a - 90) * Math.PI / 180) * 3.9)}" cy="${f(Math.sin((a - 90) * Math.PI / 180) * 3.9)}" r="3.7" stroke="${INK}" stroke-opacity=".25" stroke-width=".7"/>`).join('')}
      <circle r="2.4" fill="#fff3b0"/>
    </g>
    <g id="fl-bud"><circle r="2.7" stroke="${INK}" stroke-opacity=".3" stroke-width=".7"/></g>
    <path id="sparkle" d="M0-10C1-3 3-1 10 0C3 1 1 3 0 10C-1 3-3 1-10 0C-3-1-1-3 0-10Z"/>
  `;

  /* ---------- little stickers that live on the critters ---------- */

  function sticker(kind, cx, cy, r, rot = 0) {
    let shape;
    if (kind === 'star') {
      shape = `<path d="${starPath(0, 0, r, 0.5)}" fill="#f6d26a"/>`;
    } else if (kind === 'heart') {
      shape = `<path d="M0 ${f(r * 0.9)}C${f(-r * 1.6)} ${f(-r * 0.1)} ${f(-r * 0.7)} ${f(-r * 1.3)} 0 ${f(-r * 0.45)}C${f(r * 0.7)} ${f(-r * 1.3)} ${f(r * 1.6)} ${f(-r * 0.1)} 0 ${f(r * 0.9)}Z" fill="#f47aa8"/>`;
    } else if (kind === 'flower') {
      shape = [0, 72, 144, 216, 288].map((a) => `<circle cx="${f(Math.cos(a * Math.PI / 180) * r * 0.62)}" cy="${f(Math.sin(a * Math.PI / 180) * r * 0.62)}" r="${f(r * 0.52)}" fill="#c3a8f5"/>`).join('') +
        `<circle r="${f(r * 0.38)}" fill="#f6d26a" stroke="none"/>`;
    } else {
      shape = `<circle r="${r}" fill="#ffe27a"/>` +
        `<circle cx="${f(-r * 0.35)}" cy="${f(-r * 0.15)}" r="${f(r * 0.14)}" fill="${INK}" stroke="none"/>` +
        `<circle cx="${f(r * 0.35)}" cy="${f(-r * 0.15)}" r="${f(r * 0.14)}" fill="${INK}" stroke="none"/>` +
        `<path d="M${f(-r * 0.42)} ${f(r * 0.18)}Q0 ${f(r * 0.62)} ${f(r * 0.42)} ${f(r * 0.18)}" fill="none" stroke="${INK}" stroke-width="1.4" paint-order="normal"/>`;
    }
    return `<g transform="translate(${cx} ${cy}) rotate(${rot})" stroke="#fff" stroke-width="2.6" paint-order="stroke">${shape}</g>`;
  }

  /* ---------- the garden folk ---------- */

  function eyes(list, { rx = 7.5, ry = 9, sclera = false } = {}) {
    return `<g class="critter__eyes">${list.map(([cx, cy]) =>
      (sclera ? `<ellipse cx="${cx}" cy="${cy - 1}" rx="${f(rx + 3.4)}" ry="${f(ry + 3.2)}" fill="#fffaf5"/>` : '') +
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#24161d" stroke="none"/>` +
      `<circle cx="${f(cx + rx * 0.32)}" cy="${f(cy - ry * 0.36)}" r="${f(rx * 0.42)}" fill="#fff" stroke="none"/>` +
      `<circle cx="${f(cx - rx * 0.36)}" cy="${f(cy + ry * 0.38)}" r="${f(rx * 0.2)}" fill="#fff" stroke="none" opacity=".85"/>`
    ).join('')}</g>`;
  }

  const cheeks = (a, b, y, rx = 8.5, ry = 5, fill = '#f37aa0') =>
    `<ellipse cx="${a}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" opacity=".55" stroke="none"/><ellipse cx="${b}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" opacity=".55" stroke="none"/>`;

  function critter(name, body, viewBox = '0 0 200 220') {
    return `<svg class="critter critter--${name}" viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">` +
      `<ellipse class="critter__shadow" cx="100" cy="211" rx="50" ry="6.5" fill="rgba(59,36,48,.16)"/>` +
      `<g class="critter__body" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
  }

  function heldGem(cx, cy) {
    return `<g class="critter__held">
      <path d="M${cx - 12} ${cy - 4}L${cx - 6} ${cy - 12}H${cx + 6}L${cx + 12} ${cy - 4}L${cx} ${cy + 11}Z" fill="url(#g-gem)"/>
      <path d="M${cx - 12} ${cy - 4}H${cx + 12}M${cx - 6} ${cy - 12}L${cx - 3} ${cy - 4}L${cx} ${cy + 11}M${cx + 6} ${cy - 12}L${cx + 3} ${cy - 4}" fill="none" stroke-width="1.6"/>
      <use href="#sparkle" transform="translate(${cx + 14} ${cy - 14}) scale(.55)" fill="#fff" stroke="none" class="critter__twinkle"/>
    </g>`;
  }

  // Bunnie: the main mascot and keeper of the accessories. Black, with vitiligo,
  // loves collecting shiny things and crafting.
  function bunnie(hold) {
    const FUR = '#4b3536', PATCH = '#f5e1d0', EAR = '#f4a6bb';
    return critter('bunnie', `
      <circle cx="141" cy="182" r="11" fill="${PATCH}"/>
      <ellipse cx="100" cy="174" rx="41" ry="35" fill="${FUR}"/>
      <path d="M69 178C71 166 82 162 88 170C93 178 87 189 78 190C71 190 67 185 69 178Z" fill="${PATCH}" stroke="none"/>
      <ellipse cx="80" cy="205" rx="17" ry="8.5" fill="${FUR}"/>
      <ellipse cx="120" cy="205" rx="17" ry="8.5" fill="${FUR}"/>
      <path d="M114 201C118 198 127 199 131 203C132 207 126 210 119 209C115 208 112 205 114 201Z" fill="${PATCH}" stroke="none"/>
      <path d="M129 140C120 160 102 178 84 188" fill="none" stroke-width="7.4"/>
      <path d="M129 140C120 160 102 178 84 188" fill="none" stroke="#f2c14e" stroke-width="3.4"/>
      <rect x="62" y="179" width="30" height="22" rx="7" fill="#f6d26a"/>
      <path d="M62 188Q77 196 92 188" fill="none" stroke-width="2.4"/>
      <path d="${starPath(77, 195.5, 4.4)}" fill="#e8558e" stroke-width="1.5"/>
      <path d="M70 140Q100 154 130 140L105 166Q100 171 95 166Z" fill="#e8558e"/>
      <g fill="#fff" stroke="none"><circle cx="88" cy="148" r="2.2"/><circle cx="102" cy="154" r="2.2"/><circle cx="114" cy="147" r="2.2"/><circle cx="100" cy="162" r="1.8"/></g>
      <g class="critter__arm critter__arm--l"><ellipse cx="80" cy="166" rx="9.5" ry="12" fill="${FUR}" transform="rotate(24 80 166)"/></g>
      <g class="critter__arm critter__arm--r"><ellipse cx="120" cy="166" rx="9.5" ry="12" fill="${FUR}" transform="rotate(-24 120 166)"/></g>
      ${hold === 'gem' ? heldGem(100, 170) : ''}
      <g class="critter__head">
        <g class="critter__ear critter__ear--l">
          <path d="M77 84C63 48 65 10 81 8C97 6 99 46 95 82Z" fill="${FUR}"/>
          <path d="M81 76C73 50 75 22 82 20C89 20 90 48 89 74Z" fill="${EAR}" stroke="none"/>
        </g>
        <g class="critter__ear critter__ear--r">
          <path d="M112 82C114 52 124 24 144 19C163 15 173 29 163 41C155 51 137 57 129 84Z" fill="${FUR}"/>
          <path d="M119 76C123 54 131 33 146 29C156 27 160 34 153 40C144 46 133 55 127 76Z" fill="${EAR}" stroke="none"/>
          <path d="M151 22C160 20 169 27 163 37C160 41 155 40 153 35C151 31 147 27 151 22Z" fill="${PATCH}" stroke="none"/>
        </g>
        <ellipse cx="100" cy="106" rx="54" ry="47" fill="${FUR}"/>
        <ellipse cx="86" cy="76" rx="20" ry="7" fill="#fff" opacity=".08" stroke="none"/>
        <path d="M58 99C60 83 77 77 89 85C98 91 97 105 91 113C83 122 66 121 60 111C58 107 57 103 58 99Z" fill="${PATCH}" stroke="none"/>
        <path d="M129 124C134 118 145 119 147 127C147 134 140 137 134 135C129 133 127 128 129 124Z" fill="${PATCH}" stroke="none"/>
        ${eyes([[80, 105], [120, 105]], { rx: 7.2, ry: 9, sclera: true })}
        <path d="M95 118Q100 114 105 118Q103 123 100 124Q97 123 95 118Z" fill="#f08aa6" stroke-width="2.2"/>
        <path d="M92 127Q96 132 100 127Q104 132 108 127" fill="none" stroke="${PATCH}" stroke-width="2.4"/>
        <rect x="97.2" y="128.5" width="5.6" height="5" rx="1.4" fill="#fff" stroke-width="1.6"/>
        ${cheeks(66, 134, 125)}
      </g>`);
  }

  // Piggie: keeper of the clothes. Chubby, loves dressing up, baking and sewing.
  function piggie() {
    const SKIN = '#f7b6c4', DEEP = '#ec8fa8';
    const tape = (d) => `<path d="${d}" fill="none" stroke-width="8"/><path d="${d}" fill="none" stroke="#f6d26a" stroke-width="4.6"/><path d="${d}" fill="none" stroke="#b8902e" stroke-width="4.6" stroke-dasharray="1 5" stroke-linecap="butt"/>`;
    return critter('piggie', `
      <path d="M144 178C158 172 162 186 153 189C146 191 145 182 151 180" fill="none" stroke-width="3"/>
      <ellipse cx="100" cy="171" rx="47" ry="39" fill="${SKIN}"/>
      <path d="M71 153Q100 145 129 153L133 193Q100 203 67 193Z" fill="#fffaf2"/>
      <path d="M72 187Q100 196 128 187" fill="none" stroke="#e8558e" stroke-width="2" stroke-dasharray="4 4"/>
      <path d="M100 179C93 172 85 178 91 185L100 192L109 185C115 178 107 172 100 179Z" fill="#f49ac1" stroke-width="2.4"/>
      ${tape('M77 140C81 156 78 172 82 186')}
      ${tape('M123 140C119 158 123 170 119 182')}
      <ellipse cx="82" cy="207" rx="14" ry="7.5" fill="${DEEP}"/>
      <ellipse cx="118" cy="207" rx="14" ry="7.5" fill="${DEEP}"/>
      <g class="critter__arm critter__arm--l"><ellipse cx="60" cy="167" rx="11" ry="14" fill="${SKIN}" transform="rotate(28 60 167)"/></g>
      <g class="critter__arm critter__arm--r">
        <path d="M146 160L162 124" fill="none" stroke-width="4.5"/>
        <path d="M162 124C150 108 158 92 165 99C172 106 170 118 162 124Z" fill="none" stroke="#9aa3b8" stroke-width="2.6"/>
        <path d="M162 124C158 106 166 94 171 101C175 109 170 119 162 124Z" fill="none" stroke="#9aa3b8" stroke-width="2.6"/>
        <ellipse cx="140" cy="164" rx="11" ry="14" fill="${SKIN}" transform="rotate(-38 140 164)"/>
      </g>
      <g class="critter__head">
        <path d="M60 78C52 50 62 36 78 48C86 54 88 66 84 76Z" fill="${SKIN}"/>
        <path d="M64 72C60 54 66 46 76 54C80 58 80 66 78 72Z" fill="${DEEP}" stroke="none"/>
        <path d="M140 78C148 50 138 36 122 48C114 54 112 66 116 76Z" fill="${SKIN}"/>
        <path d="M136 72C140 54 134 46 124 54C120 58 120 66 122 72Z" fill="${DEEP}" stroke="none"/>
        <ellipse cx="100" cy="105" rx="52" ry="45" fill="${SKIN}"/>
        <ellipse cx="84" cy="79" rx="18" ry="6" fill="#fff" opacity=".28" stroke="none"/>
        ${eyes([[78, 99], [122, 99]], { rx: 7.4, ry: 9 })}
        <path d="M68 92L62 88M68.5 97L62 96M132 92L138 88M131.5 97L138 96" fill="none" stroke-width="2.4"/>
        <ellipse cx="100" cy="117" rx="18" ry="12.5" fill="#f193ae"/>
        <ellipse cx="94" cy="117" rx="3" ry="4.4" fill="#b4566f" stroke="none"/>
        <ellipse cx="106" cy="117" rx="3" ry="4.4" fill="#b4566f" stroke="none"/>
        <path d="M93 134Q100 140 107 134" fill="none" stroke-width="2.6"/>
        ${cheeks(65, 135, 119, 9, 5.5, '#ee6f93')}
        <g class="critter__bow">
          <path d="M128 64C110 46 100 56 104 68C108 78 122 72 128 66Z" fill="url(#pat-gingham-red)"/>
          <path d="M128 64C146 46 156 56 152 68C148 78 134 72 128 66Z" fill="url(#pat-gingham-red)"/>
          <circle cx="128" cy="65" r="6.5" fill="#d7263d"/>
        </g>
      </g>`);
  }

  // Pangie: keeper of the digital goodies. Loves colouring, stickers and collages,
  // so his scales are covered in stickers.
  function pangie() {
    const SCALE = '#cf9259', SCALE_D = '#9c6436', FACE = '#f2d4b0', clip = uid('pangie-body');
    const BODY = 'M64 136C58 172 68 206 100 208C132 206 142 172 136 136C128 120 72 120 64 136Z';
    let scales = '';
    for (let row = 6; row >= 0; row--) {
      const y = 124 + row * 12.5;
      for (let x = 52 + (row % 2 ? 8 : 0); x <= 148; x += 16) {
        scales += `<path d="M${x - 9} ${y}Q${x - 9} ${y + 12} ${x} ${y + 13.5}Q${x + 9} ${y + 12} ${x + 9} ${y}" fill="${row % 2 ? '#d89d63' : SCALE}" stroke="${SCALE_D}" stroke-width="2"/>`;
      }
    }
    return critter('pangie', `
      <defs><clipPath id="${clip}"><path d="${BODY}"/></clipPath></defs>
      <path d="M126 186C160 194 184 170 178 140C174 122 160 116 151 124C163 133 165 152 151 165C143 172 134 172 125 169Z" fill="${SCALE}"/>
      <path d="M155 126Q166 133 163 146M165 147Q171 158 160 168M150 168Q143 178 131 176" fill="none" stroke="${SCALE_D}" stroke-width="2.2"/>
      ${sticker('flower', 168, 150, 7, -10)}
      <path d="${BODY}" fill="${SCALE}"/>
      <g clip-path="url(#${clip})" stroke="none">${scales}</g>
      <path d="${BODY}" fill="none"/>
      <ellipse cx="100" cy="176" rx="21" ry="26" fill="#f3d9b8"/>
      <path d="M92 166q4 3 8 0q4 3 8 0M90 178q5 3 10 0q5 3 10 0M92 190q4 3 8 0q4 3 8 0" fill="none" stroke="#d9b48c" stroke-width="1.6"/>
      ${sticker('star', 74, 152, 7.5, -14)}
      ${sticker('heart', 127, 147, 6.5, 12)}
      ${sticker('smile', 77, 186, 6.5, 8)}
      <ellipse cx="83" cy="207" rx="13" ry="7" fill="#e5bf98"/>
      <ellipse cx="117" cy="207" rx="13" ry="7" fill="#e5bf98"/>
      <path d="M77 211v-4M83 212v-5M89 211v-4M111 211v-4M117 212v-5M123 211v-4" fill="none" stroke-width="1.8"/>
      <g class="critter__arm critter__arm--l"><path d="M67 148C54 158 55 175 66 178C72 170 75 160 73 150Z" fill="${SCALE}"/></g>
      <g class="critter__arm critter__arm--r">
        <g transform="rotate(-32 152 118)">
          <rect x="147" y="96" width="10" height="28" rx="2.4" fill="#b99cf2"/>
          <path d="M147 96L152 85L157 96Z" fill="#8a68e0"/>
          <rect x="147" y="105" width="10" height="5" fill="#fff" opacity=".55" stroke="none"/>
        </g>
        <path d="M133 150C147 146 157 133 151 126C143 130 137 139 130 145Z" fill="${SCALE}"/>
      </g>
      <g class="critter__head">
        <circle cx="64" cy="86" r="8" fill="#e5bf98"/>
        <circle cx="136" cy="86" r="8" fill="#e5bf98"/>
        <ellipse cx="100" cy="97" rx="42" ry="37" fill="${FACE}"/>
        <path d="M60 92C60 66 80 58 100 58C120 58 140 66 140 92C130 84 118 80 100 80C82 80 70 84 60 92Z" fill="${SCALE}"/>
        <path d="M78 66q7 8 1 16M100 61q7 9 0 18M122 66q-7 8-1 16" fill="none" stroke="${SCALE_D}" stroke-width="2"/>
        ${sticker('heart', 113, 69, 5, 18)}
        ${eyes([[84, 99], [116, 99]], { rx: 7, ry: 8.6 })}
        <path d="M88 109Q100 105 112 109Q112 121 100 125Q88 121 88 109Z" fill="#ebbd95"/>
        <ellipse cx="100" cy="110" rx="5" ry="3.6" fill="#7a4a3a" stroke="none"/>
        <path d="M96 118Q100 121 104 118" fill="none" stroke-width="2.2"/>
        ${cheeks(72, 128, 111, 7.5, 4.6, '#ef7f9c')}
      </g>`);
  }

  // Pidgie: keeper of the blog. A hijabi who loves reading, writing and fashion.
  function pidgie() {
    const BODY = '#aab3c9', WING = '#8e98b3', BELLY = '#d0d6e4', HIJAB = '#e9a3b3', HIJAB_D = '#c97b8f';
    const pigeonEye = (cx) => `<circle cx="${cx}" cy="88" r="7.6" fill="#f39c4a"/><circle cx="${cx}" cy="88.6" r="4.4" fill="#24161d" stroke="none"/><circle cx="${cx + 1.8}" cy="86.4" r="1.8" fill="#fff" stroke="none"/>`;
    return critter('pidgie', `
      <path d="M80 196L100 215L120 196Z" fill="#7c859e"/>
      <ellipse cx="100" cy="152" rx="52" ry="54" fill="${BODY}"/>
      <ellipse cx="100" cy="168" rx="34" ry="36" fill="${BELLY}" stroke="none"/>
      <g class="critter__arm critter__arm--l">
        <path d="M53 132C38 160 48 196 79 200C70 180 66 156 69 134Z" fill="${WING}"/>
        <path d="M50 160Q58 165 66 162M52 173Q60 178 68 175" fill="none" stroke="#4f566b" stroke-width="3.2"/>
      </g>
      <g class="critter__arm critter__arm--r">
        <path d="M147 132C162 160 152 196 121 200C130 180 134 156 131 134Z" fill="${WING}"/>
        <path d="M150 160Q142 165 134 162M148 173Q140 178 132 175" fill="none" stroke="#4f566b" stroke-width="3.2"/>
      </g>
      <g transform="rotate(-6 100 172)">
        <rect x="76" y="156" width="48" height="34" rx="4" fill="#f49ac1"/>
        <path d="M81 156V190" fill="none" stroke-width="2.4"/>
        <path d="M107 168C103 164 98 167 101 171L107 176L113 171C116 167 111 164 107 168Z" fill="#fff" stroke-width="1.8"/>
        <path d="M89 183H119" fill="none" stroke="#fff" stroke-width="2"/>
      </g>
      <path d="M71 166C66 176 70 186 80 186C80 178 78 172 76 166Z" fill="${WING}"/>
      <path d="M129 166C134 176 130 186 120 186C120 178 122 172 124 166Z" fill="${WING}"/>
      <path d="M88 205l-7 8M88 205v9M88 205l7 8M112 205l-7 8M112 205v9M112 205l7 8" fill="none" stroke="#f08a9b" stroke-width="3.4"/>
      <g class="critter__head">
        <path d="M58 96C54 56 78 34 100 34C122 34 146 56 142 96C144 118 138 136 124 144C110 150 90 150 76 144C62 136 56 118 58 96Z" fill="${HIJAB}"/>
        <path d="M66 112C70 128 80 138 92 142M134 112C130 128 120 138 108 142" fill="none" stroke="${HIJAB_D}" stroke-width="2.4"/>
        <ellipse cx="100" cy="92" rx="25" ry="28" fill="#b8c0d3"/>
        <circle cx="127" cy="113" r="4.6" fill="#fffaf5" stroke-width="2"/>
        <circle cx="128.4" cy="111.6" r="1.4" fill="#fff" stroke="none"/>
        <g class="critter__eyes">${pigeonEye(90)}${pigeonEye(110)}</g>
        <path d="M94.5 101Q100 98 105.5 101L100 111Q97 106 94.5 101Z" fill="#5a6072" stroke-width="2"/>
        <ellipse cx="100" cy="99.5" rx="4.6" ry="2.6" fill="#eef0f6" stroke-width="1.6"/>
        ${cheeks(80, 120, 103, 6, 3.8, '#ef7f9c')}
      </g>`);
  }

  const MASCOTS = { bunnie, piggie, pangie, pidgie };

  /* ---------- treasures ---------- */

  const TRINKETS = {
    pearl: `<circle cx="24" cy="25" r="13" fill="url(#g-pearl)"/><ellipse cx="19.5" cy="20" rx="4" ry="2.6" fill="#fff" stroke="none" transform="rotate(-30 19.5 20)"/>`,
    cherry: `<path d="M15 31C17 20 22 12 30 8M31 30C30 21 29 14 30 8" fill="none" stroke="#5a7a3a" stroke-width="2.4"/>
      <path d="M30 8C36 4 42 6 43 10C38 13 33 12 30 8Z" fill="#7bbf5e"/>
      <circle cx="15" cy="33" r="8.5" fill="url(#g-cherry)"/><circle cx="31" cy="32" r="8.5" fill="url(#g-cherry)"/>
      <circle cx="12" cy="30" r="2" fill="#fff" stroke="none"/><circle cx="28" cy="29" r="2" fill="#fff" stroke="none"/>`,
    ring: `<ellipse cx="24" cy="31" rx="13" ry="11" fill="none" stroke-width="8.6"/><ellipse cx="24" cy="31" rx="13" ry="11" fill="none" stroke="url(#g-gold)" stroke-width="4.6"/>
      <path d="M15 17L19 10H29L33 17L24 27Z" fill="url(#g-gem)"/><path d="M15 17H33M19 10L21.5 17L24 27M29 10L26.5 17" fill="none" stroke-width="1.4"/>`,
    bell: `<path d="M17 11Q24 2 31 11" fill="none" stroke="#d7263d" stroke-width="3.2"/>
      <circle cx="24" cy="27" r="14" fill="url(#g-gold)"/><path d="M10.5 23.5H37.5M11 27.5H37" fill="none" stroke-width="1.8"/>
      <circle cx="24" cy="33" r="2.8" fill="${INK}" stroke="none"/><path d="M24 35V40.5" stroke-width="2.4"/>
      <ellipse cx="18" cy="19" rx="3.4" ry="2" fill="#fff" stroke="none" opacity=".8" transform="rotate(-30 18 19)"/>`,
    daisy: `<g transform="translate(24 24)">${daisyPetals(11, 8.4, 3.6, '#fff', INK)}<circle r="6" fill="#f6c445"/></g>`,
    star: `<path d="${starPath(24, 25.5, 17, 0.52)}" fill="#ffd95e"/><circle cx="19.5" cy="25" r="1.8" fill="${INK}" stroke="none"/><circle cx="28.5" cy="25" r="1.8" fill="${INK}" stroke="none"/>
      <path d="M21 29.5Q24 32 27 29.5" fill="none" stroke-width="1.8"/><ellipse cx="17" cy="29" rx="2.2" ry="1.3" fill="#f49ac1" stroke="none"/><ellipse cx="31" cy="29" rx="2.2" ry="1.3" fill="#f49ac1" stroke="none"/>`,
    locket: `<path d="M24 41C9 31 5 22 9 15C13 9 21 10 24 16C27 10 35 9 39 15C43 22 39 31 24 41Z" fill="url(#g-gold)"/>
      <path d="M24 36C13 29 10 23 13 18C16 14 21 15 24 20C27 15 32 14 35 18C38 23 35 29 24 36Z" fill="url(#g-gem)" stroke-width="1.6"/>
      <ellipse cx="18" cy="21" rx="2.6" ry="1.6" fill="#fff" stroke="none" opacity=".85" transform="rotate(-35 18 21)"/>`,
  };

  const trinket = (id) => `<svg class="trinket" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${TRINKETS[id]}</g></svg>`;

  /* ---------- the gate: brick wall, ivy, hollyhocks ---------- */

  // The wall and the door hole share these numbers with the CSS (.doorway).
  const WALL_TOP = 380, GROUND = 905;
  const WALL = `M0 ${WALL_TOP}H1600V${GROUND}H0ZM700 ${GROUND}V660A100 100 0 0 1 900 660V${GROUND}Z`;

  function gateWall() {
    const r = rng(1911); // the year The Secret Garden was published
    let tints = '';
    for (let k = 14; k <= 31; k++) {
      const y = 28 * k + 2;
      for (let x = k % 2 ? -28 : 2; x < 1600; x += 60) {
        if (x + 56 > 676 && x < 924 && y + 24 > 530) continue; // keep the arch clear
        if (r() < 0.24) {
          const light = r() < 0.55;
          const tint = light ? pick(r, ['#fff3e6', '#ffd0bd']) : pick(r, ['#7a3324', '#5a2a20']);
          tints += `<rect x="${x}" y="${y}" width="56" height="24" rx="5" fill="${tint}" opacity="${f(light ? 0.16 + r() * 0.14 : 0.08 + r() * 0.1)}"/>`;
        }
      }
    }
    let moss = '';
    for (let i = 0; i < 26; i++) {
      const x = r() * 1600;
      if (x > 640 && x < 960) continue;
      moss += `<ellipse cx="${f(x)}" cy="${f(GROUND - 8 - r() * 40)}" rx="${f(10 + r() * 26)}" ry="${f(4 + r() * 8)}" fill="#6f9a52" opacity="${f(0.25 + r() * 0.3)}"/>`;
    }
    let pebbles = '';
    for (let i = 0; i < 46; i++) {
      const t = r(), y = GROUND + 6 + t * 88;
      const half = 100 + t * 110;
      const x = 800 + (r() * 2 - 1) * half;
      pebbles += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(3 + r() * 6 + t * 4)}" ry="${f(2 + r() * 3 + t * 2)}" fill="${pick(r, ['#d9c6a6', '#cdb894', '#f3e7d1', '#c4ad8a'])}" stroke="${INK}" stroke-opacity=".2" stroke-width="1"/>`;
    }
    let blades = '';
    for (let x = -10; x < 1610; x += 9 + r() * 10) {
      if (x > 690 && x < 910) continue;
      const h = 8 + r() * 16;
      blades += `<path d="M${f(x)} ${GROUND + 4}q${f(-2 - r() * 3)} ${f(-h * 0.6)} ${f(-4 - r() * 4)} ${f(-h)}M${f(x + 3)} ${GROUND + 4}q${f(r() * 2)} ${f(-h * 0.7)} ${f(3 + r() * 4)} ${f(-h * 1.1)}" stroke="#5f9a4e" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    }
    let joints = '';
    for (let x = 60; x < 1600; x += 92) joints += `M${x} ${WALL_TOP - 14}v20`;

    return `<svg class="scene__wall" viewBox="0 0 1600 1000" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="wall-shade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1e4" stop-opacity=".28"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#46201e" stop-opacity=".32"/></linearGradient>
        <linearGradient id="ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9dcb83"/><stop offset="1" stop-color="#7fb86b"/></linearGradient>
      </defs>
      <path d="${WALL}" fill="url(#pat-bricks)" fill-rule="evenodd"/>
      <g>${tints}</g>
      <path d="${WALL}" fill="url(#wall-shade)" fill-rule="evenodd"/>
      <g>${moss}</g>
      <rect x="-10" y="${WALL_TOP - 16}" width="1620" height="24" rx="7" fill="#efe1cd" stroke="${INK}" stroke-opacity=".35" stroke-width="2"/>
      <path d="${joints}" stroke="${INK}" stroke-opacity=".22" stroke-width="2"/>
      <rect x="-10" y="${WALL_TOP + 8}" width="1620" height="8" fill="#46201e" opacity=".14"/>
      <path d="M690 ${GROUND}V660A110 110 0 0 1 910 660V${GROUND}" fill="none" stroke="#eadbc6" stroke-width="20"/>
      <path d="M690 ${GROUND}V660A110 110 0 0 1 910 660V${GROUND}" fill="none" stroke="#c9b49a" stroke-width="20" stroke-dasharray="2.5 36"/>
      <path d="M680 ${GROUND}V660A120 120 0 0 1 920 660V${GROUND}" fill="none" stroke="${INK}" stroke-opacity=".3" stroke-width="2"/>
      <path d="M783 534L817 534L811 568L789 568Z" fill="#f3e6d4" stroke="${INK}" stroke-opacity=".35" stroke-width="2"/>
      <rect y="${GROUND}" width="1600" height="${1000 - GROUND}" fill="url(#ground)"/>
      <path d="M700 ${GROUND}L900 ${GROUND}L1020 1000L580 1000Z" fill="#ecdcbf"/>
      <g>${pebbles}</g>
      <g>${blades}</g>
      <rect x="686" y="${GROUND - 7}" width="228" height="13" rx="5" fill="#e6d6bf" stroke="${INK}" stroke-opacity=".35" stroke-width="2"/>
    </svg>`;
  }

  function ivyStrand(r, x, y0, len, dir) {
    const amp = 5 + r() * 9, freq = 0.018 + r() * 0.016, phase = r() * 6;
    const at = (t) => x + Math.sin(t * freq + phase) * amp * (t / len);
    let d = `M${x} ${y0}`;
    for (let t = 12; t <= len; t += 12) d += `L${f(at(t))} ${f(y0 + t)}`;
    let leaves = '', side = r() < 0.5 ? -1 : 1;
    for (let t = 8; t <= len; t += 12 + r() * 7) {
      side = -side;
      const s = (1.55 - (t / len) * 0.6) * (0.8 + r() * 0.4);
      const rot = 180 + side * (30 + r() * 30);
      leaves += `<use href="#ivy-leaf" transform="translate(${f(at(t) + side * 3)} ${f(y0 + t)}) rotate(${f(rot)}) scale(${f(s)})" fill="${pick(r, IVY)}"/>`;
    }
    return `<g class="strand" style="transform-origin:${x}px ${y0}px;--dir:${dir};animation-delay:${f(-r() * 6)}s">` +
      `<path d="${d}" fill="none" stroke="#3d6b3a" stroke-width="2.2" stroke-linecap="round"/>${leaves}</g>`;
  }
  const IVY = ['#3f7d47', '#4e9150', '#5fa35a', '#2f6b3e', '#71b064'];

  function hollyhock(r, x, h) {
    const [petal, heart] = pick(r, [['#f7a8c4', '#d9467e'], ['#fff3f0', '#f08aa6'], ['#f6d26a', '#e09a2b'], ['#e88bb4', '#a8326a'], ['#ffc2a8', '#e86a4a']]);
    let s = `<path d="M${x} ${GROUND}C${f(x + 5)} ${f(GROUND - h * 0.4)} ${f(x - 5)} ${f(GROUND - h * 0.72)} ${f(x + 2)} ${f(GROUND - h)}" fill="none" stroke="#4f8a46" stroke-width="4" stroke-linecap="round"/>`;
    s += `<ellipse cx="${f(x - 15)}" cy="${GROUND - 26}" rx="18" ry="10" transform="rotate(-28 ${f(x - 15)} ${GROUND - 26})" fill="#5d9a4c" stroke="${INK}" stroke-opacity=".3" stroke-width="1.5"/>`;
    s += `<ellipse cx="${f(x + 15)}" cy="${GROUND - 48}" rx="16" ry="9" transform="rotate(28 ${f(x + 15)} ${GROUND - 48})" fill="#6aa857" stroke="${INK}" stroke-opacity=".3" stroke-width="1.5"/>`;
    const n = Math.max(4, Math.round(h / 30));
    for (let i = 0; i < n; i++) {
      const t = 0.32 + (0.68 * i) / n;
      const rr = 15 - 8 * (i / n);
      const xx = x + (i % 2 ? 7 : -7) + (r() - 0.5) * 4;
      const y = GROUND - h * t;
      s += `<circle cx="${f(xx)}" cy="${f(y)}" r="${f(rr)}" fill="${petal}" stroke="${INK}" stroke-opacity=".35" stroke-width="1.6"/>` +
        `<path d="M${f(xx - rr * 0.6)} ${f(y)}H${f(xx + rr * 0.6)}M${f(xx)} ${f(y - rr * 0.6)}V${f(y + rr * 0.6)}" stroke="${heart}" stroke-opacity=".35" stroke-width="1.2"/>` +
        `<circle cx="${f(xx)}" cy="${f(y)}" r="${f(rr * 0.32)}" fill="${heart}"/>`;
    }
    return s + `<circle cx="${f(x + 2)}" cy="${f(GROUND - h - 6)}" r="4" fill="#7fb36a" stroke="${INK}" stroke-opacity=".3" stroke-width="1.2"/>`;
  }

  function gateFront() {
    const r = rng(1849); // Frances Hodgson Burnett's birth year
    let band = '';
    for (let x = -10; x < 1610; x += 10) {
      const edge = clamp01(1 - Math.min(x, 1600 - x) / 430);
      const door = clamp01(1 - Math.abs(x - 800) / 190);
      const dens = 0.22 + 0.78 * Math.max(edge, door);
      const n = r() < dens ? 1 + Math.floor(r() * 3) : 0;
      for (let i = 0; i < n; i++) {
        band += `<use href="#ivy-leaf" transform="translate(${f(x + r() * 8)} ${f(WALL_TOP - 20 + r() * 38)}) rotate(${f(150 + r() * 60)}) scale(${f(1.1 + r() * 0.8)})" fill="${pick(r, IVY)}"/>`;
      }
    }
    const strands = [];
    const add = (x, len, dir = 0) => strands.push(ivyStrand(r, x, WALL_TOP - 6, len, dir));
    for (let i = 0; i < 9; i++) add(f(16 + i * 42 + r() * 18), 190 + r() * 300 - i * 14);
    for (let i = 0; i < 9; i++) add(f(1584 - i * 42 - r() * 18), 190 + r() * 300 - i * 14);
    for (let i = 0; i < 3; i++) add(f(470 + i * 70 + r() * 20), 90 + r() * 120);
    for (let i = 0; i < 3; i++) add(f(1000 + i * 70 + r() * 20), 90 + r() * 120);
    // The curtain over the door: these part as you scroll, like in the book.
    [716, 744, 772, 828, 856, 884].forEach((x, i) => add(x, 170 + r() * 150 + (i === 2 || i === 3 ? 40 : 0), x < 800 ? 1 : -1));

    let hocks = '';
    [70, 150, 235, 330, 420, 515, 600, 1000, 1085, 1180, 1270, 1365, 1450, 1535].forEach((x) => {
      hocks += hollyhock(r, x + (r() - 0.5) * 30, 190 + r() * 210);
    });

    let tufts = '';
    for (let i = 0; i < 40; i++) {
      const x = r() * 1600;
      if (x > 640 && x < 960) continue;
      const y = GROUND + 10 + r() * 80;
      tufts += `<use href="#fl-${pick(r, ['daisy', 'bloom', 'bud'])}" transform="translate(${f(x)} ${f(y)}) scale(${f(1.1 + r() * 0.9)})" fill="${pick(r, ['#f49ac1', '#c9b1f2', '#ffd36e', '#fff'])}"/>`;
    }

    return `<svg class="scene__front" viewBox="0 0 1600 1000" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">
      <path class="scene__spill" d="M700 ${GROUND}L900 ${GROUND}L1110 1000L490 1000Z" fill="url(#g-spill)"/>
      <g>${hocks}</g>
      <g>${tufts}</g>
      <g transform="translate(1004 820) rotate(5)">
        <path d="M30 34V96" stroke="#8a5a3c" stroke-width="7" stroke-linecap="round"/>
        <rect x="-16" y="-6" width="96" height="46" rx="9" fill="#c98a55" stroke="${INK}" stroke-opacity=".5" stroke-width="2.5"/>
        <text x="32" y="27" text-anchor="middle" font-family="Caveat, cursive" font-weight="700" font-size="30" fill="#fff8ef">shh!</text>
      </g>
      <g class="ivy-band">${band}</g>
      <g class="ivy-strands">${strands.join('')}</g>
    </svg>`;
  }

  /* ---------- the garden behind the wall ---------- */

  function blossomTree(r, x, base, s) {
    const X = (n) => f(x + n * s), Y = (n) => f(base - n * s);
    let out = `<path d="M${X(-30)} ${base}C${X(-22)} ${Y(170)} ${X(-8)} ${Y(300)} ${X(-46)} ${Y(430)}L${X(8)} ${Y(440)}C${X(22)} ${Y(300)} ${X(34)} ${Y(170)} ${X(34)} ${base}Z" fill="#8c5a45" stroke="${INK}" stroke-opacity=".4" stroke-width="2.5"/>`;
    out += `<path d="M${X(0)} ${Y(300)}C${X(-60)} ${Y(360)} ${X(-120)} ${Y(380)} ${X(-170)} ${Y(450)}M${X(4)} ${Y(330)}C${X(60)} ${Y(380)} ${X(110)} ${Y(400)} ${X(160)} ${Y(470)}" stroke="#8c5a45" stroke-width="${f(14 * s)}" fill="none" stroke-linecap="round"/>`;
    const blobs = [];
    for (let i = 0; i < 17; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r());
      blobs.push([x + Math.cos(a) * d * 200 * s, base - 530 * s + Math.sin(a) * d * 140 * s, (62 + r() * 52) * s]);
    }
    blobs.sort((p, q) => p[1] - q[1]);
    out += blobs.map(([cx, cy, rr]) => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rr)}" fill="${pick(r, ['#f7c6d6', '#f3a9c3', '#fbd9e5', '#eea0bb'])}" stroke="${INK}" stroke-opacity=".18" stroke-width="2"/>`).join('');
    for (let i = 0; i < 80; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r());
      out += `<circle cx="${f(x + Math.cos(a) * d * 250 * s)}" cy="${f(base - 530 * s + Math.sin(a) * d * 180 * s)}" r="${f((2.5 + r() * 4.5) * s)}" fill="${pick(r, ['#fff', '#fff7fa', '#e8558e', '#ffd6e4'])}"/>`;
    }
    return `<g class="v-tree">${out}</g>`;
  }

  function cloud(x, y, s, dur) {
    return `<g class="v-cloud" style="animation-duration:${dur}s"><g transform="translate(${x} ${y}) scale(${s})">
      <ellipse cy="20" rx="96" ry="22" fill="#f8dde7" opacity=".75"/>
      <circle cx="-52" cy="6" r="30" fill="#fff"/><circle cx="-12" cy="-14" r="42" fill="#fff"/><circle cx="34" cy="-2" r="34" fill="#fff"/><circle cx="66" cy="11" r="22" fill="#fff"/>
      <rect x="-82" y="6" width="170" height="27" rx="13.5" fill="#fff"/></g></g>`;
  }

  function butterfly(path, dur, color, delay) {
    const wing = 'M0-2C-8-16-22-12-18-2C-22 6-12 14 0 4Z';
    return `<g class="v-butterfly"><g>
      <animateMotion dur="${dur}s" begin="${delay}s" repeatCount="indefinite" path="${path}"/>
      <g class="v-wing v-wing--l"><path d="${wing}" fill="${color}" stroke="${INK}" stroke-opacity=".5" stroke-width="1.2"/></g>
      <g class="v-wing v-wing--r"><path d="${wing}" transform="scale(-1 1)" fill="${color}" stroke="${INK}" stroke-opacity=".5" stroke-width="1.2"/></g>
      <ellipse rx="2.2" ry="8" fill="${INK}"/></g></g>`;
  }

  function vista() {
    const r = rng(20261025);
    const out = [];
    out.push(`<defs>
      <linearGradient id="v-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0ee"/><stop offset=".41" stop-color="#9fd8f0"/><stop offset=".65" stop-color="#cdebf4"/><stop offset=".77" stop-color="#fde4ec"/><stop offset=".84" stop-color="#fff2df"/></linearGradient>
      <radialGradient id="v-sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fffbe6"/><stop offset=".4" stop-color="#fff3c4" stop-opacity=".7"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient>
      <linearGradient id="v-path" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8ecd6"/><stop offset="1" stop-color="#ead5b1"/></linearGradient>
      <radialGradient id="v-glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fffbe8"/><stop offset="1" stop-color="#fffbe8" stop-opacity="0"/></radialGradient>
    </defs>
    <rect y="-700" width="1600" height="1700" fill="url(#v-sky)"/>
    <circle cx="800" cy="520" r="540" fill="url(#v-sun)"/>`);

    let rays = '';
    for (let i = 0; i < 8; i++) {
      const x = 520 + i * 80 + (r() - 0.5) * 30, w = 18 + r() * 30, lean = (x - 800) * 0.9;
      rays += `<path d="M${f(x - lean * 0.6)} -500L${f(x + w - lean * 0.6)} -500L${f(x + w * 4 + lean)} 780L${f(x - w * 2 + lean)} 780Z" fill="#fffef2" opacity="${f(0.1 + r() * 0.12)}"/>`;
    }
    out.push(`<g class="v-rays">${rays}</g>`);
    out.push(cloud(300, 150, 1.1, 70) + cloud(1250, 110, 0.9, 90) + cloud(790, 70, 0.7, 80) + cloud(1510, 270, 0.6, 60) + cloud(80, 310, 0.55, 75) +
      cloud(560, -180, 0.9, 85) + cloud(1120, -320, 0.75, 95));

    out.push(`<path d="M0 612C200 562 360 592 520 577C700 557 820 602 980 582C1160 558 1320 592 1600 562V1000H0Z" fill="#cfe4b6" stroke="${INK}" stroke-opacity=".12" stroke-width="2"/>`);
    let bushes = '';
    for (let i = 0; i < 40; i++) {
      const x = r() * 1600;
      if (x > 690 && x < 910) continue;
      const y = 598 + (r() - 0.5) * 22, s = 0.6 + r() * 0.7;
      if (r() < 0.3) {
        bushes += `<path d="M${f(x)} ${f(y)}V${f(y - 34 * s)}" stroke="#8c5a45" stroke-width="${f(5 * s)}"/><circle cx="${f(x)}" cy="${f(y - 44 * s)}" r="${f(20 * s)}" fill="${pick(r, ['#7fb06f', '#8fbe7d', '#f3a9c3'])}" stroke="${INK}" stroke-opacity=".15" stroke-width="1.5"/>`;
      } else {
        for (let j = 0; j < 3; j++) bushes += `<circle cx="${f(x + (j - 1) * 16 * s)}" cy="${f(y - (j === 1 ? 14 : 6) * s)}" r="${f((14 + r() * 12) * s)}" fill="${pick(r, ['#8fbe7d', '#7fb06f', '#a3cc8c'])}"/>`;
      }
    }
    out.push(`<g>${bushes}</g>`);

    // The rose arch the path leads to.
    let roses = '';
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      const [x, y] = t < 0.25 ? [752, 642 - (t / 0.25) * 102]
        : t > 0.75 ? [848, 540 + ((t - 0.75) / 0.25) * 102]
          : [800 - Math.cos(((t - 0.25) / 0.5) * Math.PI) * 48, 540 - Math.sin(((t - 0.25) / 0.5) * Math.PI) * 48];
      roses += `<ellipse cx="${f(x + (r() - 0.5) * 10)}" cy="${f(y + 6)}" rx="7" ry="4" fill="#5d9a4c" transform="rotate(${f(r() * 180)} ${f(x)} ${f(y + 6)})"/>`;
      roses += `<circle cx="${f(x + (r() - 0.5) * 8)}" cy="${f(y)}" r="${f(5 + r() * 3.5)}" fill="${pick(r, ['#e8558e', '#f49ac1', '#d7263d', '#fff3f0'])}" stroke="${INK}" stroke-opacity=".35" stroke-width="1.2"/>`;
    }
    out.push(`<g class="v-arch">
      <ellipse cx="800" cy="575" rx="80" ry="100" fill="url(#v-glow)"/>
      <path d="M752 642V540A48 48 0 0 1 848 540V642" fill="none" stroke="${INK}" stroke-opacity=".45" stroke-width="10"/>
      <path d="M752 642V540A48 48 0 0 1 848 540V642" fill="none" stroke="#fff6ea" stroke-width="6"/>${roses}</g>`);

    out.push(`<path d="M0 657C220 630 470 666 700 652C930 638 1180 670 1600 642V1000H0Z" fill="#b2d796"/>`);
    out.push(`<path d="M0 742C260 714 520 754 800 740C1060 726 1340 762 1600 732V1000H0Z" fill="#97ca7f"/>`);
    out.push(`<path d="M0 852C300 830 560 868 800 854C1060 840 1320 872 1600 847V1000H0Z" fill="#82bd6c"/>`);

    out.push(`<path d="M786 646C774 700 730 744 708 800C686 858 612 930 566 1000L1036 1000C996 930 930 860 912 800C894 744 830 700 816 646Z" fill="url(#v-path)" stroke="${INK}" stroke-opacity=".16" stroke-width="2"/>`);
    const center = (y) => 801 + 9 * Math.sin((Math.PI * (y - 646)) / 354);
    const half = (y) => 15 + ((y - 646) / 354) * 220;
    let stones = '';
    for (let i = 0; i < 11; i++) {
      const t = Math.pow(i / 10, 1.45), y = 662 + t * 318;
      const rx = 7 + 50 * Math.pow(t, 1.15);
      stones += `<ellipse cx="${f(center(y) + (i % 2 ? 1 : -1) * rx * 0.35)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(rx * 0.36)}" fill="#e7d2ad" stroke="${INK}" stroke-opacity=".22" stroke-width="1.6"/>`;
    }
    out.push(`<g>${stones}</g>`);

    // A little open treasure chest beside the path.
    out.push(`<g transform="translate(1012 772)" stroke="${INK}" stroke-width="2" stroke-linejoin="round">
      <ellipse cx="0" cy="-6" rx="46" ry="26" fill="url(#v-glow)" stroke="none" class="v-chest-glow"/>
      <path d="M-24-14L-20-34Q0-46 20-34L24-14Z" fill="#a8663f"/>
      <rect x="-24" y="-14" width="48" height="26" rx="4" fill="#b97445"/>
      <path d="M-24-4H24" fill="none" stroke="#f2c14e" stroke-width="3"/>
      <rect x="-4" y="-8" width="8" height="10" rx="2" fill="#f2c14e"/>
      <circle cx="-9" cy="-17" r="4" fill="url(#g-pearl)" stroke-width="1.2"/><circle cx="2" cy="-19" r="4.5" fill="url(#g-gold)" stroke-width="1.2"/><circle cx="11" cy="-16" r="3.6" fill="url(#g-gem)" stroke-width="1.2"/>
    </g>`);

    const blooms = [];
    for (let i = 0; i < 190; i++) {
      const y = 664 + Math.pow(r(), 0.75) * 336;
      const x = r() * 1640 - 20;
      const s = 0.45 + ((y - 660) / 340) * 1.4;
      if (Math.abs(x - center(y)) < half(y) + 12 * s) continue;
      if (x > 950 && x < 1075 && y > 735 && y < 795) continue; // the chest
      const kind = pick(r, ['daisy', 'daisy', 'bloom', 'bloom', 'tulip', 'bud']);
      const fill = kind === 'tulip' ? pick(r, ['#e8558e', '#f7a8c4', '#ffcf4d', '#d7263d'])
        : kind === 'bud' ? pick(r, ['#ffd34e', '#fff', '#f49ac1'])
          : pick(r, ['#f49ac1', '#c9b1f2', '#ffd36e', '#ffb08a', '#fff']);
      blooms.push([y, `<use href="#fl-${kind}" transform="translate(${f(x)} ${f(y)}) scale(${f(s)})" fill="${fill}"/>`]);
      if (r() < 0.45) {
        const gx = x + (r() - 0.5) * 40 * s;
        blooms.push([y + 1, `<path d="M${f(gx)} ${f(y + 6 * s)}q${f(-3 * s)} ${f(-10 * s)} ${f(-8 * s)} ${f(-14 * s)}M${f(gx)} ${f(y + 6 * s)}q0 ${f(-12 * s)} ${f(1 * s)} ${f(-18 * s)}M${f(gx)} ${f(y + 6 * s)}q${f(3 * s)} ${f(-10 * s)} ${f(8 * s)} ${f(-13 * s)}" stroke="#5c9a4f" stroke-width="${f(1.7 * s)}" fill="none" stroke-linecap="round"/>`]);
      }
    }
    blooms.sort((a, b) => a[0] - b[0]);
    out.push(`<g class="v-flowers">${blooms.map((b) => b[1]).join('')}</g>`);

    out.push(blossomTree(r, 150, 1010, 1) + blossomTree(r, 1460, 1010, 1.05));

    let glints = '';
    for (let i = 0; i < 16; i++) {
      const y = 680 + r() * 300, x = r() * 1600;
      if (Math.abs(x - center(y)) < half(y)) continue;
      glints += `<g transform="translate(${f(x)} ${f(y)})"><use href="#sparkle" class="v-glint" fill="#fff" style="animation-delay:${f(-r() * 5)}s"/></g>`;
    }
    out.push(`<g>${glints}</g>`);
    out.push(butterfly('M260 600C420 460 600 660 800 540S1180 430 1380 560S1000 720 640 610S300 650 260 600', 26, '#f49ac1', -4) +
      butterfly('M1300 700C1150 560 980 690 900 600S700 470 520 560S760 760 1000 720S1240 780 1300 700', 31, '#ffd36e', -11) +
      butterfly('M500 380C620 300 760 420 880 340S1100 260 1180 360S960 480 760 430S560 470 500 380', 38, '#c9b1f2', -20));

    // Foreground framing: giant daisies on the left, a rose bush on the right.
    out.push(`<g transform="translate(70 962) scale(4.2)"><use href="#fl-daisy"/></g><g transform="translate(205 1000) scale(3)"><use href="#fl-daisy"/></g>`);
    let bush = '';
    for (let i = 0; i < 9; i++) bush += `<circle cx="${f(1430 + (r() - 0.5) * 260)}" cy="${f(985 - r() * 70)}" r="${f(40 + r() * 34)}" fill="${pick(r, ['#5d9a4c', '#6aa857', '#4f8a46'])}" stroke="${INK}" stroke-opacity=".2" stroke-width="2"/>`;
    for (let i = 0; i < 7; i++) {
      const cx = 1430 + (r() - 0.5) * 260, cy = 950 - r() * 80, rr = 13 + r() * 9;
      bush += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(rr)}" fill="${pick(r, ['#e8558e', '#f49ac1', '#fff3f0'])}" stroke="${INK}" stroke-opacity=".4" stroke-width="2"/><path d="M${f(cx - rr * 0.5)} ${f(cy)}a${f(rr * 0.5)} ${f(rr * 0.5)} 0 1 1 ${f(rr * 0.5)} ${f(rr * 0.5)}" fill="none" stroke="${INK}" stroke-opacity=".3" stroke-width="1.6"/>`;
    }
    out.push(`<g>${bush}</g>`);

    return `<svg class="vista__svg" viewBox="0 0 1600 1000" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${out.join('')}</svg>`;
  }

  /* ---------- the Milofy dress form ---------- */

  function dressForm() {
    const pearls = [];
    // A long strand that dips below the bow, so the two can be worn together.
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, u = 1 - t;
      const x = u * u * 122 + 2 * u * t * 160 + t * t * 198;
      const y = u * u * 66 + 2 * u * t * 196 + t * t * 66;
      pearls.push(`<circle cx="${f(x)}" cy="${f(y)}" r="5.4" fill="url(#g-pearl)" stroke-width="1.8"/>`);
    }
    const piece = (name, body) => `<g class="piece" data-piece="${name}">${body}</g>`;
    return `<svg class="form" viewBox="0 0 320 440" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="form-title">
      <title id="form-title">A dress form wearing a blue blouse and jeans</title>
      <g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
        <path d="M160 316V404M160 404L118 428M160 404L202 428M160 404V432" stroke-width="8"/>
        <path d="M160 316V404M160 404L118 428M160 404L202 428M160 404V432" stroke="#b0703f" stroke-width="4"/>
        <rect x="146" y="34" width="28" height="24" rx="8" fill="#c98a55"/>
        <circle cx="160" cy="28" r="8.5" fill="#b0703f"/>
        <path d="M118 62C100 66 86 84 88 112C90 140 104 162 110 186C113 200 110 214 106 230C100 254 104 284 118 312L202 312C216 284 220 254 214 230C210 214 207 200 210 186C216 162 230 140 232 112C234 84 220 66 202 62C186 56 134 56 118 62Z" fill="#efe1cc"/>
        <path d="M111 208C110 216 108 222 106 230C100 254 104 284 118 312L202 312C216 284 220 254 214 230C212 222 210 216 209 208Z" fill="#5a7cb0"/>
        <path d="M111 216H209" fill="none" stroke-width="2.4"/>
        <path d="M160 224V262Q160 271 149 273M119 232Q133 238 137 224M201 232Q187 238 183 224" fill="none" stroke="#f0a347" stroke-width="2" stroke-dasharray="3 3"/>
        <circle cx="160" cy="222" r="3.6" fill="#f2c14e" stroke-width="1.8"/>
        <path d="M118 62C100 66 86 84 88 112C90 140 104 162 110 186C112 196 112 202 111 208L209 208C208 202 208 196 210 186C216 162 230 140 232 112C234 84 220 66 202 62C190 58 178 57 172 58C170 76 150 76 148 58C142 57 130 58 118 62Z" fill="#86a7dc"/>
        <path d="M118 62C96 58 78 74 80 96C82 110 94 116 104 112C100 96 106 76 118 62Z" fill="#9db8e6"/>
        <path d="M202 62C224 58 242 74 240 96C238 110 226 116 216 112C220 96 214 76 202 62Z" fill="#9db8e6"/>
        <path d="M90 80Q96 92 98 106M230 80Q224 92 222 106" fill="none" stroke-width="1.8" stroke-opacity=".5"/>
        <g fill="#fffdf8" stroke-width="1.8"><circle cx="160" cy="146" r="3.4"/><circle cx="160" cy="168" r="3.4"/><circle cx="160" cy="190" r="3.4"/></g>
        ${piece('pearls', pearls.join(''))}
        ${piece('belt', `<rect x="107" y="202" width="106" height="15" rx="6" fill="#fffdf8"/>
          <rect x="148" y="197.5" width="24" height="24" rx="6" fill="#f2c14e"/><rect x="154" y="203.5" width="12" height="12" rx="3" fill="#fffdf8"/>`)}
        ${piece('cherry', `<path d="M192 216V236" fill="none" stroke="#b9a37a" stroke-width="2.2" stroke-dasharray="2 2.5"/>
          <path d="M186 248C187 242 190 238 192 236M199 246C197 241 195 238 192 236" fill="none" stroke="#5a7a3a" stroke-width="2"/>
          <path d="M192 236C197 231 203 232 205 235C200 238 196 238 192 236Z" fill="#7bbf5e" stroke-width="1.6"/>
          <circle cx="185" cy="251" r="7" fill="url(#g-cherry)" stroke-width="2"/><circle cx="200" cy="249" r="7" fill="url(#g-cherry)" stroke-width="2"/>`)}
        ${piece('daisy', `<g transform="translate(126 128)">${daisyPetals(11, 8.6, 3.6, '#fffdf8', INK)}<circle r="6" fill="#f6c445" stroke-width="2"/></g>`)}
        ${piece('bow', `<path d="M156 82L143 114L151 109L155 118L163 84Z" fill="#fffdf8"/><path d="M164 82L177 114L169 109L165 118L157 84Z" fill="#fffdf8"/>
          <path d="M160 76C138 56 120 66 126 82C132 96 150 88 160 80Z" fill="#fffdf8"/><path d="M160 76C182 56 200 66 194 82C188 96 170 88 160 80Z" fill="#fffdf8"/>
          <path d="M134 74Q142 78 148 80M186 74Q178 78 172 80" fill="none" stroke-width="1.6" stroke-opacity=".45"/>
          <rect x="152.5" y="70" width="15" height="15" rx="5.5" fill="#fffdf8"/>`)}
      </g>
    </svg>`;
  }

  /* ---------- gate props ---------- */

  const KEY = `<svg viewBox="0 0 84 34" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><g stroke="${INK}" stroke-width="2.6" stroke-linejoin="round">
    <path d="M24 13H74V21H24Z" fill="url(#g-gold)"/><path d="M60 21V29H65V21M68 21V27H73V21" fill="url(#g-gold)"/>
    <circle cx="15" cy="17" r="11.5" fill="url(#g-gold)"/><circle cx="15" cy="17" r="4.6" fill="#fff8ef"/></g></svg>`;

  window.ART = {
    defs: DEFS,
    mascot: (name, opts) => MASCOTS[name](opts),
    // A cropped head-and-shoulders Bunnie for the little speech toast.
    bunnieFace: () => bunnie().replace('viewBox="0 0 200 220"', 'viewBox="40 4 120 140"'),
    trinket,
    trinketIds: Object.keys(TRINKETS),
    gateWall,
    gateFront,
    vista,
    dressForm,
    key: KEY,
    sticker: (kind) => `<svg viewBox="-12 -12 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${sticker(kind, 0, 0, 9)}</svg>`,
    rng,
  };
})();
