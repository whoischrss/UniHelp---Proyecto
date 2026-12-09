import { Test } from '@nestjs/testing';
import { NestExpressApplication } from '@nestjs/platform-express';
import * as bcrypt from 'bcrypt';
import { RoleType } from '@prisma/client';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { setupApp } from '../src/common/setup-app.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

export async function createTestApp() {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  setupApp(app);
  await app.init();
  const prisma = app.get(PrismaService);
  return { app, prisma };
}

export async function resetDb(prisma: PrismaService) {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE attachments, report_logs, reports, categories, locations, users RESTART IDENTITY CASCADE',
  );
}

export async function createUser(
  prisma: PrismaService,
  role: RoleType,
  email: string,
  password = 'Password123!',
  isActive = true,
) {
  return prisma.user.create({
    data: { email, role, isActive, fullName: `${role} ${email}`, password: await bcrypt.hash(password, 4) },
  });
}

export async function login(app: NestExpressApplication, email: string, password = 'Password123!') {
  const res = await request(app.getHttpServer()).post('/api/auth/login').send({ email, password });
  return res.body.accessToken as string;
}
