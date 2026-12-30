import type { FastifyPluginAsync } from 'fastify';
import { WhatsAppError } from '../integrations/whatsapp.js';
import type { makeWhatsApp } from '../integrations/whatsapp.js';

export function makeWhatsAppRoutes({ receive }: ReturnType<typeof makeWhatsApp>): FastifyPluginAsync {
  return async app => {
    app.post('/webhooks/whatsapp', async (request, reply) => {
      try {
        await receive(request.headers['x-webhook-secret'], request.body);
        return reply.code(202).send({ accepted: true });
      } catch (error) {
        if (!(error instanceof WhatsAppError)) throw error;
        return reply.code(error.status).send({
          error: { code: error.code, message: error.message },
          requestId: request.id
        });
      }
    });
  };
}
