import { auth } from '@/lib/auth';

/** Photos (Captain avatars, ID photos, job photos), streamed from the api, which checks who may see them. */
export const GET = auth.fileRoute;
