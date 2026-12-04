import { json } from '@/lib/http';

/** Any path the api doesn't have: a JSON 404 instead of an HTML page. */
const notFound = () =>
  json({ error: { code: 'not_found', message: 'There is nothing at this address.' } }, { status: 404 });

export { notFound as GET, notFound as POST, notFound as PATCH, notFound as PUT, notFound as DELETE };
