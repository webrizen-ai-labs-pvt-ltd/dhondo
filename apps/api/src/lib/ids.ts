import { ObjectId } from 'mongodb';
import { ApiError } from './http';

/** Turns an id from a URL or body into an ObjectId, or a clean 404. */
export function toObjectId(id: string, what = 'thing'): ObjectId {
  if (!ObjectId.isValid(id) || id.length !== 24) throw new ApiError(404, 'not_found', `No ${what} with that id.`);
  return new ObjectId(id);
}

export const hex = (id: ObjectId | null | undefined): string | null => id?.toHexString() ?? null;
