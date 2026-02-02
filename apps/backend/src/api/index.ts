import Fastify from 'fastify';
import cors from '@fastify/cors';
import { config } from '../config/index.js';
import { eventJsonSchema, eventAttemptJsonSchema } from './schemas/events.js';
import { ruleJsonSchema } from './schemas/rules.js';
import { eventsRoutes } from './routes/events.js';
import { rulesRoutes } from './routes/rules.js';
import { healthRoutes } from './routes/health.js';

export async function buildApp() {
  const app = Fastify({
    logger: {
      level: config.nodeEnv === 'development' ? 'info' : 'warn',
    },
  });

  app.addSchema(eventJsonSchema);
  app.addSchema(eventAttemptJsonSchema);
  app.addSchema(ruleJsonSchema);

  await app.register(cors, {
    origin: true,
    credentials: true,
  });

  await app.register(healthRoutes, { prefix: '/api' });
  await app.register(eventsRoutes, { prefix: '/api' });
  await app.register(rulesRoutes, { prefix: '/api' });

  app.setErrorHandler((error, request, reply) => {
    app.log.error(error);

    if (error.validation) {
      return reply.status(400).send({
        error: 'Validation Error',
        details: error.validation,
      });
    }

    return reply.status(error.statusCode || 500).send({
      error: error.message || 'Internal Server Error',
    });
  });

  return app;
}
