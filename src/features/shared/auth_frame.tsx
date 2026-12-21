import type { ReactNode } from 'react';
import Brand from './brand';
import ThemeSwitch from './theme_switch';
import YardArt from './yard_art';

export default function AuthFrame({ children }: { children: ReactNode }) {
  return <main className="mx-auto grid min-h-dvh max-w-5xl place-content-center p-4 sm:p-8">
    <div className="grid w-full max-w-[60em] rounded-panel bg-surface shadow-lg md:grid-cols-2">
      <aside className="brand-panel hidden flex-col justify-between gap-10 p-9 md:flex lg:p-12">
        <Brand />
        <div>
          <p className="text-3xl font-extrabold leading-tight tracking-tight lg:text-4xl">Your yard at a glance.</p>
          <p className="mt-4 leading-relaxed text-on-accent/90">Check stock, review balances and follow each day’s entries from your WoodYard app.</p>
        </div>
        <YardArt />
      </aside>
      <div className="flex min-w-0 flex-col px-6 pb-8 pt-5 sm:px-10 sm:pb-12 lg:px-12">
        <div className="mb-5 flex items-center justify-between md:justify-end">
          <span className="text-ink md:hidden"><Brand /></span>
          <ThemeSwitch />
        </div>
        <div className="my-auto space-y-5">{children}</div>
      </div>
    </div>
  </main>;
}
