import { expect, it } from 'vitest';
import app from './urdu.json';
import print from './urdu_print.json';
import web from './urdu_web.json';

const files = import.meta.glob(['../**/*.ts', '../**/*.tsx', '!../**/*.test.*', '!../test/**', '!../ui/**'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
// Seen by a developer only, or part of the setup of the site itself.
const skip = ['Root element not found', 'WoodYard Firebase is not configured.', 'Open a business first.'];

it('has Urdu for every message a person can get', () => {
  const words: Record<string, string> = { ...app, ...web, ...print };
  const used = Object.values(files).flatMap((code) => [
    ...code.matchAll(/\bt\('([^'\\]+)'\)/g), ...code.matchAll(/new (?:User)?Error\('([^'\\]+)'/g), ...code.matchAll(/: return '([^'\\]+)'/g),
  ].map((match) => match[1]!));
  expect([...new Set(used)].filter((text) => /[A-Za-z]{2}/.test(text) && !words[text] && !skip.includes(text) && text !== text.toUpperCase())).toEqual([]);
});
