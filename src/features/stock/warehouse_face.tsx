import { Warehouse as WarehouseIcon } from 'lucide-react';
import type { Warehouse } from '../../data/model';
import Photo from '../shared/photo';
import { useWorkspace } from '../workspace/workspace';

/** A warehouse's round photo, or the warehouse icon. */
export default function WarehouseFace({ warehouse: w }: { warehouse: Warehouse }) {
  const { base } = useWorkspace();
  return w.photo ? <Photo base={base} id={w.photo} alt={w.name} className="size-11 shrink-0 rounded-full" /> : <span className="icon-tile size-11"><WarehouseIcon aria-hidden="true" /></span>;
}
