import { useState } from 'react';
import { User } from 'lucide-react';

export interface AvatarProps {
  src?: string;
  alt?: string;
  initials?: string;
  className?: string;
}

/** Sized by font-size (a 2.5em circle): inherits it, or pass e.g. `className="text-xl"`. */
export default function Avatar({
  src,
  alt = 'Avatar',
  initials,
  className = '',
}: AvatarProps) {
  // Remembering which src failed resets the fallback automatically when src changes.
  const [failedSrc, setFailedSrc] = useState<string>();
  const shapeClasses = `inline-flex shrink-0 items-center justify-center overflow-hidden size-[2.5em] rounded-full border border-accent/20 bg-accent/10 ${className}`;

  if (src && failedSrc !== src) {
    return <img src={src} alt={alt} referrerPolicy="no-referrer" onError={() => setFailedSrc(src)} className={`object-cover ${shapeClasses}`} />;
  }

  return (
    <span role="img" aria-label={alt} className={`font-medium text-accent uppercase ${shapeClasses}`}>
      {initials ? (
        <span className="text-[0.875em]">{initials.substring(0, 2)}</span>
      ) : (
        <User className="size-[1.125em]" aria-hidden="true" />
      )}
    </span>
  );
}
