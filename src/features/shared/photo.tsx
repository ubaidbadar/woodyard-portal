import { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { photoUrl } from '../../data/photos';

/** A saved picture by id, read once per visit. */
export default function Photo({ base, id, alt, className = '' }: { base: string; id: string; alt: string; className?: string }) {
  const [loaded, setLoaded] = useState<{ id: string; url: string | null }>();
  useEffect(() => {
    let active = true;
    void photoUrl(base, id).then((url) => { if (active) setLoaded({ id, url }); });
    return () => { active = false; };
  }, [base, id]);
  const url = loaded?.id === id ? loaded.url : null;
  return url ? <img src={url} alt={alt} className={`object-cover ${className}`} />
    : <span role="img" aria-label={alt} className={`inline-flex items-center justify-center bg-bone text-muted ${className}`}><ImageIcon aria-hidden="true" /></span>;
}
