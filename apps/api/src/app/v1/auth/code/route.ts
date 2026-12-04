import { requestCodeBody } from '@dhondo/shared';
import { json, readBody, route } from '@/lib/http';
import { sendSignInCode } from '@/modules/auth/code.service';
import { clientIp, requireInternal } from '@/modules/auth/guard';

/** Step 1 of sign-in: email someone a 6-digit code. */
export const POST = route(async (request) => {
  requireInternal(request);
  const { email, app } = await readBody(request, requestCodeBody);
  return json(await sendSignInCode(email, app, clientIp(request)));
});
