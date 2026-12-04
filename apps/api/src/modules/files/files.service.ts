import { ObjectId } from 'mongodb';
import { isFileKind, MAX_UPLOAD_BYTES, type FileInfo, type FileKind } from '@dhondo/shared';
import { db, type FileMeta, type UserDoc } from '../../lib/db';
import { ApiError } from '../../lib/http';
import { rateLimit } from '../../lib/rate-limit';

const HOUR = 60 * 60;

/** Who may upload each kind. */
const UPLOAD_ROLE: Record<FileKind, 'captain' | 'customer'> = {
  avatar: 'captain',
  'id-front': 'captain',
  'id-selfie': 'captain',
  'job-photo': 'customer',
};

/** Trust the bytes, not the name or the browser's content type. */
function sniffImage(bytes: Uint8Array): string | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'image/jpeg';
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return 'image/png';
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.slice(from, to));
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'image/webp';
  return null;
}

/** Stores one photo from a multipart form (fields: file, kind). */
export async function uploadFile(user: UserDoc, form: FormData): Promise<FileInfo> {
  const kind = form.get('kind');
  const file = form.get('file');
  if (!isFileKind(kind)) throw new ApiError(400, 'invalid_input', 'Say what kind of photo this is.');
  if (!(file instanceof Blob) || file.size === 0) throw new ApiError(400, 'invalid_input', 'Choose a photo to upload.');
  if (!user.roles.includes(UPLOAD_ROLE[kind])) throw new ApiError(403, 'forbidden', "You can't upload this kind of photo.");
  if (file.size > MAX_UPLOAD_BYTES) throw new ApiError(413, 'too_large', 'That photo is too big. Use one under 5 MB.');

  await rateLimit(`upload:${user._id.toHexString()}`, 60, HOUR);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType = sniffImage(bytes);
  if (!contentType) throw new ApiError(400, 'not_an_image', 'Upload a photo (JPEG, PNG or WebP).');

  const { files } = await db();
  const id = new ObjectId();
  const metadata: FileMeta = { ownerId: user._id, kind, contentType };
  await new Promise<void>((resolve, reject) => {
    const stream = files.openUploadStreamWithId(id, `${kind}-${id.toHexString()}`, { metadata });
    stream.once('finish', () => resolve());
    stream.once('error', reject);
    stream.end(Buffer.from(bytes));
  });
  return { id: id.toHexString(), kind, contentType, size: bytes.byteLength };
}

async function findMeta(id: ObjectId): Promise<FileMeta | null> {
  const { files } = await db();
  const doc = await files.find({ _id: id }).limit(1).next();
  return (doc?.metadata as FileMeta | undefined) ?? null;
}

/**
 * Makes sure a file someone wants to attach (to a profile or a job) is theirs
 * and of the right kind, so nobody can point at another person's photo.
 */
export async function assertOwnFile(id: ObjectId, owner: ObjectId, kind: FileKind) {
  const meta = await findMeta(id);
  if (!meta || !meta.ownerId.equals(owner) || meta.kind !== kind) {
    throw new ApiError(400, 'unknown_file', 'One of the photos is missing. Upload it again.');
  }
}

/**
 * Sends a photo to someone allowed to see it:
 *   avatar    - anyone signed in
 *   id-*      - its owner and admins
 *   job-photo - its owner, admins, and approved Captains
 */
export async function readFile(viewer: UserDoc, id: ObjectId): Promise<Response> {
  const meta = await findMeta(id);
  const notFound = new ApiError(404, 'not_found', 'No photo with that id.');
  if (!meta) throw notFound;

  const isOwner = meta.ownerId.equals(viewer._id);
  const isAdmin = viewer.roles.includes('admin');
  let allowed = isOwner || isAdmin || meta.kind === 'avatar';
  if (!allowed && meta.kind === 'job-photo' && viewer.roles.includes('captain')) {
    const profile = await (await db()).captainProfiles.findOne({ _id: viewer._id }, { projection: { status: 1 } });
    allowed = profile?.status === 'approved';
  }
  // Same answer as "doesn't exist", so ids can't be probed.
  if (!allowed) throw notFound;

  const { files } = await db();
  const chunks: Buffer[] = [];
  for await (const chunk of files.openDownloadStream(id)) chunks.push(chunk as Buffer);
  return new Response(Buffer.concat(chunks), {
    headers: {
      'content-type': meta.contentType,
      'cache-control': 'private, max-age=3600',
      'x-content-type-options': 'nosniff',
    },
  });
}

/** Removes a file for good (e.g. ID photos once a Captain has been reviewed). Missing is fine. */
export async function deleteFile(id: ObjectId | null | undefined) {
  if (!id) return;
  await (await db()).files.delete(id).catch(() => {});
}
