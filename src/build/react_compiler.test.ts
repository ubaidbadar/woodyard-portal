import { globSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, it } from 'vitest';

const load = createRequire(import.meta.url);
const compiler = load.resolve('babel-plugin-react-compiler');
const { transformSync } = load('@babel/core') as { transformSync: (code: string, options: object) => unknown };
interface CompilerEvent { kind: string; detail?: { reason?: string; options?: { reason?: string } } }

/**
 * What the React Compiler cannot read it leaves out without a word, and that component is then drawn again on every
 * change. It once left out a hundred, because of the version of Babel.
 */
it('the React Compiler understands every component and hook', () => {
  const left: string[] = [];
  let done = 0;
  for (const file of globSync('src/**/*.{ts,tsx}').filter((name) => !name.includes('.test.') && !/^src.(test|showcase)/.test(name))) {
    const logEvent = (_: unknown, event: CompilerEvent) => {
      if (event.kind === 'CompileSuccess') done++;
      else if (event.kind === 'CompileError') left.push(`${file}: ${event.detail?.options?.reason ?? event.detail?.reason}`);
    };
    transformSync(readFileSync(file, 'utf8'), { filename: file, configFile: false, babelrc: false, code: false, parserOpts: { plugins: ['typescript', ...(file.endsWith('x') ? ['jsx'] : [])] }, plugins: [[compiler, { logger: { logEvent } }]] });
  }
  expect(left).toEqual([]);
  expect(done).toBeGreaterThan(300);
}, 60_000);
