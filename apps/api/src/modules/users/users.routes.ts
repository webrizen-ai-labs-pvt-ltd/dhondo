import { publicUserSchema, sessionInfoSchema, updateMeBodySchema } from '@dhondo/shared';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { requestContext } from '../../lib/request-context.ts';
import { getAuth, requireAuth } from '../auth/require-auth.ts';
import {
  deleteAccount,
  getPublicUser,
  listActiveSessions,
  revokeOwnSession,
  updateUser,
} from './users.service.ts';

const tags = ['Me'];
const security = [{ bearerAuth: [] }];

export const usersRoutes: FastifyPluginAsyncZod = async (app) => {
  // Every route here needs a logged-in user.
  app.addHook('preHandler', requireAuth());

  app.get(
    '/me',
    {
      schema: {
        tags,
        security,
        summary: 'My profile and roles',
        response: { 200: publicUserSchema },
      },
    },
    async (request) => getPublicUser(app.db, getAuth(request).userId),
  );

  app.patch(
    '/me',
    {
      schema: {
        tags,
        security,
        summary: 'Update my name, phone or language',
        body: updateMeBodySchema,
        response: { 200: publicUserSchema },
      },
    },
    async (request) => updateUser(app.db, getAuth(request).userId, request.body),
  );

  app.delete(
    '/me',
    {
      schema: {
        tags,
        security,
        summary: 'Delete my account',
        description: 'Wipes personal data and logs out every device. Cannot be undone.',
        response: { 204: z.null() },
      },
    },
    async (request, reply) => {
      await deleteAccount(app.db, getAuth(request).userId, requestContext(request));
      return reply.code(204).send(null);
    },
  );

  app.get(
    '/me/sessions',
    {
      schema: {
        tags,
        security,
        summary: 'Devices I am logged in on',
        response: { 200: z.array(sessionInfoSchema) },
      },
    },
    async (request) => {
      const { userId, sessionId } = getAuth(request);
      return listActiveSessions(app.db, userId, sessionId);
    },
  );

  app.delete(
    '/me/sessions/:id',
    {
      schema: {
        tags,
        security,
        summary: 'Log out one of my devices',
        params: z.object({ id: z.uuid() }),
        response: { 204: z.null() },
      },
    },
    async (request, reply) => {
      await revokeOwnSession(
        app.db,
        getAuth(request).userId,
        request.params.id,
        requestContext(request),
      );
      return reply.code(204).send(null);
    },
  );
};
