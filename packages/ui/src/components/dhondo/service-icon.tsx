import {
  Brush01,
  Car01,
  Droplets01,
  Home02,
  Monitor01,
  PaintPour,
  Scissors01,
  Snowflake01,
  Stars02,
  Tool01,
  Tool02,
  Truck01,
  Zap,
} from '@untitledui/icons';
import type { FC, SVGProps } from 'react';
import type { ServiceIcon as ServiceIconName } from '@dhondo/shared';

/** The icon component for each service icon name admins can pick. */
export const SERVICE_ICON_COMPONENTS: Record<ServiceIconName, FC<SVGProps<SVGSVGElement>>> = {
  droplets: Droplets01,
  zap: Zap,
  snowflake: Snowflake01,
  home: Home02,
  tool: Tool02,
  wrench: Tool01,
  scissors: Scissors01,
  brush: Brush01,
  paint: PaintPour,
  car: Car01,
  sparkles: Stars02,
  monitor: Monitor01,
  truck: Truck01,
};

/** A service's icon by name. Unknown names fall back to a tool. */
export function ServiceIcon({ name, className }: { name: string; className?: string }) {
  const Icon = SERVICE_ICON_COMPONENTS[name as ServiceIconName] ?? Tool02;
  return <Icon className={className} aria-hidden />;
}
