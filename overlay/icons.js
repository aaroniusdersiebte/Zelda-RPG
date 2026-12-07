// Einheitliches SVG-Icon-Set (ersetzt Emojis, sieht in OBS-Chromium und Electron gleich aus).
// Linien-Icons: 24×24, stroke = currentColor. Schrein/Turm: Pfade aus ui/assets/*.svg.
(function () {
  const line = (body, extra = '') =>
    `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${body}</svg>`;
  const solid = (vb, d) =>
    `<svg class="ico" viewBox="${vb}" fill="currentColor"><path d="${d}"/></svg>`;

  const SHRINE_D = 'm 11.945587,8.5266113 c -3.3110939,0.00214 -3.2676155,8.0501547 -4.717541,8.0501547 -1.183932,0 -1.1808154,3.159497 -0.151412,3.159497 h 9.565307 c 1.601996,0 1.125188,-3.008085 -0.04341,-3.008085 -1.168597,0 -1.14714,-8.2038267 -4.652946,-8.2015667 z m 0.19482,5.7562377 c 1.30079,0 3.815948,2.416747 2.791561,3.441134 -0.951034,0 -4.737158,-0.04341 -5.6916417,-0.04341 C 8.1380231,16.75419 10.84177,14.282848 12.140407,14.282847 Z M 10.345629,16.734444 l -0.07626,5.761579 -1.868314,-1.868314 v -3.266372 l -4.708913,-4.708913 8.229477,-8.2294771 8.439186,8.3526231 -4.562753,4.649316 v 3.469725 l -1.79841,1.798411 v -5.99808 L 18.03177,12.79266 12.008871,7.0078083 6.1954234,12.691412 Z';
  const TOWER_D = 'M 7.0411281,3.4570159 H 9.7101476 V 2.4402465 h 3.1011464 v 0.965931 h 2.694439 v 2.0843772 l -1.3218,1.3218004 V 8.5154438 H 13.014648 V 19.674488 L 16.916501,15.772635 13.446775,12.30291 V 9.6338899 L 19.636359,15.823474 11.540333,23.9195 3.2028235,15.581991 9.1509246,9.6338899 V 12.480844 L 6.0243587,15.60741 9.9135017,19.725326 9.7355671,8.5917015 H 8.5662822 V 7.1173858 L 7.0284186,5.5795222 Z';

  const ICONS = {
    // HUD
    flame:     line('<path d="M12 22c4 0 7-2.8 7-7 0-4.5-3.5-7-4.5-11-2 2-3 4-3 6-1.5-1-2-2.5-2-4C6.5 8 5 11 5 15c0 4.2 3 7 7 7z"/><path d="M12 22c-1.7 0-3-1.3-3-3.2 0-2 1.5-3 3-5.3 1.5 2.3 3 3.3 3 5.3 0 1.9-1.3 3.2-3 3.2z"/>'),
    shrine:    solid('3 2 18 22', SHRINE_D),
    tower:     solid('2 1.5 19 23', TOWER_D),
    ticket:    line('<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4z"/><path d="M14 6v12" stroke-dasharray="2 2.2"/>'),
    sword:     line('<path d="M20 4 9 15"/><path d="M20 4h-4l-9 9 4 4 9-9z"/><path d="m6 14-2 2 4 4 2-2"/><path d="m3 21 2-2"/>'),
    skull:     line('<path d="M12 3a8 8 0 0 0-5 14.2V20h10v-2.8A8 8 0 0 0 12 3z"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><path d="M10 20v-2M14 20v-2"/>'),
    leaf:      line('<path d="M5 20c0-9 5-15 15-16-1 10-7 15-15 16z"/><path d="M5 20 14 11"/>'),
    hourglass: line('<path d="M6 3h12M6 21h12"/><path d="M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/>'),
    check:     line('<path d="m5 12.5 4.5 4.5L19 7"/>'),
    trophy:    line('<path d="M8 21h8M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>'),
    crown:     line('<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/>'),
    broken:    line('<path d="M12 3 9 9l4 3-3 9"/>'),

    // Upgrades
    'zeitumkehr':           line('<path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 3v6h6"/><path d="M12 7v5l3 2"/>'),
    'shield-fuse':          line('<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="M12 8v8M8 12h8"/>'),
    'weapon-fuse':          line('<path d="M20 4 9 15"/><path d="M20 4h-4l-9 9 4 4 9-9z"/><path d="m6 14-2 2 4 4 2-2"/><path d="m3 21 2-2"/>'),
    'arrow-fuse':           line('<path d="M4 20 20 4"/><path d="M14 4h6v6"/><path d="M4 16v4h4"/><path d="m7 17-3-3M10 14 7 11"/>'),
    'deckensprung':         line('<path d="M4 4h16"/><path d="M12 21V9"/><path d="m7 13 5-5 5 5"/>'),
    'ultrahand':            line('<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12"/><path d="M11 11V4a1.5 1.5 0 0 1 3 0v7"/><path d="M14 11V5.5a1.5 1.5 0 0 1 3 0V13"/><path d="M17 10a1.5 1.5 0 0 1 3 0v4a8 8 0 0 1-8 8h-1a7 7 0 0 1-6-3.5L3 15a1.6 1.6 0 0 1 2.7-1.7L8 16"/>'),
    'zonai-bauteile':       line('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>'),
    'ruestung-hose':        line('<path d="M6 3h12l1 18h-5l-2-11-2 11H5z"/><path d="M6 7h12"/>'),
    'ruestung-torso':       line('<path d="M8 3 4 6v5l3 1v9h10v-9l3-1V6l-4-3"/><path d="M8 3a4 4 0 0 0 8 0"/>'),
    'ruestung-kopf':        line('<path d="M4 15a8 8 0 0 1 16 0v3H4z"/><path d="M12 7V3"/><path d="M9 15v3M15 15v3"/>'),
    'koch-limit':           line('<path d="M4 11h13v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 12h4"/><path d="M8 7c0-1.5 1-1.5 1-3M12 7c0-1.5 1-1.5 1-3"/>'),
    'teleport-ticket-pack': null // → ticket
  };
  ICONS['teleport-ticket-pack'] = ICONS.ticket;

  function icon(name) {
    if (ICONS[name]) return ICONS[name];
    if (name && name.startsWith('koch-limit')) return ICONS['koch-limit'];
    return ICONS.crown;
  }

  window.ICONS = ICONS;
  window.icon = icon;
})();
