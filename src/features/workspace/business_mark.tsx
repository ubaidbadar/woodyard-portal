import Photo from '../shared/photo';
import { useWorkspace } from './workspace';

/** The business's logo, or WoodYard's until one is uploaded. */
export default function BusinessMark({ className = 'size-10' }: { className?: string }) {
  const { base, business } = useWorkspace();
  const look = `shrink-0 rounded-full ${className}`;
  return business.logoPhotoId ? <Photo base={base} id={business.logoPhotoId} alt="" className={look} /> : <img src="/logo.svg" alt="" className={look} />;
}
