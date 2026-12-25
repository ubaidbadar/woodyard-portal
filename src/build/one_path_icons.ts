import type { Plugin } from 'vite';

type Shape = readonly [tag: string, attributes: Record<string, string>];

const ellipse = (cx: number, cy: number, rx: number, ry: number) => `M${cx + rx} ${cy}a${rx} ${ry} 0 1 1 ${-2 * rx} 0a${rx} ${ry} 0 1 1 ${2 * rx} 0z`;
const line = (points: string) => `M${points.trim().split(/[\s,]+/).join(' ')}`;

/** What each shape draws, written as a path. */
const paths: Record<string, (a: Record<string, string>, n: (name: string) => number) => string> = {
  // A small "m" at the start counts from the end of the path before it, so it gets its own start.
  path: ({ d = '' }) => (d.startsWith('m') ? `M0 0${d}` : d),
  line: (_, n) => `M${n('x1')} ${n('y1')}L${n('x2')} ${n('y2')}`,
  polyline: ({ points = '' }) => line(points),
  polygon: ({ points = '' }) => `${line(points)}z`,
  circle: (_, n) => ellipse(n('cx'), n('cy'), n('r'), n('r')),
  ellipse: (_, n) => ellipse(n('cx'), n('cy'), n('rx'), n('ry')),
  rect: ({ rx, ry }, n) => {
    const [w, h] = [n('width'), n('height')];
    const r = Math.min(Number(rx ?? ry ?? 0), w / 2, h / 2);
    if (!r) return `M${n('x')} ${n('y')}h${w}v${h}h${-w}z`;
    const corner = (x: number, y: number) => `a${r} ${r} 0 0 1 ${x} ${y}`;
    return `M${n('x') + r} ${n('y')}h${w - 2 * r}${corner(r, r)}v${h - 2 * r}${corner(-r, r)}h${2 * r - w}${corner(-r, -r)}v${2 * r - h}${corner(r, -r)}z`;
  },
};
const geometry = new Set(['d', 'points', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'key']);

/** The same drawing with one path instead of a line, a circle and a box. An icon with a shape of its own colour stays as it is. */
export function onePath(shapes: readonly Shape[]): readonly Shape[] {
  if (shapes.length < 2 || !shapes.every(([tag, a]) => paths[tag] && Object.keys(a).every((name) => geometry.has(name)) && (a.rx === undefined || a.ry === undefined || a.rx === a.ry || tag === 'ellipse'))) return shapes;
  return [['path', { d: shapes.map(([tag, a]) => paths[tag]!(a, (name) => Number(a[name] ?? 0))).join(''), key: 'all' }]];
}

/**
 * A page has dozens of icons, each made of two or three shapes: a fifth of all its elements. The build joins the shapes of
 * every icon into one path, so nothing in the code or in the look changes.
 */
export default function onePathIcons(): Plugin {
  return {
    name: 'one-path-icons',
    transform: {
      filter: { id: /lucide-react\/dist\/esm\/icons\/[^/]+\.mjs$/ },
      async handler(code, id) {
        const icon = await import(/* @vite-ignore */ id) as { __iconData?: { node: Shape[] } };
        if (!icon.__iconData) return null;
        const node = JSON.stringify(onePath(icon.__iconData.node));
        return { code: code.replace(/node: \[[\s\S]*\n {2}\]/, () => `node: ${node}`), map: null };
      },
    },
  };
}
