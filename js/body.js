/* Wortkarten Medizin: own SVG body diagram (front, back, face, organs) with spots for the cards.
   svg(view, zone, opts) draws a view and highlights one spot; opts.dots lists spots to mark. */
(function (root) {
  'use strict';

  // one side of the body (the viewer's left); the other side is the same path mirrored
  var ARM = 'M62 76 Q50 79 48 96 L42 140 L34 190 Q29 202 31 214 Q35 224 42 216 L45 200 L55 146 L65 104 Z';
  var LEG = 'M64 190 L100 194 L99 204 Q94 226 90 250 Q87 268 89 290 Q89 312 86 334 L88 346 Q87 350 82 350 L66 350 Q61 348 66 343 L73 335 Q72 312 70 296 Q66 276 68 262 Q64 230 64 190 Z';
  var TORSO = 'M60 82 Q62 68 86 66 L114 66 Q138 68 140 82 L135 150 Q133 170 136 198 L64 198 Q67 170 65 150 Z';
  var FIGURE = '<ellipse class="bd" cx="100" cy="34" rx="20" ry="24"/><rect class="bd" x="90" y="52" width="20" height="18" rx="4"/>' +
    '<path class="bd" d="' + TORSO + '"/>' + both('<path class="bd" d="' + ARM + '"/><path class="bd" d="' + LEG + '"/>');

  function both(s) { return s + '<g transform="translate(200 0) scale(-1 1)">' + s + '</g>'; }
  function line(d) { return '<path class="bd-line" d="' + d + '"/>'; }

  var FACE_SHAPE = 'M100 80 C146 80 166 114 166 160 C166 214 140 260 100 264 C60 260 34 214 34 160 C34 114 54 80 100 80 Z';
  var HAIR = 'M34 158 C26 98 60 64 100 64 C140 64 174 98 166 158 C158 118 138 102 100 102 C62 102 42 118 34 158 Z';

  // the organs inside the front figure, simplified; the patient's right is on the viewer's left
  function organ(d, color, el) {
    return el ? '<' + el + ' class="org" style="fill:' + color + '" ' + d + '/>' : '<path class="org" style="fill:' + color + '" d="' + d + '"/>';
  }
  var ORGANS =
    organ('cx="100" cy="29" rx="15" ry="14"', '#F2A7B5', 'ellipse') + line('M100 17 Q96 23 100 29 Q104 35 100 41 M90 25 Q94 29 90 33 M110 25 Q106 29 110 33') +
    organ('M95 57 Q91 57 91 62 Q91 67 96 66 L104 66 Q109 67 109 62 Q109 57 105 57 Q102 60 100 60 Q98 60 95 57 Z', '#B794D8') +
    organ('M96 78 Q78 77 72 96 Q66 116 70 132 Q84 129 96 125 Z', '#F4A99A') +
    organ('M104 78 Q122 77 128 96 Q134 116 130 132 Q119 130 114 124 Q107 114 104 104 Z', '#F4A99A') +
    organ('M106 101 Q96 101 96 110 Q97 120 108 126 Q116 120 118 112 Q119 103 110 104 Q108 101 106 101 Z', '#D9363E') +
    organ('M67 133 Q88 127 116 134 Q114 145 98 150 Q80 153 70 148 Z', '#B0573F') +
    organ('cx="84" cy="151" rx="4" ry="6"', '#4FA35A', 'ellipse') +
    organ('M108 135 Q127 130 131 142 Q133 157 118 160 Q107 161 103 154 Q112 152 115 146 Q114 141 108 140 Z', '#E9A24F') +
    organ('M90 159 Q107 153 127 156 Q125 163 108 165 Q97 167 90 164 Z', '#EFC95A') +
    both(organ('M73 155 Q68 163 73 172 Q78 177 82 172 Q79 166 82 159 Q79 152 73 155 Z', '#8E3B46')) +
    organ('M74 196 L74 172 Q74 167 79 167 L121 167 Q126 167 126 172 L126 196 L118 196 L118 175 L82 175 L82 196 Z', '#E59A7A') +
    organ('M84 178 L116 178 L116 194 L84 194 Z', '#F2C2A6') + line('M86 182 Q92 178 96 184 Q100 190 106 182 Q110 178 114 184 M86 189 Q92 185 98 191 Q104 195 112 189') +
    organ('cx="100" cy="203" rx="9" ry="7"', '#E3C04A', 'ellipse');

  var VIEWS = {
    front: FIGURE +
      both(line('M70 76 Q84 82 96 78') + line('M72 270 Q78 276 85 270')) +
      line('M100 104 L100 112') + '<circle class="bd-line" cx="100" cy="150" r="2"/>' + line('M80 196 Q100 206 120 196'),
    back: FIGURE +
      line('M100 72 L100 188') + both(line('M72 92 Q82 112 92 106') + line('M72 266 Q78 262 85 266')) +
      line('M100 188 L100 204') + both(line('M74 204 Q86 212 98 204')),
    face: '<path class="bd" d="M22 360 Q26 312 72 302 L128 302 Q174 312 178 360 Z"/><rect class="bd" x="72" y="240" width="56" height="74" rx="10"/>' +
      both('<ellipse class="bd" cx="34" cy="178" rx="12" ry="22"/>' + line('M30 168 Q38 176 32 190')) +
      '<path class="bd" d="' + FACE_SHAPE + '"/><path class="bd-hair" d="' + HAIR + '"/>' +
      both(line('M56 140 Q70 131 86 137') + '<ellipse class="bd-eye" cx="71" cy="158" rx="12" ry="6.5"/><circle class="bd-pupil" cx="71" cy="158" r="3.6"/>') +
      line('M100 158 L94 194 Q100 200 108 195') + line('M80 222 Q100 214 120 222') + line('M80 222 Q100 238 120 222') +
      line('M84 254 Q100 262 116 254'),
    organs: FIGURE + ORGANS
  };

  // spots: view, centre and radius of the highlight
  var ZONES = {
    // front
    kopf: { view: 'front', x: 100, y: 28, r: 18 },
    hals: { view: 'front', x: 100, y: 62, r: 11 },
    schulter: { view: 'front', x: 64, y: 80, r: 12 },
    brust: { view: 'front', x: 100, y: 100, r: 18 },
    oberarm: { view: 'front', x: 54, y: 112, r: 11 },
    armbeuge: { view: 'front', x: 50, y: 140, r: 10 },
    unterarm: { view: 'front', x: 45, y: 166, r: 10 },
    handgelenk: { view: 'front', x: 39, y: 194, r: 9 },
    hand: { view: 'front', x: 36, y: 208, r: 11 },
    finger: { view: 'front', x: 162, y: 216, r: 9 },
    bauch: { view: 'front', x: 100, y: 138, r: 20 },
    nabel: { view: 'front', x: 100, y: 150, r: 8 },
    huefte: { view: 'front', x: 68, y: 186, r: 11 },
    leiste: { view: 'front', x: 112, y: 200, r: 10 },
    oberschenkel: { view: 'front', x: 79, y: 232, r: 13 },
    knie: { view: 'front', x: 78, y: 270, r: 11 },
    schienbein: { view: 'front', x: 80, y: 304, r: 10 },
    knoechel: { view: 'front', x: 85, y: 336, r: 8 },
    fuss: { view: 'front', x: 124, y: 345, r: 10 },
    zehe: { view: 'front', x: 67, y: 346, r: 7 },
    // back
    hinterkopf: { view: 'back', x: 100, y: 26, r: 18 },
    nacken: { view: 'back', x: 100, y: 62, r: 11 },
    schulterblatt: { view: 'back', x: 80, y: 100, r: 13 },
    ruecken: { view: 'back', x: 120, y: 118, r: 16 },
    kreuz: { view: 'back', x: 100, y: 176, r: 15 },
    ellenbogen: { view: 'back', x: 46, y: 140, r: 10 },
    gesaess: { view: 'back', x: 82, y: 204, r: 15 },
    kniekehle: { view: 'back', x: 78, y: 268, r: 10 },
    wade: { view: 'back', x: 120, y: 298, r: 11 },
    ferse: { view: 'back', x: 85, y: 346, r: 8 },
    // face
    haare: { view: 'face', x: 100, y: 80, r: 18 },
    stirn: { view: 'face', x: 100, y: 118, r: 18 },
    schlaefe: { view: 'face', x: 154, y: 142, r: 12 },
    augenbraue: { view: 'face', x: 71, y: 136, r: 12 },
    auge: { view: 'face', x: 71, y: 158, r: 14 },
    ohr: { view: 'face', x: 166, y: 178, r: 14 },
    nase: { view: 'face', x: 100, y: 182, r: 14 },
    wange: { view: 'face', x: 136, y: 204, r: 15 },
    mund: { view: 'face', x: 100, y: 224, r: 14 },
    kinn: { view: 'face', x: 100, y: 254, r: 13 },
    kiefer: { view: 'face', x: 62, y: 228, r: 12 },
    // organs
    o_gehirn: { view: 'organs', x: 100, y: 29, r: 16 },
    o_schilddruese: { view: 'organs', x: 100, y: 62, r: 9 },
    o_lunge: { view: 'organs', x: 81, y: 104, r: 16 },
    o_herz: { view: 'organs', x: 107, y: 113, r: 12 },
    o_leber: { view: 'organs', x: 88, y: 140, r: 13 },
    o_gallenblase: { view: 'organs', x: 84, y: 151, r: 7 },
    o_magen: { view: 'organs', x: 121, y: 146, r: 11 },
    o_pankreas: { view: 'organs', x: 108, y: 160, r: 8 },
    o_niere: { view: 'organs', x: 76, y: 164, r: 9 },
    o_darm: { view: 'organs', x: 100, y: 184, r: 16 },
    o_blase: { view: 'organs', x: 100, y: 203, r: 9 }
  };

  function svg(view, zone, opts) {
    var z = ZONES[zone];
    var dots = (opts && opts.dots || []).map(function (id) {
      var d = ZONES[id];
      return d && d.view === view && id !== zone ? '<circle class="bd-dot" cx="' + d.x + '" cy="' + d.y + '" r="4"/>' : '';
    }).join('');
    var hi = z && z.view === view
      ? '<circle class="bd-hi" cx="' + z.x + '" cy="' + z.y + '" r="' + z.r + '"/><circle class="bd-hi-c" cx="' + z.x + '" cy="' + z.y + '" r="3"/>' : '';
    return '<svg viewBox="' + (view === 'organs' ? '42 4 116 210' : '0 0 200 360') + '" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
      (VIEWS[view] || VIEWS.front) + dots + hi + '</svg>';
  }

  var api = { svg: svg, zones: ZONES, views: Object.keys(VIEWS) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.WK_BODY = api;
})(this);
