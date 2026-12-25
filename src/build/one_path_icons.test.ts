import { expect, it } from 'vitest';
import { onePath } from './one_path_icons';

it('joins the shapes of an icon into one path that draws the same', () => {
  expect(onePath([
    ['path', { d: 'M15 18H9', key: 'a' }], ['path', { d: 'm9 9 3 3', key: 'b' }], ['circle', { cx: '7', cy: '18', r: '2', key: 'c' }],
    ['rect', { width: '4', height: '6', x: '1', y: '2' }], ['line', { x1: '1', y1: '2', x2: '3', y2: '4' }], ['polyline', { points: '1 2,3 4' }],
  ])).toEqual([['path', { key: 'all', d: 'M15 18H9M0 0m9 9 3 3M9 18a2 2 0 1 1 -4 0a2 2 0 1 1 4 0zM1 2h4v6h-4zM1 2L3 4M1 2 3 4' }]]);
});

it('leaves an icon alone that has one shape, or a shape with its own colour', () => {
  const one = [['path', { d: 'M15 18H9' }]] as const;
  const dot = [['path', { d: 'M15 18H9' }], ['circle', { cx: '7', cy: '18', r: '2', fill: 'currentColor' }]] as const;
  expect(onePath(one)).toBe(one);
  expect(onePath(dot)).toBe(dot);
});
