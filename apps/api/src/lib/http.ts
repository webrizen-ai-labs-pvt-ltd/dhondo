import type { ApiErrorBody } from '@dhondo/shared';
import { z } from 'zod';

/** An error that is safe to show to the person using the app. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
  }
}

export const json = <T>(data: T, init?: ResponseInit) => Response.json(data, init);

function errorResponse(status: number, body: ApiErrorBody['error']) {
  return Response.json({ error: body } satisfies ApiErrorBody, { status });
}

type Handler<Ctx> = (request: Request, context: Ctx) => Promise<Response>;

/**
 * Wraps every route handler: known errors become clean JSON, anything else is
 * logged and hidden behind a generic message.
 */
export function route<Ctx = unknown>(handler: Handler<Ctx>): Handler<Ctx> {
  return async (request, context) => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof ApiError) {
        return errorResponse(error.status, {
          code: error.code,
          message: error.message,
          ...(error.fields && { fields: error.fields }),
        });
      }
      if (error instanceof z.ZodError) {
        const fields: Record<string, string> = {};
        for (const issue of error.issues) fields[issue.path.join('.') || 'body'] ??= issue.message;
        return errorResponse(400, {
          code: 'invalid_input',
          message: Object.values(fields)[0] ?? 'Check what you entered.',
          fields,
        });
      }
      console.error('[api] unexpected error', error);
      return errorResponse(500, {
        code: 'server_error',
        message: 'Something broke on our side. Try again in a moment.',
      });
    }
  };
}

export async function readBody<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new ApiError(400, 'invalid_json', 'The request body must be JSON.');
  }
  return schema.parse(raw);
}

export function readQuery<T>(request: Request, schema: z.ZodType<T>): T {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  return schema.parse(params);
}
