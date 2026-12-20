import { existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get(ConfigService);

  // All API routes live under /api (matches the Vite dev proxy and apiFetch in the frontend).
  app.setGlobalPrefix('api');

  const corsOrigin = config.get<string>('CORS_ORIGIN') ?? 'http://localhost:5173';
  app.enableCors({
    origin: corsOrigin.split(',').map((item) => item.trim()),
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // In Databricks Apps, serve the built Vite frontend from the same NestJS
  // process (single service on DATABRICKS_APP_PORT). Locally, Vite still serves
  // the UI on :5173 and proxies /api to this server.
  const frontendDist = join(__dirname, '..', '..', 'dist');
  if (existsSync(join(frontendDist, 'index.html'))) {
    app.useStaticAssets(frontendDist);
    app.use((req: Request, res: Response, next: NextFunction) => {
      // Only serve the SPA shell for browser navigation requests; API routes
      // must continue to NestJS and missing static files must 404.
      if (
        req.method !== 'GET' ||
        req.path.startsWith('/api') ||
        extname(req.path) !== ''
      ) {
        next();
        return;
      }
      res.sendFile(join(frontendDist, 'index.html'));
    });
  }

  app.enableShutdownHooks();

  // Databricks Apps assigns a dynamic port via DATABRICKS_APP_PORT and requires
  // binding to 0.0.0.0. PORT is kept as the local dev fallback.
  const port = Number(
    config.get<string>('DATABRICKS_APP_PORT') ??
      config.get<string>('PORT') ??
      3000,
  );
  await app.listen(port, '0.0.0.0');
  Logger.log(`Planora app running on 0.0.0.0:${port}`, 'Bootstrap');
}

void bootstrap();
