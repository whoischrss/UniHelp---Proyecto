import { ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import helmet from 'helmet';
import { mkdirSync } from 'node:fs';
import { UPLOADS_DIR } from './uploads.js';

/** Configuración compartida entre main.ts y las pruebas E2E. */
export function setupApp(app: NestExpressApplication) {
  app.setGlobalPrefix('api', { exclude: ['/'] });
  app.use(
    helmet({
      // Permite que el frontend (otro origen) muestre imágenes adjuntas.
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  const origins = (process.env.CORS_ORIGIN ?? 'http://localhost:5173,http://localhost:8080')
    .split(',')
    .map((o) => o.trim());
  app.enableCors({ origin: origins, credentials: true });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  mkdirSync(UPLOADS_DIR, { recursive: true });
  app.useStaticAssets(UPLOADS_DIR, { prefix: '/uploads/' });
}
