import type { ObjectId } from 'mongodb';
import { ObjectId as Oid } from 'mongodb';
import {
  slugify,
  type Catalog,
  type CityBody,
  type CityInfo,
  type ServiceBody,
  type ServiceInfo,
  type UpdateCityBody,
  type UpdateServiceBody,
} from '@dhondo/shared';
import { db, type CityDoc, type ServiceDoc } from '../../lib/db';
import { ApiError } from '../../lib/http';

export const toServiceInfo = (s: ServiceDoc): ServiceInfo => ({
  id: s._id.toHexString(),
  slug: s.slug,
  name: s.name,
  hindi: s.hindi,
  icon: s.icon,
  active: s.active,
  order: s.order,
});

export const toCityInfo = (c: CityDoc): CityInfo => ({
  id: c._id.toHexString(),
  slug: c.slug,
  name: c.name,
  state: c.state,
  active: c.active,
});

/** Everything, sorted. `activeOnly` for customers and Captains; admins see it all. */
export async function getCatalog(activeOnly: boolean): Promise<Catalog> {
  const { services, cities } = await db();
  const filter = activeOnly ? { active: true } : {};
  const [s, c] = await Promise.all([
    services.find(filter).sort({ order: 1, name: 1 }).toArray(),
    // Captains may sign up in cities that are not live yet, so they get every city.
    cities.find({}).sort({ active: -1, name: 1 }).toArray(),
  ]);
  return { services: s.map(toServiceInfo), cities: c.map(toCityInfo) };
}

export async function findService(id: ObjectId, mustBeActive = true): Promise<ServiceDoc> {
  const service = await (await db()).services.findOne({ _id: id });
  if (!service || (mustBeActive && !service.active)) {
    throw new ApiError(400, 'unknown_service', 'That service is not available.');
  }
  return service;
}

export async function findCity(id: ObjectId, mustBeLive = false): Promise<CityDoc> {
  const city = await (await db()).cities.findOne({ _id: id });
  if (!city) throw new ApiError(400, 'unknown_city', 'That city is not on Dhondo.');
  if (mustBeLive && !city.active) {
    throw new ApiError(400, 'city_not_live', `Dhondo isn't live in ${city.name} yet. We'll email you when it is.`);
  }
  return city;
}

/** Slugs must be unique; "Tailor" again becomes "tailor-2". */
async function freeSlug(kind: 'services' | 'cities', name: string, exceptId?: ObjectId) {
  const collection = (await db())[kind] as unknown as {
    findOne(filter: object): Promise<{ _id: ObjectId } | null>;
  };
  const base = slugify(name);
  for (let n = 1; n < 50; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const taken = await collection.findOne({ slug });
    if (!taken || (exceptId && taken._id.equals(exceptId))) return slug;
  }
  return `${base}-${Date.now()}`;
}

export async function createService(body: ServiceBody & { active: boolean; order: number }) {
  const { services } = await db();
  const now = new Date();
  const doc: ServiceDoc = {
    _id: new Oid(),
    slug: await freeSlug('services', body.name),
    name: body.name,
    hindi: body.hindi ?? null,
    icon: body.icon,
    active: body.active,
    order: body.order,
    createdAt: now,
    updatedAt: now,
  };
  await services.insertOne(doc);
  return toServiceInfo(doc);
}

export async function updateService(id: ObjectId, change: UpdateServiceBody) {
  const { services } = await db();
  const set: Partial<ServiceDoc> = { updatedAt: new Date() };
  if (change.name !== undefined) {
    set.name = change.name;
    set.slug = await freeSlug('services', change.name, id);
  }
  if (change.hindi !== undefined) set.hindi = change.hindi ?? null;
  if (change.icon !== undefined) set.icon = change.icon;
  if (change.active !== undefined) set.active = change.active;
  if (change.order !== undefined) set.order = Number(change.order);
  const after = await services.findOneAndUpdate({ _id: id }, { $set: set }, { returnDocument: 'after' });
  if (!after) throw new ApiError(404, 'not_found', 'No service with that id.');
  return toServiceInfo(after);
}

export async function createCity(body: CityBody & { active: boolean }) {
  const { cities } = await db();
  const now = new Date();
  const doc: CityDoc = {
    _id: new Oid(),
    slug: await freeSlug('cities', body.name),
    name: body.name,
    state: body.state,
    active: body.active,
    createdAt: now,
    updatedAt: now,
  };
  await cities.insertOne(doc);
  return toCityInfo(doc);
}

export async function updateCity(id: ObjectId, change: UpdateCityBody) {
  const { cities } = await db();
  const set: Partial<CityDoc> = { updatedAt: new Date() };
  if (change.name !== undefined) {
    set.name = change.name;
    set.slug = await freeSlug('cities', change.name, id);
  }
  if (change.state !== undefined) set.state = change.state;
  if (change.active !== undefined) set.active = change.active;
  const after = await cities.findOneAndUpdate({ _id: id }, { $set: set }, { returnDocument: 'after' });
  if (!after) throw new ApiError(404, 'not_found', 'No city with that id.');
  return toCityInfo(after);
}
