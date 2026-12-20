import type { Design } from './types';

// Original pixel sprites on a small integer grid. Only static artwork goes into SVG.
const ink = '#0b1530',
  white = '#fff',
  cyan = '#00d5f5',
  gold = '#ffdc36',
  blue = '#1276ee',
  pink = '#ff567a';
const group = (x: number, y: number, body: string, scale = 1) =>
  `<g transform="translate(${x} ${y}) scale(${scale})">${body}</g>`;
const path = (d: string, fill = ink, stroke = 'none', width = 1) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
const line = (d: string, color = ink, width = 1) =>
  path(d, 'none', color, width);
const rect = (x: number, y: number, w: number, h: number, color = ink) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`;
export const svg = (width: number, height: number, body: string) =>
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width * 6}" height="${height * 6}" viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${body}</svg>`,
  );
const sparkle = (x: number, y: number, color = gold, size = 1) =>
  group(
    x,
    y,
    path('M-1 -5h2v3h1v1h3v2h-3v1H1v3h-2V2h-1V1h-3v-2h3v-1h1z', color, ink) +
      rect(0, -1, 1, 2, white),
    size,
  );
const heart = (color = pink) =>
  path(
    'M1 2h2V1h4v1h1v1h1V2h1V1h4v1h2v2h1v4h-2v2h-2v2h-2v2H9v1H8v-1H6v-2H4v-2H2V8H0V4h1z',
    color,
    ink,
    1.5,
  ) +
  path('M2 4h1V3h3v2H4v2H2z', white) +
  path('M7 11h3v-1h2V9h2V7h2v1h-2v2h-2v2h-2v1H8v-1H7z', '#0002');
export const heartIcon = svg(19, 17, group(1, 0, heart()));
export const starIcon = svg(14, 14, sparkle(7, 7, gold, 1.1));
export const cloud = svg(
  49,
  20,
  path(
    'M0 14h3v-3h4V8h6V5h3V2h4V0h9v2h3v3h2v3h6v2h3v3h4v2h2v3h-5v1H10v-1H3v-1H0z',
    white,
  ) +
    path(
      'M0 16h10v-2h6v-2h4v3h7v-2h4v-3h3v3h4v2h6v-1h3v2h2v2h-5v1H10v-1H3v-1H0z',
      '#d5efff',
    ),
);
const face =
  path('M1 3h2V1h6v2h2v6H9v2H3V9H1z', white, ink) +
  path('M3 4h1v2H3zM8 4h1v2H8zM4 7h1v1h2V7h1v1H7v1H5V8H4z');
const sun =
  path('M4 2h6v2h2v6h-2v2H4v-2H2V4h2z', gold, ink) +
  line(
    'M7 0V1M7 13v1M0 7h1M13 7h1M0 0l2 2M12 12l2 2M12 2l2-2M0 14l2-2',
    ink,
    1.5,
  );
const flower =
  path('M5 0h4v4h5v5h-4v5H5V9H0V4h5z', '#ff92b7', ink) + rect(5, 5, 4, 4, gold);
const leaf = path(
  'M6 0h2v3h1v2h3V3h1v5h-2v1h2v2H8v3H6v-3H1V9h2V8H1V3h1v2h3V3h1z',
  '#ff7648',
  ink,
);
const snow = line(
  'M7 0v14M0 7h14M2 2l10 10M2 12L12 2M4 0l3 3 3-3M4 14l3-3 3 3',
  '#0078be',
  2,
);
export const seasonIcons = [flower, sun, leaf, snow].map((body) =>
  svg(18, 18, group(2, 2, body)),
);
const flag =
  rect(0, 0, 2, 18) +
  rect(2, 0, 12, 9, white) +
  Array.from({ length: 6 }, (_, i) =>
    rect(
      2 + (i % 2) * 6 + (Math.floor(i / 2) % 2) * 3,
      Math.floor(i / 2) * 3,
      3,
      3,
    ),
  ).join('') +
  line('M2 0h12v9H2');
const shoe =
  path('M2 5h5v2h3V5h2v3h2v1h3v2h2v4H1V8h1z', blue, ink) +
  rect(2, 12, 16, 2, white) +
  line('M6 8h3M10 9h2', white);
export const raceIcon = svg(20, 20, group(3, 1, flag));
export const trainingIcon = svg(21, 20, group(1, 0, shoe));

function head(pony: boolean) {
  const hair = pony
    ? 'M5 12V7h3V4h3V2h11v2h3v2h2v4h1v6h-3v-4h-2V9h-2V7h-2v3h-3v2h-4v2H9v3H5z'
    : 'M4 17H2V8h2V5h2V3h3V1h12v2h4v2h2v4h1v6h-3v-4h-2V9h-3v2h-6v2H9v3H5v1z';
  return (
    (pony
      ? path('M7 7H1V5h-6v2h-3v3h-2v5h-2v3h-3v1h9v-1h4v-3h2v-3h4v2h3z') +
        rect(2, 6, 3, 6, cyan)
      : '') +
    path('M5 10h2V7h16v3h3v9h-2v2h-3v2H11v-2H8v-2H5z', white, ink, 2) +
    path(hair) +
    path('M9 5h4V4h6v1h-5v1H9z', '#354467') +
    (pony ? '' : path('M3 10h4V9h6V8h7v2h-6v1H8v1H3z', cyan)) +
    path('M14 13h2v3h-2zM22 13h2v3h-2zM17 17h1v1h2v-1h1v2h-1v1h-2v-1h-1z') +
    path('M10 16h3v2h-3zM23 16h2v2h-2z', '#ff98a6')
  );
}

// Common silhouette, interchangeable running poses, uniforms and accessories.
function runner(pony: boolean, pose: Design['id'], stride: boolean) {
  const high = pose === 'friends';
  const wave = pose === 'social' || pose === 'stars';
  const left = pony
    ? high
      ? 'M10 27H6v-3H3v-4H0v-4h-2v-4h-5v7h2v5h3v4h4v3h7z'
      : 'M11 26H5v2H1v1h-5v-2h-4v6h4v1h6v-1h5v-2h4z'
    : wave
      ? 'M9 26H5v-2H2v-3h-3v-5h-5v6h2v4h3v3h4v2h6z'
      : 'M10 25H2v2h-4v3h-2v5h5v-4h3v-1h6z';
  const right = pony
    ? wave
      ? 'M19 26h5v-2h3v-4h2v-4h5v6h-2v4h-3v3h-5v2h-5z'
      : 'M19 26h4v2h5v-2h3v-3h5v6h-2v2h-3v2h-8v-1h-4z'
    : high
      ? 'M19 26h4v-3h3v-4h3v-5h5v6h-2v4h-3v4h-3v3h-7z'
      : 'M18 26h4v2h6v-2h5v6h-5v1h-6v-1h-4z';
  const legs = stride
    ? path('M9 36h7v5h-4v4H4v-5h4zM15 37h6v4h2v8h-6v-6h-2z', white, ink, 2) +
      path('M0 38h6v8H0zM16 48h11v4H16z') +
      rect(18, 50, 8, 1, cyan)
    : path(
        'M7 35h7v5h-3v3H8v2H-3v-5h9zM15 35h6v2h3v3h3v3h2v4h-5v-2h-2v-3h-3v-2h-4z',
        white,
        ink,
        2,
      ) +
      path(
        'M-3 38h-4v2h-2v7h5v-2h2zM23 46h4v-2h3v-2h4v5h-2v2h-3v2h-6z',
        ink,
        ink,
        1,
      ) +
      path('M-8 41h1v5h-1zM24 49h4v-2h3v-2h2v2h-2v2h-3v1h-4z', white) +
      rect(-5, 39, 2, 4, cyan) +
      rect(25, 46, 3, 1, cyan);
  return (
    legs +
    path(left, white, ink, 2) +
    path(right, white, ink, 2) +
    path('M11 21h7v4h3v10h-1v4h-5v2H8v-2H5v-6h2v-6h3z') +
    path('M12 23h5v2h-5z', white) +
    path('M8 29h1v5H8zM7 34h1v3H7z', cyan) +
    (pose === 'race'
      ? rect(11, 28, 9, 6, white) + rect(13, 29, 2, 4) + rect(17, 29, 1, 4)
      : '') +
    (high ? '' : rect(pony ? -5 : 27, 27, 2, 5, cyan)) +
    (high && pony
      ? '<g transform="translate(30 0) scale(-1 1)">' + head(true) + '</g>'
      : head(pony))
  );
}
const crown =
  path('M0 2h3v2h3v2h2V3h2V0h3v3h2v3h2V4h3V2h3v5h-1v5H1V7H0z', gold, ink, 1.5) +
  rect(2, 9, 19, 2, '#ffa52d') +
  rect(10, 5, 3, 3, pink);
const sprout = path(
  'M8 15V8H4V6H1V1h5v1h3v4h2V3h3V1h6v5h-3v2h-6v7z',
  '#69df6e',
  ink,
  1.5,
);
const medal =
  path('M0 0h5l4 7 4-7h5l-6 10H6z', blue, ink) +
  group(2, 6, sun) +
  rect(8, 10, 2, 6, '#d38312');
const wreath = Array.from({ length: 4 }, (_, i) =>
  group(
    -i * 3,
    16 - i * 4,
    path('M0 0h-4v-2h-2v-3h3v2h3v-3h2v5H0z', '#44d58c', ink),
  ),
).join('');
const motifs: Record<Design['id'], string> = {
  veteran:
    group(60, 2, crown) +
    group(56, 4, wreath, 0.8) +
    `<g transform="translate(88 4) scale(-.8 .8)">${wreath}</g>` +
    group(64, 21, heart(cyan), 0.9),
  debut: group(61, 3, sprout) + group(66, 23, heart(), 0.7),
  social:
    line('M22 16L45 9L72 6L99 9L122 16', cyan, 1.5) +
    [
      [14, 8],
      [40, 2],
      [66, 1],
      [93, 2],
      [119, 8],
    ]
      .map(([x, y]) => group(x, y, face))
      .join('') +
    group(64, 20, heart(cyan)),
  welcome:
    group(61, 10, heart(cyan), 1.3) +
    line('M72 1v5M60 4l4 4M84 4l-4 4', blue, 2),
  friends:
    group(64, 2, heart()) + line('M63 17l-4-4M81 17l4-4M72 23v-4', blue, 2),
  stars:
    sparkle(20, 29, gold, 1.16) +
    sparkle(71, 9, gold, 1.6) +
    sparkle(127, 29, gold, 1.16) +
    sparkle(61, 28) +
    sparkle(88, 12),
  romantic: [flower, sun, leaf, snow]
    .map((icon, i) =>
      group(32 + 22 * i, i === 0 || i === 3 ? 3 : 1, icon, 0.85),
    )
    .join(''),
  routine: group(
    59,
    3,
    rect(0, 1, 22, 22, white) +
      rect(0, 1, 22, 6, blue) +
      line('M0 1h22v22H0zM5 0v4M17 0v4', ink, 2) +
      line('M5 14l4 4 8-8', blue, 3),
  ),
  saturday:
    group(45, 2, sun) +
    group(
      60,
      4,
      path('M5 1h12v2h3v3h2v11h-3v3h-3v2H6v-2H3v-3H0V6h2V3h3z', white, ink, 2) +
        line('M11 5v7h6M1 0l-3 4M21 0l3 4M4 20l-2 4M18 20l2 4', ink, 2),
      0.91,
    ),
  race: group(63, 7, medal) + group(2, 14, flag) + group(127, 19, flag),
  return: line(
    'M72 13L63 4H55V6H52V18H55V21H63L81 4H89V6H92V18H89V21H81Z',
    blue,
    3,
  ),
  team:
    group(50, 1, flag, 0.84) +
    group(82, 1, flag, 0.84) +
    group(64, 19, heart()),
  first: group(64, 8, heart()) + group(59, 18, shoe),
};
export function illustration(
  id: Design['id'],
  stride = false,
  stars = 5,
  contrast?: { ink: string; paper: string },
) {
  const high = id === 'friends';
  const x1 = high ? 38 : 23,
    x2 = high ? 79 : 93;
  const rope = high
    ? line('M68 33v8h2v3h6V33', cyan, 2)
    : id === 'return'
      ? line(
          'M54 45h8l14 5h4l2-2v-5l-2-2h-4l-13 9h-3l-1-2v-4l2-2h3l14 4h11',
          cyan,
          1.8,
        )
      : line('M54 45h34', cyan, 2);
  const art =
    rope +
    group(x1, 15, runner(false, id, stride)) +
    group(x2, 15, runner(true, id, stride)) +
    motifs[id] +
    [
      [9, 40],
      [134, 11],
      [59, 35],
      [131, 52],
      [12, 23],
    ]
      .slice(
        0,
        high || id === 'stars' || id === 'race' || id === 'first' ? 2 : stars,
      )
      .map(([x, y], i) =>
        sparkle(x, y, i % 2 ? gold : cyan, i < 2 ? 0.8 : 0.52),
      )
      .join('') +
    [x1, x2]
      .map((x) =>
        group(
          x - 10,
          69,
          path('M0 0h2v1H0zM4 0h3v1H4zM10 0h30v1H10z') +
            line('M2 -17h6M-3 -14h5', blue),
        ),
      )
      .join('');
  return svg(
    144,
    72,
    contrast
      ? art.replace(/#[\da-f]+/gi, (color) =>
          [white, gold, '#ff98a6'].includes(color)
            ? contrast.paper
            : contrast.ink,
        )
      : art,
  );
}
