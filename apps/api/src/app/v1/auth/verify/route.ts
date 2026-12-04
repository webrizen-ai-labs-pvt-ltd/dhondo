import { verifyCodeBody } from '@dhondo/shared';
import { json, readBody, route } from '@/lib/http';
import { verifySignInCode } from '@/modules/auth/code.service';
import { clientIp, requireInternal } from '@/modules/auth/guard';

/** Step 2 of sign-in: check the code, start a session, hand back a pass. */
export const POST = route(async (request) => {
  requireInternal(request);
  const body = await readBody(request, verifyCodeBody);
  const result = await verifySignInCode({
    ...body,
    device: body.device ?? null,
    ip: clientIp(request),
  });
  return json(result);
});
