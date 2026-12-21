import { useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export default function ThemeSwitch() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');
  const Icon = dark ? Sun : Moon;
  const label = dark ? 'Use light theme' : 'Use dark theme';
  return <button className="btn btn-icon btn-ghost shrink-0" aria-label={label} title={label} onClick={() => {
    const theme = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    setDark(!dark);
    try { localStorage.setItem('woodyard-theme', theme); } catch { /* Keep the choice for this tab. */ }
  }}>
    <Icon aria-hidden="true" />
  </button>;
}
