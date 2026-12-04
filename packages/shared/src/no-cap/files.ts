/**
 * Uploaded files (photos only, for now). They live in MongoDB GridFS and are
 * only ever served through the api, which checks who is asking.
 *
 *   avatar     - a Captain's profile photo. Any signed-in person can see it.
 *   id-front   - a photo of a Captain's ID. Only the Captain and admins; deleted once an admin decides.
 *   id-selfie  - a selfie to compare with the ID. Same rules as id-front.
 *   job-photo  - a customer's photo of the problem. The customer, admins and approved Captains.
 */
export const FILE_KINDS = ['avatar', 'id-front', 'id-selfie', 'job-photo'] as const;
export type FileKind = (typeof FILE_KINDS)[number];

export const isFileKind = (value: unknown): value is FileKind =>
  typeof value === 'string' && (FILE_KINDS as readonly string[]).includes(value);

export const UPLOAD_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
/** Photos are shrunk in the browser first, so this is generous. */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export interface FileInfo {
  id: string;
  kind: FileKind;
  contentType: string;
  size: number;
}
