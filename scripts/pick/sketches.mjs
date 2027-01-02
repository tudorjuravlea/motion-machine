// The drawn sketches of the picker (`mm pick`): three small frames for each format (how it opens, its typical moment, how it
// resolves) and for each other choice, as SVG text drawn in a brand's own colours and faces. Pure: the same brand gives the same text.
// A format whose material is its look (paper, clay, newsprint) keeps that material and takes the brand's accent; every other one is
// drawn wholly in the brand's roles. Vertical frames are 90 x 160 units, wide ones 160 x 90.

const channel = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
/** `a` with `k` of `b` mixed in, as a hex. */
export const mix = (a, b, k) => `#${[0, 1, 2].map((i) => Math.round(channel(a, i) * (1 - k) + channel(b, i) * k).toString(16).padStart(2, '0')).join('')}`;

const light = (h) => channel(h, 0) * 0.299 + channel(h, 1) * 0.587 + channel(h, 2) * 0.114;

/** The pens one sketch is drawn with: the brand's colours by name, and the small drawing tools. `c` holds six-digit hexes: canvas, ink, accent, accentInk. */
export function pens(c, { material = false, dark = false } = {}) {
  if (dark && light(c.canvas) < light(c.ink)) c = { ...c, canvas: c.ink, ink: c.canvas };   // a dark style stays dark in a brand whose own canvas is dark
  const K = material ? '#171614' : c.ink, W = material ? '#ffffff' : c.canvas, A = c.accent, AI = c.accentInk;
  const G = mix(W, K, 0.5), L = mix(W, K, 0.14), D = K, AL = mix(A, W, 0.35), AD = mix(A, '#000000', 0.25), AD2 = mix(A, '#000000', 0.42), room = material ? '#d5dbe0' : mix(W, K, 0.13);
  const KR = '#c9a77c', PW = '#f3efe6', NG = '#b9b5ab', Y = '#ffd83d';
  const R = (x, y, w, h, f = K, r = 0, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${e}/>`;
  const C = (x, y, r, f = K, e = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${e}/>`;
  const P = (d, s = K, w = 1.6, f = 'none', e = '') => `<path d="${d}" stroke="${s}" stroke-width="${w}" fill="${f}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;
  const T = (x, y, t, z = 9, f = K, a = 'middle', w = 700, face = 'display') => `<text x="${x}" y="${y}" font-size="${z}" fill="${f}" text-anchor="${a}" font-weight="${w}" class="f-${face}">${t}</text>`;
  const H = (x, y, t, z = 11, f = K, a = 'middle') => `<g transform="rotate(-5 ${x} ${y})">${T(x, y, t, z * 0.8, f, a, 700)}</g>`;   // a note by hand
  const B = (x, y, w, n = 2, f = L, h = 3) => Array.from({ length: n }, (_, i) => R(x, y + i * (h + 3), i === n - 1 && n > 1 ? w * 0.65 : w, h, f, 1)).join('');
  const Z = (t, s) => `<g transform="${t}">${s}</g>`;
  // a person: head and shoulders, centre x, top of the head y, scale
  const M = (x, y, s = 1, shirt = '#6f7d8c') => Z(`translate(${x} ${y}) scale(${s})`, `${P('M-27 62 C-27 40 -14 34 0 34 C14 34 27 40 27 62Z', '#2a2724', 1.4, shirt)}${R(-5, 24, 10, 13, '#e3b996')}<ellipse cx="0" cy="15" rx="12.5" ry="15.5" fill="#e9c3a1" stroke="#2a2724" stroke-width="1.4"/>${P('M-12.5 13 C-13 -5 13 -5 12.5 13 C6 4 -4 6 -12.5 13Z', '#2a2724', 1.2, '#3a302a')}${C(-4.5, 15, 1.1, '#2a2724')}${C(4.5, 15, 1.1, '#2a2724')}${P('M-4 22 Q0 25 4 22', '#2a2724', 1.2)}`);
  const bg = (f) => R(0, 0, 90, 160, f), wb = (f) => R(0, 0, 160, 90, f);
  const cap = (y, a, b, c2, f = W) => R(8, y - 9, 74, 13, f, 3) + T(45, y, `<tspan>${a} </tspan><tspan fill="${A}">${b}</tspan><tspan fill="${G}"> ${c2}</tspan>`, 8);
  const tick = (x, y, c2 = A) => P(`M${x} ${y}l3 3 6-7`, c2, 2), cross = (x, y) => P(`M${x} ${y - 3}l6 6m0-6l-6 6`, G, 2);
  const cur = (x, y) => P(`M${x} ${y}v12l3-3 3 6 2-1-3-6h4Z`, W, 1, K);
  const torn = (y, f, up) => P(`M0 ${y}${Array.from({ length: 15 }, (_, i) => `L${(i + 1) * 6} ${y + ((i * 7) % 5) - 2 + (i % 2 ? 2 : -2)}`).join('')}${up ? 'V0H0Z' : 'V160H0Z'}`, '#fff', 1.5, f);
  const sh = (s, dx = 2, dy = 3) => `<g style="filter:drop-shadow(${dx}px ${dy}px 0 rgba(0,0,0,.28))">${s}</g>`;
  const iso = (x, y, w, h, c1, c2, c3) => P(`M${x} ${y}l${w} ${w / 2}l${-w} ${w / 2}l${-w} ${-w / 2}Z`, K, 0.8, c1) + P(`M${x - w} ${y + w / 2}l${w} ${w / 2}v${h}l${-w} ${-w / 2}Z`, K, 0.8, c2) + P(`M${x + w} ${y + w / 2}l${-w} ${w / 2}v${h}l${w} ${-w / 2}Z`, K, 0.8, c3);
  return { K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur };
}

/** The formats' sketches, by format name: `material` ones keep their paper or clay, `dark` ones stay dark in every brand. One with no shipped format is simply not shown. */
export const FORMAT_SKETCHES = {
  'split-board': { title: "Split board", line: "A whiteboard drops in above the speaker. Every line is drawn on the word that names it.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(room)+M(45,48,1.5)+T(45,22,'Why people',10)+T(45,34,'leave',10),
 bg(room)+M(45,92,1.1)+R(0,0,90,80,W)+P('M16 62V20M16 62H76',K,1.6)+P('M18 24C34 26 40 50 72 56',A,2.4)+R(0,78,90,13,K)+T(45,87.5,`they lose <tspan fill="${AL}">trust</tspan>`,8,W),
 bg(room)+M(45,92,1.1)+R(0,0,90,80,W)+P('M16 62V20M16 62H76',K,1.6)+P('M18 24C34 26 40 50 72 56',G,1.6)+C(58,50,13,'none',`stroke="${A}" stroke-width="2.4"`)+H(55,28,'day 3',15,A)+R(0,78,90,13,K)+T(45,87.5,`by <tspan fill="${AL}">day three</tspan>`,8,W),
  ] },
  'question-cards': { dark: true, title: "Question and answer cards", line: "Two people ask and answer in quick cuts. Every claim is followed by a light card with the proof.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(D)+T(45,16,'Is it worth it?',8.5,W)+R(6,26,78,104,room)+M(45,52,1.25)+T(45,146,'Does it really work?',7.5,W),
 bg(D)+T(45,16,'Is it worth it?',8.5,W)+R(6,26,78,104,'#e7d9cc')+M(45,52,1.25,A)+T(45,146,'Here is the number.',7.5,W),
 bg(D)+T(45,16,'Is it worth it?',8.5,W)+sh(R(10,36,70,84,W,4))+T(45,78,'4.6',28,A)+B(22,90,46,2)+T(45,146,'Source on the card',7.5,W),
  ] },
  'freeze-draw': { title: "Freeze and draw", line: "The picture stops on the key word. A ring, a line and a label appear around the face.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(room)+M(45,50,1.5)+cap(146,'look at','this',''),
 bg(room)+M(45,50,1.5,'#7e848b')+`<ellipse cx="45" cy="74" rx="29" ry="33" fill="none" stroke="${A}" stroke-width="2.6"/>`,
 bg(room)+M(45,50,1.5,'#7e848b')+`<ellipse cx="45" cy="74" rx="29" ry="33" fill="none" stroke="${A}" stroke-width="2.6"/>`+P('M63 47L72 30',K,2)+H(45,26,'no eye contact',14),
  ] },
  'paper-collage': { title: "Paper collage", line: "Cut-out paper on warm paper. Every scene tears open in a different way.", wide: false, material: true, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(PW)+sh(Z('rotate(-4 45 70)',R(14,38,62,58,KR)))+sh(Z('rotate(3 45 70)',R(22,48,46,32,W)))+T(45,68,'One plan',10)+R(30,42,30,8,'#e8dcae',0,'opacity=".9"'),
 bg(A)+P('M8 78L22 60 34 66 46 48 60 58 82 50 78 78 84 98 64 104 50 116 36 104 14 108Z',W,3,PW)+C(45,82,13,KR)+P('M39 82l5 5 9-11',K,2.5),
 bg(PW)+torn(112,A)+sh(Z('rotate(-5 30 60)',R(12,34,36,44,W)))+sh(Z('rotate(4 60 80)',R(42,58,36,44,KR)))+P('M30 84C40 104 50 108 60 106',K,1.6,'none','stroke-dasharray="3 3"')+Z('rotate(-9 45 136)',R(22,126,46,18,W)+T(45,139,'DONE',11,A)),
  ] },
  'paper-build': { title: "Self-assembling paper scene", line: "An empty stage builds itself from flat paper pieces. The main object arrives last.", wide: false, material: true, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg('#dfe7ea')+sh(torn(118,KR)),
 bg('#dfe7ea')+sh(P('M0 100L22 62 42 96 60 54 90 100V160H0Z',W,1.5,NG))+sh(torn(118,KR))+sh(R(-8,84,24,38,PW))+sh(C(72,28,9,W)),
 bg('#dfe7ea')+sh(P('M0 100L22 62 42 96 60 54 90 100V160H0Z',W,1.5,NG))+sh(torn(118,KR))+sh(R(6,88,20,36,PW))+sh(C(72,28,9,W))+sh(R(34,74,28,50,A)+P('M30 76L48 58 66 76Z',W,1,W))+R(43,106,10,18,K),
  ] },
  'ladder': { title: "Escalation ladder", line: "One marker grows: day 1, day 30, day 365. One spoken line for each step.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(W)+T(45,64,'What if you',10.5)+T(45,78,'walked',15,A)+T(45,92,'every day?',10.5),
 bg(W)+T(10,34,'Day 1',17,K,'start')+R(10,48,70,62,L)+P('M30 100l9-24 10 10 8-18',K,2)+[0,1,2,3,4].map(i=>R(10+i*15,124,11,i?3:8,i?L:A)).join(''),
 bg(W)+T(8,44,'Day',22,K,'start')+T(8,72,'365',36,A,'start')+R(10,84,70,36,L)+P('M18 114l14-12 12 6 24-20',A,3)+[0,1,2,3,4].map(i=>R(10+i*15,138-i*3,11,4+i*3,A)).join(''),
  ] },
  'plain-talk': { title: "Plain talk", line: "A person to camera, cut tight and captioned, with a tile or film cut in.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(room)+M(45,50,1.5)+cap(140,'say it','once',''),bg(room)+R(0,0,90,64,W)+T(45,36,'3 steps',15,A)+M(45,78,1.2)+cap(146,'in','three','steps'),bg(L)+R(8,40,74,80,A)+T(45,86,'Film',14,AI),
  ] },
  'page-turn': { title: "Page turn", line: "Short lines, each word arriving as it is said. Then the page turns over into the opposite colours.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(W)+T(10,70,'We write',13,K,'start')+T(10,86,'it <tspan fill="'+G+'">down.</tspan>',13,K,'start'),bg(L)+P('M20 8L70 26V134L20 152Z',K,1.4,W)+P('M70 26L78 24V136L70 134Z',K,1,D),bg(D)+T(10,70,'Then we',13,W,'start')+T(10,86,'forget.',13,AL,'start'),
  ] },
  'night-pitch': { dark: true, title: "Night pitch", line: "A dark sales film. Headlines land on the voice, scenes melt through blur.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(D)+T(45,78,'Too slow?',15,W),bg(D)+tick(14,54)+T(28,57,'Fast',11,W,'start')+tick(14,78)+T(28,81,'Simple',11,W,'start')+cross(14,102)+T(28,105,'Fees',11,G,'start'),bg(D)+T(45,78,'€29',30,AL)+R(18,96,54,16,A,8)+T(45,107,'Start now',8,AI),
  ] },
  'word-cut': { title: "Word cut", line: "One or two words a cut, light and dark swapping, faster and faster.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(W)+T(45,84,'Less',17),bg(D)+T(45,84,'noise',17,W),bg(W)+T(45,84,'M o r e',15,A),
  ] },
  'talk-pitch': { title: "Talk pitch", line: "A sales script to camera, wide and tall from the same content.", wide: true, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
wb(W)+R(98,0,62,90,room)+M(129,22,1.1)+T(8,28,'Never late again',11,K,'start')+tick(8,46)+B(22,44,50,1)+tick(8,62)+B(22,60,42,1),wb(room)+M(80,20,1.2)+R(20,66,120,16,W,3)+T(80,77,'The same talk, in one hour',8),wb(W)+R(98,0,62,90,room)+M(129,22,1.1)+T(8,52,'€49',30,A,'start'),
  ] },
  'call-clip': { title: "Call clip", line: "A wide call stays whole in the middle, one headline above, captions below.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(W)+T(45,28,'Ask for help',12)+P('M22 33Q45 37 68 32',A,2)+R(0,48,90,52,room)+M(26,58,.62)+M(64,58,.62,A)+cap(120,'that','was','the'),bg(W)+T(45,28,'Ask for help',12)+P('M22 33Q45 37 68 32',A,2)+R(0,48,90,52,room)+M(45,56,.7)+T(45,122,'best <tspan fill="'+A+'" dy="-3">day</tspan>',12),bg(W)+T(45,28,'Ask for help',12)+P('M22 33Q45 37 68 32',A,2)+R(0,48,90,52,room)+M(26,58,.62)+M(64,58,.62,A)+T(45,130,'Full talk in bio',8,G),
  ] },
  'printed-page': { title: "Printed page", line: "Black type on paper. Each word appears in one frame, exactly when it is said.", wide: false, material: true, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(PW)+T(10,76,'Nobody',15,K,'start'),bg(PW)+T(10,76,'Nobody',15,K,'start')+T(10,94,'reads <tspan font-weight="900" fill="'+A+'">it.</tspan>',15,K,'start'),bg(NG)+T(10,84,'So cut it.',15,K,'start'),
  ] },
  'numbered-steps': { title: "Numbered steps", line: "A giant number shrinks to its corner, then the step is shown. The setting keeps changing.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(W)+T(45,116,'2',110,A),bg(room)+T(14,30,'2',24,A)+M(50,54,1.3)+T(45,150,'Write one line',9),bg('#e7d9cc')+T(14,30,'2',24,A)+R(18,50,54,70,W)+B(26,62,38,5),
  ] },
  'beat-grid': { title: "Grid on the beat", line: "Six columns. Every length is a musical note value. One thing breaks the grid on purpose.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(W)+[0,1,2,3,4,5].map(i=>R(8+i*12.5,0,10,160,'#f0efea')).join('')+R(8,20,35,50)+R(45.5,74,35,40,L),bg(W)+[0,1,2,3,4,5].map(i=>R(8+i*12.5,0,10,160,'#f0efea')).join('')+R(8,20,72.5,60,room)+M(45,24,.88)+R(8,86,22.5,30,A)+B(33,90,46,3),bg(W)+[0,1,2,3,4,5].map(i=>R(8+i*12.5,0,10,160,'#f0efea')).join('')+R(8,20,22.5,90)+Z('rotate(-14 55 70)',C(56,72,24,A)),
  ] },
  'live-chart': { title: "Chart drawn as you speak", line: "A pencil draws the chart. Each mark lands on its word, with the source written under it.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(W)+P('M14 110V40M14 110H80',K,1.8)+B(14,124,60,1),bg(W)+P('M14 110V40M14 110H80',K,1.8)+R(22,84,12,26,L)+R(42,66,12,44,A)+P('M54 66l12-16 5 4-13 15z',K,1.2,Y)+B(14,124,60,1),bg(W)+P('M14 110V40M14 110H80',K,1.8)+R(22,84,12,26,L)+R(42,66,12,44,L)+R(62,46,12,64,A)+H(58,38,'×3',18,A)+T(14,130,'Source: own data',6.5,G,'start',500),
  ] },
  'engravings': { title: "Engravings", line: "Old-style illustrations for the few lines that matter. One dashed thread runs through the film.", wide: false, material: true, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(PW)+C(45,70,24,'none',`stroke="${K}" stroke-width="1.4"`)+Array.from({length:9},(_,i)=>P(`M${26+i*1.5} ${54+i*4}h${38-i*3}`,K,.7)).join('')+P('M0 130Q45 110 90 128',A,1.8,'none','stroke-dasharray="4 4"'),bg(room)+M(45,50,1.5)+P('M0 128Q20 140 90 118',A,1.8,'none','stroke-dasharray="4 4"'),bg(PW)+P('M20 110V66l25-20 25 20v44Z',K,1.4)+Array.from({length:8},(_,i)=>P(`M22 ${72+i*5}h46`,K,.6)).join('')+P('M0 118Q45 124 45 110',A,1.8,'none','stroke-dasharray="4 4"'),
  ] },
  'room-words': { title: "Words set in the room", line: "Large see-through words stand in the space around the speaker, partly behind them.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(room)+T(45,56,'QUIET',27,W)+M(45,44,1.6),bg(room)+Z('rotate(-90 18 100)',T(18,104,'LOUDER',20,A))+M(54,50,1.45)+T(58,30,'and then',8),bg(room)+M(45,50,1.5)+T(45,150,'NOW',32,W),
  ] },
  'redrawn-room': { title: "Redrawn room", line: "The speaker is real. The room behind becomes a wobbling line drawing with big drawn words.", wide: false, material: true, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(W)+P('M8 20H40V58H8ZM24 20V58M8 38H40M54 90H86V104H54M60 104V130',K,1.5)+M(45,54,1.4),bg(W)+P('M8 20H40V58H8ZM24 20V58M8 38H40M54 90H86V104H54',K,1.5)+M(45,54,1.4)+H(64,38,'coffee!',20,A),bg(W)+P('M9 21H41V59H7ZM24 20V59M8 39H41',K,1.5)+M(45,54,1.4)+H(66,32,'done',20,A)+P('M58 40q10 6 18 0',A,2),
  ] },
  'cursor-story': { title: "The cursor tells it", line: "No voice. White cards with few words alternate with the app, and a cursor does the work.", wide: true, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
wb(W)+T(80,50,'Finish reports faster',12),wb(D)+Z('skewY(-3) translate(0 6)',R(24,10,112,66,W,4)+R(32,20,40,6,L)+B(32,34,70,4)+R(96,56,30,12,A,3))+cur(112,62),wb(W)+R(14,14,60,62,L,3)+R(86,14,60,62,W,3,`stroke="${A}" stroke-width="2"`)+tick(108,44),
  ] },
  'held-question': { title: "Question held at the top", line: "A big question stays all film. A small tag changes with each step.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(W)+T(8,24,'Why does ice',10.5,K,'start')+T(8,37,'float?',10.5,K,'start')+R(8,46,34,12,A,6)+T(25,55,'Step 1',7,AI)+P('M18 110h54v34H18Z',K,1.5,'#cfe6f2')+R(34,98,18,18,W,2,'stroke="currentColor" stroke-width="1.4"'),bg(W)+T(8,24,'Why does ice',10.5,K,'start')+T(8,37,'float?',10.5,K,'start')+R(8,46,34,12,A,6)+T(25,55,'Step 2',7,AI)+[0,1,2].flatMap(i=>[0,1,2].map(j=>C(25+i*20,86+j*20,5,i==1&&j==1?W:'#9cc9de','stroke="currentColor"'))).join(''),bg(W)+T(8,24,'Why does ice',10.5,K,'start')+T(8,37,'float?',10.5,K,'start')+R(8,46,44,12,K,6)+T(30,55,'Because',7,W)+P('M18 110h54v34H18Z',K,1.5,'#cfe6f2')+R(34,98,18,18,W,2,'stroke="currentColor" stroke-width="1.4"')+H(45,90,'more space',14,A),
  ] },
  'flat-lay': { title: "Flat lay, unwrap", line: "Seen from above. Everything laid out, then each item opened with one short line.", wide: false, material: true, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg('#e7d9cc')+[0,1,2].flatMap(i=>[0,1].map(j=>R(12+j*36,24+i*40,30,32,i==1&&j?A:W,3,'stroke="#141414" stroke-width="1.2"'))).join(''),bg('#e7d9cc')+P('M16 50H74V116H16ZM16 50L45 84 74 50M16 116L38 80M74 116L52 80',K,1.4,W)+C(45,82,5,A),bg('#e7d9cc')+C(45,78,24,A,'stroke="#141414" stroke-width="1.4"')+C(45,78,9,W)+T(45,140,'The good tape',9),
  ] },
  'show-the-edit': { dark: true, title: "Show the edit", line: "The spoken words appear with sound bars under them. The filler word is struck out as the sound cuts.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(D)+T(10,66,'So um we',13,W,'start')+[...Array(14)].map((_,i)=>R(10+i*5,100-(i*37%22),3,(i*37%22)*2+4,G)).join(''),bg(D)+T(10,66,`So <tspan fill="${AL}">um</tspan> we`,13,W,'start')+P('M26 62H47',A,2.6)+[...Array(14)].map((_,i)=>R(10+i*5,100-(i*37%22),3,(i*37%22)*2+4,i>3&&i<8?A:G)).join(''),bg(D)+T(10,66,'So we',13,W,'start')+[...Array(10)].map((_,i)=>R(10+i*5,100-(i*37%22),3,(i*37%22)*2+4,W)).join(''),
  ] },
  'terminal': { dark: true, title: "Terminal", line: "A dark command window. Typed lines end in a tick, then one large plain word.", wide: true, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
wb('#e9e8e3')+R(20,14,120,62,D,4)+C(28,21,1.6,G)+C(34,21,1.6,G)+T(28,40,'› build_',8,W,'start',500,'mono'),wb('#e9e8e3')+R(20,14,120,62,D,4)+T(28,34,'› build',7,W,'start',500,'mono')+[0,1,2].map(i=>B(28,42+i*10,60,1,'#4a4b52')+tick(118,44+i*10)).join(''),wb(D)+T(80,56,'Shipped.',26,W),
  ] },
  'one-canvas': { title: "One canvas, one camera", line: "One huge board holds all the real screens. A camera travels across it.", wide: true, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
wb(L)+R(-20,-10,120,90,W,4)+B(10,14,70,3)+R(10,44,50,18,A,3),wb(L)+R(-60,10,80,66,W,3)+R(44,16,72,56,W,3)+B(52,26,50,3)+R(138,10,60,66,W,3)+P('M20 44H44M116 44H138',A,2),wb(L)+[0,1,2].flatMap(i=>[0,1].map(j=>R(14+i*46,12+j*36,40,28,i==2&&j?A:W,2))).join('')+P('M54 26H60M100 26H106M126 40V48',K,1.4),
  ] },
  'talking-object': { title: "Talking object", line: "A thing gets a face and tells its own story: I am this, so this happens to you.", wide: false, material: true, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg('#cfe6f2')+P('M28 60h34l-4 62H32Z',K,1.5,A)+C(39,84,2.4,W)+C(51,84,2.4,W)+P('M40 96q5 5 10 0',W,2),bg('#cfe6f2')+P('M28 60h34l-4 62H32Z',K,1.5,A)+P('M35 80l7 3M55 80l-7 3M40 100q5-5 10 0',W,2)+P('M16 24h48v22H40l-8 8v-8H16Z',K,1.2,W)+T(40,39,'I get cold',8),bg('#e7d9cc')+P('M28 60h34l-4 62H32Z',K,1.5,A)+C(39,84,2.4,W)+C(51,84,2.4,W)+P('M38 94q7 9 14 0Z',W,2,W)+P('M36 50q4-6 0-12M48 50q4-6 0-12',K,1.5),
  ] },
  'quiet-editorial': { title: "Quiet editorial", line: "Calm paper, one large serif headline, one small working object. Very little moves.", wide: false, material: true, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg('#f6f4ef')+T(10,44,'Planning',6.5,G,'start',500)+T(10,62,'A calmer',14,K,'start',400,'serif')+T(10,78,'week',14,K,'start',400,'serif'),bg('#f6f4ef')+T(10,44,'Planning',6.5,G,'start',500)+T(10,62,'A calmer',14,K,'start',400,'serif')+T(10,78,'week',14,K,'start',400,'serif')+R(10,94,70,44,W,3,`stroke="${NG}"`)+B(24,104,46,1)+B(24,116,40,1)+C(17,106,2.6,A)+C(17,118,2.6,L),bg('#f6f4ef')+T(10,44,'Friday',6.5,G,'start',500)+T(10,62,'All done',14,K,'start',400,'serif')+R(10,94,70,44,W,3,`stroke="${NG}"`)+C(17,106,2.6,A)+C(17,118,2.6,A)+B(24,104,46,1)+B(24,116,40,1),
  ] },
  'marker-article': { title: "Marker on an article", line: "A printed article. A muted marker is drawn behind the phrases that matter.", wide: false, material: true, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(NG)+R(10,18,70,124,W)+T(16,36,'News',6,G,'start')+T(16,50,'Rents rise',12,K,'start',700,'serif')+T(16,63,'again',12,K,'start',700,'serif')+B(16,76,56,7),bg(NG)+R(10,18,70,124,W)+R(15,81,50,5,mix(A, '#ffffff', 0.66))+T(16,36,'News',6,G,'start')+T(16,50,'Rents rise',12,K,'start',700,'serif')+T(16,63,'again',12,K,'start',700,'serif')+B(16,76,56,7,'#9d9b94'),bg(NG)+Z('translate(-18 -40) scale(1.5)',R(10,18,70,124,W)+R(15,81,50,5,mix(A, '#ffffff', 0.66))+R(15,93,56,5,mix(A, '#ffffff', 0.66))+B(16,76,56,7,'#6b6a65')+T(16,63,'again',12,K,'start',700,'serif')),
  ] },
  'torn-explainer': { title: "Torn-paper explainer", line: "One scene for each spoken line. Words arrive in an empty strip of paper at the top.", wide: false, material: true, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(PW)+P('M30 70L42 62 58 72 62 90 46 98 32 88Z',W,3,A),bg(A)+torn(34,PW,1)+T(45,22,'Bees can <tspan fill="'+G+'">count</tspan>',9)+sh(`<ellipse cx="45" cy="92" rx="22" ry="14" fill="${KR}"/>`)+P('M36 80V104M46 78V106M56 81V103',K,3),bg('#b7cbb5')+torn(34,PW,1)+T(45,22,'up to <tspan fill="'+A+'">four</tspan>',9)+[0,1,2,3].map(i=>sh(C(28+(i%2)*34,76+(i>>1)*34,12,i==3?A:W))).join(''),
  ] },
  'collage-explainer': { title: "Collage explainer", line: "Photo cut-outs with rough white edges on flat colour, with marker rings and arrows.", wide: false, material: true, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(Y)+P('M22 130L26 70 36 46 56 44 66 70 70 130Z',W,4,NG)+[...Array(24)].map((_,i)=>C(32+(i%5)*7,60+(i/5|0)*12,1.5,G)).join('')+T(45,28,'1969',18),bg(A)+C(45,86,32,NG,'stroke="#fff" stroke-width="4"')+[...Array(30)].map((_,i)=>C(26+(i%6)*8,68+(i/6|0)*9,1.6,G)).join('')+P('M18 52Q6 84 22 116',K,2.6)+H(45,34,'this big',17,W),bg('#cfe6f2')+R(10,40,48,10,K)+R(10,56,60,10,K)+R(10,72,32,10,K)+P('M56 120C70 112 72 96 66 88m0 0l-5 7m5-7l7 5',A,2.8),
  ] },
  'paper-documentary': { title: "Paper documentary", line: "A black-and-white newsprint world with exactly one colour, on one object per scene.", wide: false, material: true, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg('#8d8a83')+P('M0 100L14 60H30V90L44 44H62V96L74 70H90V160H0Z','#eee',1.5,'#4a4843')+R(48,60,9,9,A),bg('#b5b1a8')+sh(P('M20 130V74l25-24 25 24v56Z','#eee',2,'#5c5952'))+sh(Z('rotate(-4 45 110)',R(18,100,54,16,A)+T(45,112,'1 in 4',10,AI))),bg('#5c5952')+sh(C(45,78,28,'#cfcbc1'))+P('M45 78V58M45 78l14 8',A,3.4),
  ] },
  'clay-set': { title: "Clay set", line: "Everything is modelled in clay with finger marks, moving in small steps.", wide: false, material: true, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg('#f0cdb8')+`<ellipse cx="45" cy="128" rx="30" ry="6" fill="#d5a98e"/>`+P('M22 120C16 92 30 70 46 72 64 72 74 96 68 120 60 130 30 130 22 120Z',AD,1,A)+P('M32 92q5-4 9 0M50 104q5-4 9 0M36 112q4-3 8 0','#ff9a78',2),bg('#f0cdb8')+P('M24 122C20 108 34 104 45 106 58 104 72 110 66 122Z',AD,1,A)+P('M45 106C44 90 46 76 45 62','#4c7a45',5)+`<ellipse cx="55" cy="80" rx="11" ry="6" fill="#6da264" transform="rotate(-24 55 80)"/>`,bg('#f0cdb8')+P('M24 122C20 108 34 104 45 106 58 104 72 110 66 122Z',AD,1,A)+P('M45 106V66','#4c7a45',5)+[0,72,144,216,288].map(a=>Z(`rotate(${a} 45 56)`,`<ellipse cx="45" cy="42" rx="8" ry="12" fill="#fff" stroke="#d9c9bd"/>`)).join('')+C(45,56,7,Y),
  ] },
  'song-clock': { dark: true, title: "A song as the clock", line: "One original song. The lyric is on screen, and cuts fall on the song’s own breaks.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(D)+M(45,40,1.6,A)+T(45,146,'Wake up earlier',9,W),bg(A)+T(45,76,'one',26,AI)+T(45,104,'more',26,AI),bg(D)+[...Array(9)].map((_,i)=>R(9+i*8.5,90-(i*29%40),5,(i*29%40)*1.4+8,i%3?G:A)).join('')+T(45,146,'and I’m home',9,W),
  ] },
  'isometric-machine': { title: "Isometric machine", line: "A real machine seen from the corner, whose moving parts explain the idea. Back on the menu by your call.", wide: true, material: true, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
wb(W)+iso(80,30,34,18,'#f2f1ed','#cfcdc6','#aeaca4'),wb(W)+iso(80,34,34,18,'#f2f1ed','#cfcdc6','#aeaca4')+iso(80,18,14,16,'#f2f1ed','#cfcdc6','#aeaca4')+iso(52,44,8,8,A,AD,AD2),wb(W)+iso(80,34,34,18,'#f2f1ed','#cfcdc6','#aeaca4')+iso(80,10,14,24,'#f2f1ed','#cfcdc6','#aeaca4')+iso(108,44,8,8,A,AD,AD2)+P('M56 60Q80 78 106 62',A,1.6,'none','stroke-dasharray="3 3"'),
  ] },
  'news-desk': { title: "News desk", line: "A short sting, a picture with a headline bar and a ticker, the page that says it, one figure.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
bg(W)+R(14,62,62,3,A)+R(6,68,78,24,A)+T(45,84,'TOWN DESK',11,AI)+R(20,95,62,3,K),
  bg(room)+R(8,8,30,9,A)+T(23,14.5,'DESK',6,AI)+P('M16 62L45 44 74 62Z',K,1.2,W)+R(20,62,50,34,W)+[25,37,49,61].map(x=>R(x,66,4,30,L)).join('')+R(8,104,28,8,A)+T(22,110,'LATE HOURS',4,AI)+R(8,112,76,18,W)+R(8,112,2.5,18,A)+T(14,124,'Open until ten',8,K,'start')+R(8,130,48,8,K)+R(0,146,90,14,K)+R(0,146,28,14,L)+T(14,155.5,'LATEST',5,K),
  bg(L)+R(8,8,30,9,A)+T(23,14.5,'DESK',6,AI)+R(9,26,72,104,W)+B(17,36,56,3)+T(17,68,'Notice',10,K,'start')+R(15,80,60,10,AL)+T(17,88,'From next month',6.5,K,'start')+B(17,100,56,3)+R(0,146,90,14,K)+R(0,146,28,14,W)+T(14,155.5,'LATEST',5,K),
  ] },
  'game-run': { title: "Game run", line: "A story as a side-view game: a pixel hero hops from step to step, with hearts, a score and a bar on top.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const hud = (n) => T(8,13,'LEVEL '+n,6.5,K,'start')+[0,1,2].map(i=>R(43+i*7,8,5,5,A)).join('')+T(82,13,(n-1)+'00',7,K,'end')+R(8,18,74,3,L)+R(8,18,n*18,3,A);
    const hero = (x,y) => R(x+10,y-3,4,3,K)+R(x,y,24,22,K)+R(x+2,y+2,20,18,A)+R(x+6,y+6,4,7,W)+R(x+15,y+6,4,7,W)+R(x+8,y+9,2,4,K)+R(x+17,y+9,2,4,K)+R(x+4,y+22,5,6,K)+R(x+15,y+22,5,6,K);
    const world = R(0,132,90,28,D)+R(0,132,90,3,G);
    return [
      bg(W)+hud(1)+T(45,46,'Beat the',13)+T(45,60,'backlog',13)+T(45,80,'Press start',7)+hero(33,104)+world,
      bg(W)+hud(2)+R(10,108,70,24,K)+R(12,110,66,20,W)+R(12,110,66,3,A)+T(45,125,'One small thing',7)+hero(33,80)+C(68,70,6,A,'stroke="'+K+'" stroke-width="2"')+world,
      bg(W)+hud(3)+R(34,74,2,58,K)+R(36,78,46,22,A)+T(59,92,'Ship it',8,AI)+hero(5,104)+world,
    ];
  } },
  'phone-screens': { title: "Phone screens", line: "A phone's own screens taught step by step: a tap ring lands, the screen moves on, a card names the step.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const card = (a, b) => R(8,8,74,26,W)+T(12,18,a,5,K,'start')+T(12,28,b,7.5,K,'start');
    const phone = (screen) => R(20,42,50,108,K)+R(23,45,44,102,screen)+R(38,48,14,4,K);
    const rows = (hi) => [0,1,2,3,4].map(i=>R(26,60+i*12,38,9,i===hi?L:W)+R(28,62+i*12,5,5,i===hi?A:G)+R(36,63+i*12,18,3,G)).join('');
    const grid = [0,1,2,3].map(r=>[0,1,2,3].map(c=>R(27+c*9.5,56+r*12,7,7,r===1&&c===2?A:L)).join('')).join('');
    return [
      bg(room)+card('Step 1','Open Settings')+phone(W)+rows(1)+C(45,65,5,'none','stroke="'+A+'" stroke-width="1.5"'),
      bg(room)+card('Step 2','Switch on alerts')+phone(W)+[0,1,2].map(i=>R(26,60+i*12,38,9,W)+R(54,61+i*12,9,6,i===0?A:G)+C(i===0?60:57,64+i*12,2.5,W)).join(''),
      bg(room)+card('Done','In the dock')+phone(D)+grid+R(25,134,40,10,G)+R(55,135.5,7,7,A)+C(62,135,2.5,K),
    ];
  } },
  'colour-blocks': { title: "Colour blocks", line: "The speaker in black and white before hard blocks of your colours, one giant word behind the head.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const base = (n) => R(0,118,90,42,W)+R(8,122,74,1.4,K)+T(9,146,n,18,K,'start')+B(40,132,40,2);
    const him = Z('translate(45 58)','')+`<g style="filter:grayscale(1)">${M(45,56,1.05)}</g>`;
    return [bg(D)+R(0,0,45,118,A)+T(45,50,'FOCUS',22,W)+him+base('01'), bg(D)+C(45,72,34,A)+T(45,50,'BUILD',22,W)+him+base('02'), bg(D)+R(56,0,34,118,A)+T(45,50,'START',22,W)+him+base('03')];
  } },
  'paper-diorama': { title: "Paper landscape", line: "The speaker is a paper cut-out among paper hills. The big word drops in on letter tiles.", wide: false, material: true, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const hills = sh(C(45,190,95,PW))+sh(C(70,205,95,A)), front = sh(P('M0 138C30 128 60 128 90 138V160H0Z','none',0,W));
    const word = (w) => [...w].map((c,i)=>sh(Z(`rotate(${i%2?5:-5} ${14+i*15.5} 42)`,R(7+i*15.5,34,15,17,[A,K,W][i%3])+T(14.5+i*15.5,47,c,12,[AI,W,K][i%3])),1,1)).join('');
    return [bg(KR)+C(72,18,8,A)+hills+M(45,56,1.25)+front, bg(KR)+C(72,18,8,A)+hills+word('Plan!')+M(45,56,1.25)+front, bg(NG)+[20,45,70].map(x=>sh(C(x,14,12,W))).join('')+hills+word('Again')+M(45,56,1.25)+front];
  } },
  'metal-words': { dark: true, title: "Metal words", line: "Your own room, a fine lit dial round the head, and words that look like brushed metal.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const dial = (r) => C(45,72,r,'none',`stroke="${A}" stroke-width="0.8"`)+C(45,72,r+4,'none',`stroke="${G}" stroke-width="2" stroke-dasharray="0.6 3"`);
    const metal = (w) => T(45,50,w,20,G)+T(45,49.2,w,20,W);
    return [bg(D)+R(0,70,90,90,mix(D,W,0.2))+dial(34)+M(45,52,1.35), bg(D)+R(0,70,90,90,mix(D,W,0.2))+dial(34)+metal('FOCUS')+M(45,52,1.35), bg(D)+R(0,70,90,90,mix(D,W,0.2))+dial(40)+metal('AGAIN')+M(45,52,1.35)+T(45,150,'every single day',8,W)];
  } },
  'light-ribbon': { dark: true, title: "Ribbon of light", line: "The speaker in the dark before ribs of light, with a glowing ribbon running round them.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const ribs = Array.from({length:12},(_,i)=>R(i*7.5+1,0,5,130,mix(D,A,0.12+0.4*(1-Math.abs(i-5.5)/6)))).join('');
    const rib = (d) => P(d,mix(D,A,0.6),4)+P(d,W,1);
    return [bg(D)+ribs+M(45,52,1.35,D)+rib('M6 110C6 98 84 98 84 110'), bg(D)+ribs+rib('M0 40C30 80 60 20 90 60')+M(45,52,1.35,D)+rib('M6 110C6 122 84 122 84 110')+T(45,150,'one calm line',8,W), bg(D)+ribs+[26,34,42].map(r=>C(45,74,r,'none',`stroke="${W}" stroke-width="0.8"`)).join('')+M(45,52,1.35,D)+T(45,150,'and it spreads',8,W)];
  } },
  'torn-portrait': { title: "Torn portrait", line: "The speaker, cut from paper, stuck on one torn coloured sheet taped to the page.", wide: false, material: true, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const page = (f,y) => bg(PW)+sh(P(`M8 ${y}${Array.from({length:12},(_,i)=>`l${6.2} ${i%2?1.6:-1.6}`).join('')}V140H8Z`,W,1,f))+Z(`rotate(-38 12 ${y})`,R(4,y-3,16,7,W))+Z(`rotate(38 80 ${y})`,R(72,y-3,16,7,W));
    const foot = torn(136,A)+torn(142,PW);
    return [page(AL,16)+T(45,46,'Focus',20)+M(45,52,1.35)+foot, page(A,16)+T(45,46,'Build',20,AI)+M(45,52,1.35)+foot+T(45,155,'one small thing',7), page(NG,44)+T(45,40,'Again',20)+M(45,52,1.35)+foot+T(45,155,'then do it again',7)];
  } },
  'neon-band': { dark: true, title: "Lit band", line: "One word runs behind the head like a sign round a building, in a room that is almost dark.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const f = (x,w) => bg(D)+R(0,64,90,96,mix(D,W,0.08))+T(x,52,w+'  '+w+'  '+w,24,A,'start')+M(45,50,1.35,mix(D,W,0.25));
    return [f(-20,'FOCUS'), f(-46,'FOCUS')+T(45,150,'one thing only',8,W), f(-30,'AGAIN')+R(14,128,62,15,A,2)+T(45,139,'Try it today',9,AI)];
  } },
  'photo-notes': { title: "Photo and notes", line: "The film of you is a photograph on a page. What you say is set beside it in three voices.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const ph = (x,y,w,h,a) => sh(Z(`rotate(${a} ${x+w/2} ${y+h/2})`,R(x,y,w,h,room,4)+M(x+w/2,y+h*0.24,h/84,'#8a4b3c')));
    return [bg(W)+ph(8,14,74,56,-3)+T(9,92,'Start with',11,K,'start')+T(9,106,'one thing',11,A,'start'), bg(W)+ph(48,44,34,64,3)+T(7,62,'before',7,G,'start',500)+T(7,76,'Ask',12,K,'start')+T(7,90,'people',12,A,'start'), bg(W)+T(9,88,'Simple',21,A,'start')];
  } },
  'colour-studio': { dark: true, title: "Lit studio", line: "The room becomes a studio wall lit in your accent, with one large word behind the head.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const wall = bg(D)+C(45,46,58,mix(D,A,0.35))+C(45,44,44,mix(D,A,0.55))+C(45,42,28,mix(D,A,0.75)), foot = R(0,128,90,32,D);
    return [wall+T(45,50,'Focus',22,W)+M(45,52,1.35)+foot, wall+R(24,38,42,86,'none',7,`stroke="${W}" stroke-width="1.2"`)+M(45,52,1.35)+foot+T(45,148,'on a screen',8,W), wall+P('M0 30L14 24 32 44 44 38 64 78 90 104',W,1.6)+M(45,52,1.35)+foot+T(45,148,'and it falls',8,W)];
  } },
  'stage-dial': { dark: true, title: "Stage and dial", line: "The room goes dark over the head. Polished words and a dial that fills as the point is made.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const arc = (k) => P('M12 66A36 36 0 0 1 78 66',G,2.4)+P(k,A,2.4), st = bg(D)+R(10,80,70,80,mix(D,W,0.14));
    return [st+arc('M12 66A36 36 0 0 1 22 40')+M(45,58,1.2), st+arc('M12 66A36 36 0 0 1 62 34')+T(45,56,'PLAN',19,A)+M(45,58,1.2), bg(D)+T(45,78,'ONE THING',14,A)+T(45,94,'DONE WELL',14,A)];
  } },
  'print-posters': { title: "Printed posters", line: "Every thought is another old poster behind the speaker: rings, rays, stripes, dots.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const word = (w) => T(46.4,53.4,w,20,A)+T(45,52,w,20,W), him = M(45,54,1.35)+R(0,134,90,26,W);
    const rays = Array.from({length:12},(_,i)=>{const a=i*Math.PI/6,b=a+Math.PI/12;return P(`M45 74L${(45+130*Math.cos(a)).toFixed(1)} ${(74+130*Math.sin(a)).toFixed(1)} ${(45+130*Math.cos(b)).toFixed(1)} ${(74+130*Math.sin(b)).toFixed(1)}Z`,A,0,A);}).join('');
    return [bg(D)+[70,52,34,16].map((r,i)=>C(45,74,r,i%2?D:A)).join('')+word('FOCUS')+him, bg(D)+rays+word('BUILD')+him+T(45,150,'small and real',8), bg(D)+Array.from({length:9},(_,i)=>P(`M${-60+i*22} 160L${40+i*22} 0`,A,8)).join('')+word('START')+him+T(45,150,'try it today',8)];
  } },
  'map-story': { title: "Map story", line: "One map tells it: the view flies in, places light up, the route is drawn.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const land = (s,x,y) => Z(`translate(${x} ${y}) scale(${s})`, P('M14 4L40 0 58 10 52 24 60 34 46 52 40 74 30 78 26 56 8 44 0 24Z',G,0.8/s,L)+P('M70 16L84 12 88 30 76 34Z',G,0.8/s,L));
    const pin = (x,y,n) => C(x,y,2.4,A)+R(x+5,y-6,n.length*4.6+5,11,A,1.5)+T(x+7.5,y+2.2,n,7,AI,'start');
    return [bg(W)+land(1,0,40)+T(9,20,'One parcel',9,K,'start')+C(26,64,2,K), bg(W)+land(1,0,40)+T(9,20,'Three ports',9,K,'start')+P('M26 64Q60 60 48 94',A,2)+P('M48 94Q66 84 62 62',A,2)+C(26,64,2,K)+C(48,94,2,K)+pin(62,60,'Rio'), bg(W)+land(2.6,-60,-20)+T(9,20,'Six days here',9,K,'start')+C(38,96,8,'none',`stroke="${A}"`)+pin(38,96,'Port')];
  } },
  'radar-scan': { dark: true, title: "Radar sweep", line: "Thin coast lines on a dark screen. One sweep goes round and finds each place.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const base = bg(D)+[18,34,52].map(r=>C(45,88,r,'none',`stroke="${mix(D,A,0.35)}" stroke-width="0.8"`)).join('')+P('M4 60L18 52 26 66 40 60 36 78 52 84 46 104 58 118 50 138',mix(D,A,0.7),1)+P('M66 50L84 58 78 76 88 92',mix(D,A,0.7),1);
    const sweep = (a) => Z(`rotate(${a} 45 88)`,P('M45 88L45 34 72 42Z','none',0,A,'opacity=".3"')+P('M45 88L72 42',A,1.4)), t = (s) => T(9,20,s,9,W,'start'), hit = (x,y,n) => C(x,y,2.6,A)+T(x+6,y+2.6,n,7,W,'start');
    return [base+sweep(0)+t('What is there'), base+sweep(110)+t('What is there')+hit(56,60,'East'), base+sweep(240)+t('Look closer')+hit(56,60,'East')+hit(28,112,'South')];
  } },
  'chart-race': { title: "Chart race", line: "Bars grow through the years and pass one another. The source stays on screen.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const f = (y,v,h) => bg(W)+T(9,20,'Who leads?',9,K,'start')+v.map((w,i)=>R(9,36+i*20,w,12,i===h?A:L)+T(13+w,45.5+i*20,String(w),7,K,'start')).join('')+T(81,146,y,17,K,'end')+R(9,141,28,1.4,A);
    return [f('2020',[40,34,26,12],2), f('2022',[48,44,30,16],0), f('2024',[62,41,24,10],0)];
  } },
  'size-lineup': { title: "True size", line: "Things stand side by side at their real size, and the view pulls back.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const man = (x,s) => Z(`translate(${x} 128) scale(${s})`,C(0,-26,4,K)+R(-4,-21,8,21,K,3)), house = (x,s,f=K) => Z(`translate(${x} 128) scale(${s})`,R(-14,-20,28,20,f)+P('M-18 -20L0 -34 18 -20Z','none',0,f)), g = P('M9 128H81',K,1.2);
    return [bg(W)+T(9,20,'Start with you',9,K,'start')+man(45,2.6)+g, bg(W)+T(9,20,'Now a house',9,K,'start')+man(20,1)+house(56,1.3)+g, bg(W)+T(9,20,'Now a tower',9,K,'start')+man(14,0.25)+house(28,0.4)+P('M50 128L56 70H58L62 44 66 70H68L74 128Z','none',0,A)+g];
  } },
  'till-receipt': { title: "Receipt", line: "A price is taken apart on a till receipt that prints line by line and adds up.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const f = (n,h) => { const y = 46+n*13+22; return bg(W)+T(9,20,'What it costs',9,K,'start')+sh(P(`M16 42H74V${y}${Array.from({length:10},(_,i)=>`l-5.8 ${i%2?-3:3}`).join('')}Z`,L,0.8,mix(W,'#ffffff',0.6)))+R(10,38,70,5,K,2)+Array.from({length:n},(_,i)=>(i===h?R(18,47+i*13,54,11,A,1):'')+R(21,51+i*13,22,2.6,i===h?AI:G,1)+T(69,55+i*13,['1.2','0.9','2.4','0.7'][i],7,i===h?AI:K,'end',500)).join('')+P(`M21 ${49+n*13}H69`,K,1)+T(21,59+n*13,'Total',7,K,'start')+T(69,59+n*13,['0','1.2','2.1','4.5','5.2'][n],8,K,'end'); };
    return [f(1,-1), f(3,-1), f(4,2)];
  } },
  'exploded-view': { title: "Taken apart", line: "One thing lifts apart into its layers. Then one layer at a time is lit.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const f = (d,h) => bg(W)+T(9,20,'What is inside',9,K,'start')+[3,2,1,0].map(i=>{const y=62+i*d; return iso(38,y,24,4,i===h?A:W,i===h?AD:L,i===h?AD:G)+(d>12?P(`M64 ${y+13}H70`,G,0.8)+R(72,y+11.5,12,3,i===h?A:G,1):'');}).join('');
    return [f(5,-1), f(20,-1), f(20,2)];
  } },
  'force-drawing': { title: "Force drawing", line: "Drawn on a fine grid like an engineer does it: outline, sizes, then the forces as arrows.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const grid = Array.from({length:11},(_,i)=>R(9+i*7.2,34,0.4,108,L)).join('')+Array.from({length:16},(_,i)=>R(9,34+i*7.2,72,0.4,L)).join('');
    const beam = R(14,78,62,8,W,0,`stroke="${K}" stroke-width="1.2"`)+P('M22 86L16 98H28ZM68 86L62 98H74Z',K,1.2,W), ar = (x,y,d) => P(`M${x} ${y}v${d*16}m-3 ${-d*4}l3 ${d*4} 3 ${-d*4}`,A,2);
    return [bg(W)+grid+T(9,20,'Why it holds',9,K,'start')+beam, bg(W)+grid+T(9,20,'Why it holds',9,K,'start')+beam+P('M14 112H76M14 109v6M76 109v6',G,0.9)+T(45,121,'6 m',7,K,'middle',500), bg(W)+grid+T(9,20,'It pushes back',9,K,'start')+beam+ar(45,58,1)+ar(22,118,-1)+ar(68,118,-1)+R(33,46,24,10,A,1.5)+T(45,53.5,'Load',6.5,AI)];
  } },
  'stick-figures': { title: "Stick figures", line: "A small story acted by stick people. The hero wears your accent in every scene.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const g = P('M9 130H81',K,2), leg = (d) => P(d,K,3.4), body = (d) => P(d,A,3.4), h = (x,y) => C(x,y,8,W,`stroke="${K}" stroke-width="3"`);
    return [bg(W)+T(9,20,'Ana has an idea',9,K,'start')+body('M45 78V104M45 84L58 70M45 84L36 98')+leg('M45 104L38 130M45 104L52 130')+h(45,68)+R(26,42,40,12,A,2)+T(46,50.5,'I know!',7,AI)+g, bg(W)+T(9,20,'She runs',9,K,'start')+body('M50 78L42 102M49 82L62 90 68 82M48 84L34 88')+leg('M42 102L56 112 52 130M42 102L28 112 14 108')+h(54,68)+g, bg(W)+T(9,20,'It works',9,K,'start')+body('M45 78V104M45 84L30 66M45 84L60 66')+leg('M45 104L36 130M45 104L54 130')+h(45,68)+[0,1,2].map(i=>R(66+i*6,122-i*9,4.5,8+i*9,i===2?A:K)).join('')+g];
  } },
  'chain-reaction': { title: "Chain reaction", line: "A small cause knocks over the next thing, until a large one falls. Then one is taken out.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const t = (x,h,a,f=K) => Z(`rotate(${a} ${x+5} 126)`,R(x,126-h,5,h,f)), g = P('M6 126H84',K,1.4), nm = (n) => B(10,134,70,1,L,3)+T(45,148,n,7,K);
    return [bg(W)+T(9,20,'One late reply',9,K,'start')+t(12,20,0)+t(26,30,0)+t(42,42,0)+t(60,58,0,A)+g+nm('four things'), bg(W)+T(9,20,'And then',9,K,'start')+t(12,20,58)+t(26,30,52)+t(42,42,16)+t(60,58,0,A)+g+nm('one after another'), bg(W)+T(9,20,'Take one out',9,K,'start')+t(12,20,62)+t(22,30,80)+R(42,84,5,42,'none',0,`stroke="${G}" stroke-dasharray="2 2"`)+t(62,58,0,A)+g+nm('it stops here')];
  } },
  'game-plan': { title: "Game plan", line: "A plan the way a coach draws it: a field from above, discs, crosses and arrows.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const field = R(9,32,72,112,'none',0,`stroke="${G}" stroke-width="1"`)+P('M9 88H81M29 32V46H61V32M29 144V130H61V144',G,1)+C(45,88,11,'none',`stroke="${G}" stroke-width="1"`), d = (x,y,n) => C(x,y,5.5,A)+T(x,y+2.8,n,7,AI), x = (a,b) => P(`M${a-3.5} ${b-3.5}l7 7m0 -7l-7 7`,K,1.6), ar = (p,e) => P(p,A,1.6)+e;
    return [bg(W)+T(9,20,'The plan',9,K,'start')+field+d(28,110,'1')+d(56,96,'2')+x(40,66)+x(66,58), bg(W)+T(9,20,'Pass and go',9,K,'start')+field+d(28,110,'1')+d(56,96,'2')+x(40,66)+x(66,58)+P('M33 108L50 98',K,1.4,'none','stroke-dasharray="3 2"')+P('M28 104L26 62m-3 5l3 -5 4 4',A,1.6), bg(W)+T(9,20,'And it opens',9,K,'start')+field+d(26,58,'1')+d(56,96,'2')+x(40,66)+x(66,58)+P('M30 54L45 36',K,1.4,'none','stroke-dasharray="3 2"')+C(45,35,2.6,K)];
  } },
  'case-board': { title: "Case board", line: "Clues on paper cards pinned to a wall, tied by one thread. One card is the answer.", wide: false, material: true, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => {
    const card = (x,y,a,f=W,i=K) => sh(Z(`rotate(${a} ${x+15} ${y+18})`,R(x,y,30,36,f)+R(x+4,y+4,22,18,mix(f,i,0.12))+C(x+15,y+13,5,i)+R(x+6,y+26,18,2.4,i,1)))+C(x+15,y+2,1.8,K), th = (d) => P(d,A,1.4);
    return [bg(PW)+T(9,20,'Why so late?',9,K,'start')+card(12,38,-4), bg(PW)+T(9,20,'Why so late?',9,K,'start')+th('M27 40L62 50L28 96')+card(12,38,-4)+card(47,48,4)+card(13,94,3), bg(PW)+T(9,20,'It was this',9,K,'start')+th('M27 40L62 50L28 96L63 108')+card(12,38,-4)+card(47,48,4)+card(13,94,3)+card(48,106,-3,A,AI)];
  } },
  'one-shape': { title: "One shape", line: "Never a cut: a button turns into a loader, a player, a switch, a chart, and then the name.", wide: true, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => [
wb(W)+R(34,30,92,30,A,15)+T(80,50,'Start',13,AI)+cur(116,54),wb(W)+R(18,24,124,42,W,9,`stroke="${L}" stroke-width="1.4"`)+R(25,31,28,28,A,6)+R(62,34,44,4,K,2)+R(62,43,30,3,G,1.5)+R(62,53,52,2.4,L,1)+C(127,45,8.5,K)+P('M124.6 41l6 4-6 4z',W,0.6,W),wb(W)+R(42,8,76,74,W,8,`stroke="${L}" stroke-width="1.4"`)+R(52,16,28,4,K,2)+R(52,54,11,18,G)+R(67,46,11,26,G)+R(82,28,11,44,A)+R(97,42,11,30,G)+cur(94,44),
  ] },
  'stake-talk': { title: "One figure at stake", line: "You talk, and one figure in a ring goes up and down with every fact.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => { const man=bg(room)+M(45,52,1.35), card=(h)=>R(8,92,74,h,W,3); const ring=(k,t,c)=>card(46)+C(30,115,15,'none','stroke="'+L+'" stroke-width="4"')+P('M30 100A15 15 0 '+(k>0.5?1:0)+' 1 '+(30+15*Math.sin(k*6.283))+' '+(115-15*Math.cos(k*6.283)),A,4)+T(30,118,t,8,K)+T(52,111,'Trust',7,K,'start')+R(51,115,26,9,c)+T(64,122,k>0.5?'+23':'-31',6.5,W); return [man+T(45,18,'Will they stay?',10,K), man+ring(0.41,'41%',K), man+ring(0.64,'64%',A)]; } },
  'step-talk': { title: "Steps that pile up", line: "You explain, and each step stays on a card until all of them are ticked.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => { const man=bg(room)+M(45,52,1.35), card=(h)=>R(8,92,74,h,W,3); const rows=(n,done)=>card(52)+Array.from({length:n},(_,i)=>R(12,96+i*15,66,12,!done&&i===n-1?A:L,2)+T(21,104.5+i*15,done?'✓':String(i+1),7,!done&&i===n-1?W:K)+R(29,100.5+i*15,34,3,!done&&i===n-1?W:G)).join(''); return [man+rows(1), man+rows(2), man+rows(3,true)]; } },
  'quiz-talk': { title: "Ask first", line: "You ask, the viewer gets a few seconds to choose, then the answer lights up.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => { const man=bg(room)+M(45,52,1.35), card=(h)=>R(8,92,74,h,W,3); const q=(hit,t)=>card(52)+['A','B','C'].map((c,i)=>R(12,96+i*15,50,12,hit&&i===1?A:L,2)+T(18,104.5+i*15,c,7,hit&&i===1?W:A)+R(25,100.5+i*15,28,3,hit&&i===1?W:G)).join('')+C(71,118,7,'none','stroke="'+(hit?L:A)+'" stroke-width="2"')+T(71,120.5,t,7,K); return [man+T(45,18,'How many?',11,K)+q(false,'3'), man+q(false,'1'), man+q(true,'B')]; } },
  'story-line': { title: "Along the line", line: "A rail of dates stays at the top while you tell the story, and pictures open out of your head.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => { const man=bg(room)+M(45,52,1.35), card=(h)=>R(8,92,74,h,W,3); const rail=(k,t)=>R(6,8,78,22,W,3)+P('M14 24H76',L,1.6)+P('M14 24H'+(14+62*k),A,1.6)+[0,1,2,3].map(i=>C(14+i*62/3,24,1.8,i/3<=k+0.01?A:G)).join('')+R(Math.min(60,Math.max(8,6+62*k)),11,20,8,A)+T(Math.min(70,Math.max(18,16+62*k)),17.4,t,6.5,W); return [man+rail(0,'1998'), bg(W)+T(9,24,'From shop',10,K,'start')+T(9,36,'to screen',10,K,'start')+R(30,58,30,54,A,5)+R(34,65,22,38,W,2), man+rail(0.667,'2011')]; } },
  'spec-sheet': { title: "On the drawing board", line: "A small detail on graph paper: its measures, three steps and a graph, one sheet at a time.", wide: false, material: false, frames: ({ K, W, A, G, L, R, P, T, C, bg }) => { const paper=bg(W)+Array.from({length:7},(_,i)=>P('M'+(3+i*14)+' 3V157',L,0.5)).join('')+Array.from({length:11},(_,i)=>P('M3 '+(3+i*15.4)+'H87',L,0.5)).join('')+P('M3 3H87V157H3Z',G,0.8); const corners=(x,y,w,h)=>P('M'+x+' '+(y+4)+'v-4h4M'+(x+w-4)+' '+y+'h4v4M'+x+' '+(y+h-4)+'v4h4M'+(x+w-4)+' '+(y+h)+'h4v-4',G,0.7); const bar=(x,y,w,i)=>R(x,y,w,w*0.24,W,w*0.09,'stroke="'+K+'" stroke-width="1"')+R(x+w*(0.06+0.225*i),y+w*0.035,w*0.21,w*0.17,A,w*0.07)+[0,1,2,3].map(j=>C(x+w*(0.165+0.225*j),y+w*0.12,w*0.03,j===i?W:K)).join(''); const wall=[0,1,2,3,4,5].map(i=>{const x=8+(i%2)*38,y=42+Math.floor(i/2)*28;return corners(x,y,36,24)+bar(x+4,y+7,28,(i*3)%4);}).join(''); return [paper+T(45,24,'Six ways',13)+wall+T(45,142,'Six ways to do it',7.5), paper+corners(8,18,74,50)+bar(14,30,62,2)+P('M30 27Q42 15 54 27',G,0.9)+T(45,61,'01  PILL',8)+['A','B','C'].map((a,i)=>R(9,77+i*16,10,10,i===2?A:W,0,'stroke="'+(i===2?A:K)+'" stroke-width="1"')+T(14,84.6+i*16,a,7,i===2?W:K)+R(23,80+i*16,24-i*4,3,K,1.5)).join('')+P('M54 77V120H83',K,1)+P('M54 120C60 76 64 84 69 89S78 86 83 87',A,1.6)+T(45,142,'A spring pulls it',7.5), paper+T(45,24,'Which one?',12.5,A)+wall+T(45,142,'Tell us below',7.5)]; } },
  'cause-and-effect': { title: "One thing drives the next", line: "One plain picture at a time, each opening out of the one before.", wide: false, material: false, frames: ({ K, W, A, AI, AL, AD, AD2, G, L, D, KR, PW, NG, Y, room, R, C, P, T, H, B, Z, M, bg, wb, cap, torn, sh, iso, tick, cross, cur }) => { const h=(t)=>bg(W)+T(9,22,t,10,K,'start'), base=P('M9 128H81',K,1.2); return [h('More hours')+P('M9 128L24 84 40 64 81 52',K,1.6)+P('M9 128L24 84 40 64V128Z','none',0,AL)+C(40,64,3,A)+P('M9 138H40',A,2)+C(40,138,3.4,W,'stroke="'+A+'" stroke-width="2"'), h('Most left')+R(30,40,30,88,L)+P('M30 40H60V128H30Z',G,1)+R(30,106,30,22,A)+T(45,76,'-77%',9,K)+base, h('Almost')+P('M24 44L30 128H60L66 44',K,1.8)+P('M26.5 78L30 127H60L63.5 78Z','none',0,A)+T(45,142,'62%',9,K)]; } },
};

const seg = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

/** The sketches of every other choice, by group and choice: each is drawn wide (160 x 90), in two or three frames, with the pens above. */
export const CHOICE_SKETCHES = {
  effects: {
    marks: ({ wb, W, K, A, T, P, B, L }) => [
      wb(W) + T(80, 40, 'Three hours', 16) + B(40, 56, 80, 2, L),
      wb(W) + T(80, 40, 'Three hours', 16) + P('M36 48Q80 53 124 46', A, 3) + B(40, 56, 80, 2, L),
      wb(W) + T(80, 40, 'Three hours', 16) + P('M30 36C30 20 130 16 132 34 132 50 34 54 30 36', A, 2.6) + P('M126 68L116 52m0 0l-1 8m1-8l7 4', K, 1.8)],
    ring: ({ wb, room, M, A, K, R }) => [0, 1, 2].map((k) => {
      const seat = (i) => { const a = (2 * Math.PI * (i + k / 3)) / 5, y = Math.cos(a), s = 0.8 + 0.25 * y; return { y, s, x: 80 - 46 * Math.sin(a), c: i % 2 ? K : A }; };
      const card = ({ x, y, s, c }) => R((x - 11 * s).toFixed(1), (46 + 17 * y - 7 * s).toFixed(1), (22 * s).toFixed(1), (14 * s).toFixed(1), c, 2), all = [0, 1, 2, 3, 4].map(seat);
      return wb(room) + all.filter((p) => p.y < 0).map(card).join('') + M(80, 20, 1.25) + all.filter((p) => p.y >= 0).map(card).join('');
    }),
    object: ({ wb, W, A, AL, AD, L, P }) => [34, 22, 0].map((dx) => wb(W) + `<ellipse cx="72" cy="72" rx="34" ry="4" fill="${L}"/>` + (dx ? P(`M${76 + dx * 0.55} 34C${80 + dx} 34 ${80 + dx} 58 ${76 + dx * 0.55} 58`, AD, 5) : '')
      + P('M58 24V66C58 73 102 73 102 66V24Z', A, 1, A) + `<ellipse cx="80" cy="24" rx="22" ry="5" fill="${AL}"/>`),
    beat: ({ wb, W, A, K, L, C }) => [
      wb(W) + C(52, 78, 11, A) + C(104, 22, 11, K),
      wb(W) + C(52, 78, 11, A) + C(104, 78, 11, K) + C(76, 34, 11, L),
      wb(W) + C(52, 78, 11, A) + C(104, 78, 11, K) + C(76, 78, 11, L) + C(64, 58, 11, K) + C(90, 46, 11, A)],
    'big-words': ({ wb, room, A, T, M, W, K }) => [
      wb(room) + M(80, 20, 1.25),
      wb(room) + T(80, 56, 'LOUDER', 31, A) + M(80, 20, 1.25),
      wb(room) + T(80, 56, 'LOUDER', 31, A) + M(80, 20, 1.25) + T(80, 84, 'than you think', 9, K)],
    parts: ({ wb, L, W, K, A, AI, T, R, P, C, cur, G }) => [
      wb(L) + R(40, 16, 80, 58, W, 9) + R(50, 26, 60, 15, L, 6) + R(52, 28, 28, 11, A, 4) + T(80, 64, '€29', 18),
      wb(L) + R(40, 16, 80, 58, W, 9) + R(50, 26, 60, 15, L, 6) + R(64, 28, 42, 11, A, 4) + T(80, 64, '€2•', 18) + cur(94, 32),
      wb(L) + R(40, 16, 80, 58, W, 9) + R(50, 26, 60, 15, L, 6) + R(80, 28, 28, 11, A, 4) + T(80, 64, '€24', 18) + R(112, 10, 32, 12, K, 6) + T(128, 18.5, '−17%', 7, W)],
    device: ({ wb, L, W, K, A, R, B, Z, D, G }) => [
      wb(L) + Z('translate(80 45) rotate(-24) skewX(-14)', R(-17, -34, 34, 68, K, 6) + R(-14, -31, 28, 62, W, 4) + R(-10, -24, 20, 14, A, 2) + B(-10, -4, 20, 4, G, 2)),
      wb(L) + Z('translate(80 45) rotate(-9) skewX(-5)', R(-19, -38, 38, 76, K, 6) + R(-16, -35, 32, 70, W, 4) + R(-12, -28, 24, 16, A, 2) + B(-12, -6, 24, 4, G, 2)),
      wb(L) + Z('translate(80 47)', R(-21, -42, 42, 84, K, 7) + R(-18, -39, 36, 78, W, 5) + R(-14, -31, 28, 18, A, 2) + B(-14, -6, 28, 5, G, 2))],
    figures: ({ wb, W, K, A, L, T, R, P }) => [
      wb(W) + T(80, 56, '0', 34, K) + P('M34 72H126', L, 3),
      wb(W) + T(80, 56, '24%', 34, K) + P('M34 72H126', L, 3) + P('M34 72H70', A, 3),
      wb(W) + T(80, 56, '38%', 38, A) + P('M34 72H126', L, 3) + P('M34 72H92', A, 3)],
    paper: ({ wb, sh, R, Z, T, KR, A, PW }) => [
      wb(PW) + sh(Z('rotate(-5 60 45)', R(32, 20, 54, 48, KR))),
      wb(PW) + sh(Z('rotate(-5 60 45)', R(32, 20, 54, 48, KR))) + sh(Z('rotate(3 96 48)', R(66, 24, 62, 44, '#fff'))) + T(97, 50, 'One plan', 10, '#171614'),
      wb(PW) + sh(Z('rotate(-5 60 45)', R(32, 20, 54, 48, KR))) + sh(Z('rotate(3 96 48)', R(66, 24, 62, 44, '#fff'))) + T(97, 50, 'One plan', 10, '#171614') + Z('rotate(-9 110 70)', R(90, 62, 42, 15, '#fff') + T(111, 73, 'DONE', 10, A))],
    light: ({ wb, K, W, A, AL, T, P, C }) => [
      wb(K) + T(80, 50, 'Tonight', 17, W) + P('M-10 90L10 0h14L4 90Z', A, 0.1, A, 'opacity=".8"'),
      wb(K) + C(80, 45, 44, A) + T(80, 50, 'Tonight', 17, W),
      wb(A) + T(80, 50, 'Tonight', 17, W)],
  },
  words: {
    rise: ({ wb, W, K, G, T }) => [wb(W) + T(80, 64, 'We start', 15, G, 'middle', 700), wb(W) + T(80, 53, 'We start', 18, K), wb(W) + T(80, 44, 'We start', 18, K) + T(80, 62, 'on Monday', 12, G)],
    'as-said': ({ wb, W, K, A, T }) => [wb(W) + T(20, 50, 'We', 18, K, 'start'), wb(W) + T(20, 50, 'We start', 18, K, 'start'), wb(W) + T(20, 50, 'We start', 18, K, 'start') + T(20, 70, 'now.', 18, A, 'start')],
    slam: ({ wb, W, K, A, AI, T, P }) => [wb(W) + T(80, 76, 'NOW', 76, K), wb(A) + T(80, 60, 'NOW', 42, AI) + P('M20 20l-8-8M140 20l8-8M20 72l-8 8M140 72l8 8', AI, 2.4), wb(W) + T(80, 58, 'NOW', 36, K)],
    typed: ({ wb, K, W, A, T, R }) => [wb(K) + T(22, 50, 'We', 14, W, 'start', 500, 'mono') + R(42, 38, 8, 15, A), wb(K) + T(22, 50, 'We start', 14, W, 'start', 500, 'mono') + R(93, 38, 8, 15, A), wb(K) + T(22, 50, 'We start now', 14, W, 'start', 500, 'mono') + R(127, 38, 8, 15, A)],
    drawn: ({ wb, W, K, A, P, H }) => [wb(W) + P('M28 58Q34 22 40 58 46 30 52 56', K, 2.4), wb(W) + H(80, 54, 'by hand', 30, K), wb(W) + H(80, 54, 'by hand', 30, K) + P('M44 64Q82 70 118 60', A, 2.8)],
  },
  cuts: {
    hard: ({ wb, W, K, T }) => [wb(W) + T(80, 52, 'One', 24), wb(K) + T(80, 52, 'Two', 24, W), wb(W) + T(80, 52, 'Three', 24)],
    push: ({ wb, W, K, A, AI, T, R }) => [wb(W) + T(80, 52, 'One', 24), wb(W) + T(30, 52, 'One', 24) + R(84, 0, 76, 90, A) + T(134, 52, 'Two', 24, AI), wb(A) + T(80, 52, 'Two', 24, AI)],
    page: ({ wb, W, K, L, T, P }) => [wb(W) + T(80, 52, 'One', 24), wb(K) + P('M0 0H92L70 14V78L92 90H0Z', L, 1, W) + T(38, 52, 'One', 20) + T(124, 52, 'Two', 20, W), wb(K) + T(80, 52, 'Two', 24, W)],
    flood: ({ wb, W, K, A, AI, T, C }) => [wb(W) + T(80, 48, 'One', 24) + C(80, 66, 6, A), wb(W) + T(80, 48, 'One', 24) + C(80, 66, 46, A), wb(A) + T(80, 52, 'Two', 24, AI)],
    tear: ({ wb, PW, A, T, P }) => [wb(PW) + T(80, 52, 'One', 24, '#171614'), wb(A) + P('M0 0H70L78 14 66 30 80 46 68 62 78 78 70 90H0Z', '#fff', 3, PW) + T(34, 52, 'One', 18, '#171614'), wb(A) + T(80, 52, 'Two', 24, '#fff')],
    blur: ({ wb, K, W, T }) => [wb(K) + T(80, 52, 'One', 24, W), wb(K) + `<g style="filter:blur(3px)">${T(76, 52, 'One', 26, W)}${T(86, 52, 'Two', 26, W)}</g>`, wb(K) + T(80, 52, 'Two', 24, W)],
  },
  captions: {
    none: ({ wb, room, M }) => [wb(room) + M(80, 16, 1.2)],
    word: ({ wb, room, M, R, T, W, K, A }) => [wb(room) + M(80, 12, 1.15) + R(36, 66, 88, 16, W, 4) + T(80, 77.5, `<tspan>say </tspan><tspan fill="${A}">this</tspan><tspan> word</tspan>`, 10)],
    large: ({ wb, room, M, T, AI, A, R }) => [wb(room) + M(80, 8, 1.1) + R(22, 58, 116, 26, A, 3) + T(80, 78, 'THIS WORD', 18, AI)],
  },
  pace: {
    calm: ({ wb, W, L, A, R }) => [wb(W) + seg(3, (i) => R(14 + i * 46, 34, 40, 22, i === 1 ? A : L, 3))],
    steady: ({ wb, W, L, A, R }) => [wb(W) + seg(6, (i) => R(14 + i * 22.4, 34, 18, 22, i % 3 === 1 ? A : L, 2))],
    fast: ({ wb, W, L, A, R }) => [wb(W) + seg(14, (i) => R(14 + i * 9.6, 34, 7, 22, i % 3 === 1 ? A : L, 1))],
  },
  sound: {
    voice: ({ wb, W, A, K, R, M }) => [wb(W) + M(34, 22, 0.8) + seg(13, (i) => R(68 + i * 6, 45 - ((i * 37) % 17) - 3, 3, ((i * 37) % 17) * 2 + 6, A, 1.5))],
    'voice-music': ({ wb, W, A, L, K, R, M, P }) => [wb(W) + M(34, 22, 0.8) + seg(13, (i) => R(68 + i * 6, 36 - ((i * 37) % 13) - 3, 3, ((i * 37) % 13) * 2 + 6, A, 1.5)) + P('M68 72q5-10 10 0t10 0 10 0 10 0 10 0 10 0 10 0', K, 1.8)],
    music: ({ wb, W, A, K, L, R, C }) => [wb(W) + seg(16, (i) => R(18 + i * 8, 45 - (i % 4 ? 10 : 26), 4, i % 4 ? 20 : 52, i % 4 ? L : A, 2))],
    effects: ({ wb, W, A, K, P, C }) => [wb(W) + C(44, 45, 6, A) + P('M56 34q8 11 0 22M64 27q13 18 0 36', K, 2) + C(108, 45, 4, A) + P('M117 37q6 8 0 16', K, 2)],
  },
  shape: {
    '9x16': ({ wb, L, W, A, R, K }) => [wb(W) + R(61, 10, 39, 70, A, 4)],
    '4x5': ({ wb, W, A, R }) => [wb(W) + R(52, 10, 56, 70, A, 4)],
    '1x1': ({ wb, W, A, R }) => [wb(W) + R(45, 10, 70, 70, A, 4)],
    '16x9': ({ wb, W, A, R }) => [wb(W) + R(27, 15, 106, 60, A, 4)],
  },
};
