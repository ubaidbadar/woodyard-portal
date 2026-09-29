import { useState } from 'react';
import { User } from 'lucide-react';

export interface AvatarProps {
  src?: string;
  alt?: string;
  initials?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

export default function Avatar({
  src,
  alt = 'Avatar',
  initials,
  size = 'md',
  className = ''
}: AvatarProps) {
  const [imageError, setImageError] = useState(false);

  const sizeClasses = {
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-xl',
  };

  const iconSizes = {
    sm: 14,
    md: 18,
    lg: 20,
    xl: 28,
  };

  const showInitials = !src || imageError;

  return (
    <div
      className={`relative inline-flex items-center justify-center overflow-hidden rounded-full bg-gold/10 border border-gold/20 shrink-0 ${sizeClasses[size]} ${className}`}
    >
      {!showInitials && src ? (
        <img
          src={src}
          alt={alt}
          onError={() => setImageError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="font-medium text-gold uppercase">
          {initials ? initials.substring(0, 2) : <User size={iconSizes[size]} />}
        </span>
      )}
    </div>
  );
}
