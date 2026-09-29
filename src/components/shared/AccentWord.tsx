import type { ReactNode } from 'react';

interface AccentWordProps {
  children: ReactNode;
}

export default function AccentWord({ children }: AccentWordProps) {
  return (
    <em className="font-serif italic text-gold font-medium">
      {children}
    </em>
  );
}
