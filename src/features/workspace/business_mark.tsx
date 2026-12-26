import Photo from '../shared/photo';
import { useWorkspace } from './workspace';

/** A business's logo, or WoodYard's until one is uploaded. */
export function LogoMark({ base, id, className = 'size-10' }: { base: string; id: string | null; className?: string }) {
  const look = `shrink-0 rounded-full ${className}`;
  return id ? <Photo base={base} id={id} alt="" className={look} /> : <img src="/logo.svg" alt="" className={look} />;
}

/** The logo of the open business. */
export default function BusinessMark({ className }: { className?: string }) {
  const { base, business } = useWorkspace();
  return <LogoMark base={base} id={business.logoPhotoId} className={className} />;
}
