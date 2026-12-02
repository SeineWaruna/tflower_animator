// Two cubic outlines are rotated and scaled together as one scroll.
export function kranok(x, y, scale, rotation, xDivisor = 1) {
  const cos = Math.cos(rotation) * scale;
  const sin = Math.sin(rotation) * scale;
  const place = (coords) => coords.flatMap((u, i) => {
    if (i % 2 !== 0) return [];
    const v = coords[i + 1];
    return [(x + u * cos - v * sin) / xDivisor, y + u * sin + v * cos];
  });
  return [
    [[-.78, .32], [-.55, .36, -.46, .22, -.40, .02],
      [-.32, -.26, -.01, -.43, .25, -.34],
      [.47, -.26, .55, -.19, .84, -.29],
      [.62, -.15, .54, .01, .41, .22],
      [.25, .47, -.15, .46, -.23, .19],
      [-.30, -.03, -.10, -.21, .09, -.17],
      [.25, -.14, .29, .05, .17, .13],
      [.07, .20, -.05, .14, -.04, .04]],
    [[-.61, .32], [-.38, .33, -.45, -.12, -.11, -.29],
      [.13, -.40, .34, -.20, .54, -.22]],
  ].map((outline) => outline.map(place));
}
