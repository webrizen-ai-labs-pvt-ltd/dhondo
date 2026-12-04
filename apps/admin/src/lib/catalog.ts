import type { Catalog } from '@dhondo/shared';
import { auth } from './auth';

/** Every service and city, including switched-off ones, with lookups by id. */
export async function adminCatalog() {
  const catalog = await auth.api<Catalog>('/v1/admin/catalog');
  const services = new Map(catalog.services.map((s) => [s.id, s]));
  const cities = new Map(catalog.cities.map((c) => [c.id, c]));
  return {
    ...catalog,
    serviceName: (id: string) => services.get(id)?.name ?? 'Unknown service',
    cityName: (id: string | null) => (id ? (cities.get(id)?.name ?? 'Unknown city') : null),
  };
}
