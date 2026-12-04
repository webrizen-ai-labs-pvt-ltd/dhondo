import { ApiError, json, route } from '@/lib/http';
import { authenticate } from '@/modules/auth/guard';
import { uploadFile } from '@/modules/files/files.service';

/** Upload one photo: a multipart form with `file` and `kind`. */
export const POST = route(async (request) => {
  const { user } = await authenticate(request);
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    throw new ApiError(400, 'invalid_input', 'Send the photo as a form upload.');
  }
  return json({ file: await uploadFile(user, form) }, { status: 201 });
});
