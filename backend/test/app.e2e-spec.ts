import request from 'supertest';
import { readdirSync } from 'node:fs';
import { NestExpressApplication } from '@nestjs/platform-express';
import { RoleType } from '@prisma/client';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { createTestApp, createUser, login, resetDb } from './helpers.js';

describe('UniHelp API (e2e)', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let http: ReturnType<typeof request>;
  let adminT: string, techT: string, tech2T: string, solT: string, sol2T: string;
  let tech: { id: string };
  let categoryId: string, locationId: string;

  const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
    http = request(app.getHttpServer());
    await resetDb(prisma);
    await createUser(prisma, RoleType.ADMIN, 'admin@test.edu');
    tech = await createUser(prisma, RoleType.TECHNICIAN, 'tech@test.edu');
    await createUser(prisma, RoleType.TECHNICIAN, 'tech2@test.edu');
    await createUser(prisma, RoleType.SOLICITANT, 'sol@test.edu');
    await createUser(prisma, RoleType.SOLICITANT, 'sol2@test.edu');
    await createUser(prisma, RoleType.SOLICITANT, 'off@test.edu', 'Password123!', false);
    [adminT, techT, tech2T, solT, sol2T] = await Promise.all(
      ['admin', 'tech', 'tech2', 'sol', 'sol2'].map((u) => login(app, `${u}@test.edu`)),
    );
  });

  afterAll(async () => {
    await app.close();
  });

  describe('auth', () => {
    it('registra solicitantes y devuelve token', async () => {
      const res = await http.post('/api/auth/register').send({
        email: 'Nuevo@Test.edu',
        password: 'Password123!',
        fullName: 'Nuevo Usuario',
      });
      expect(res.status).toBe(201);
      expect(res.body.accessToken).toBeTruthy();
      expect(res.body.user).toMatchObject({ email: 'nuevo@test.edu', role: 'SOLICITANT' });
      expect(res.body.user.password).toBeUndefined();
    });

    it('rechaza correo duplicado y datos inválidos', async () => {
      await http.post('/api/auth/register').send({ email: 'sol@test.edu', password: 'Password123!', fullName: 'X Y Z' }).expect(409);
      await http.post('/api/auth/register').send({ email: 'malo', password: '1', fullName: '' }).expect(400);
    });

    it('no permite elegir rol al registrarse', async () => {
      await http
        .post('/api/auth/register')
        .send({ email: 'hack@test.edu', password: 'Password123!', fullName: 'Hacker', role: 'ADMIN' })
        .expect(400);
    });

    it('login incorrecto → 401; usuario inactivo → 401', async () => {
      await http.post('/api/auth/login').send({ email: 'sol@test.edu', password: 'mal' }).expect(401);
      await http.post('/api/auth/login').send({ email: 'off@test.edu', password: 'Password123!' }).expect(401);
    });

    it('/auth/me requiere token', async () => {
      await http.get('/api/auth/me').expect(401);
      const res = await http.get('/api/auth/me').set(auth(solT)).expect(200);
      expect(res.body.email).toBe('sol@test.edu');
    });
  });

  describe('usuarios y catálogos (RBAC)', () => {
    it('solo admin gestiona usuarios', async () => {
      await http.get('/api/users').set(auth(solT)).expect(403);
      await http.get('/api/users').set(auth(techT)).expect(403);
      const res = await http.get('/api/users/technicians').set(auth(adminT)).expect(200);
      expect(res.body).toHaveLength(2);
    });

    it('admin crea categoría y ubicación; solicitante no', async () => {
      await http.post('/api/categories').set(auth(solT)).send({ name: 'Red' }).expect(403);
      const cat = await http.post('/api/categories').set(auth(adminT)).send({ name: 'Red' }).expect(201);
      await http.post('/api/categories').set(auth(adminT)).send({ name: 'Red' }).expect(409);
      const loc = await http
        .post('/api/locations')
        .set(auth(adminT))
        .send({ building: 'A', roomOrArea: '101' })
        .expect(201);
      categoryId = cat.body.id;
      locationId = loc.body.id;
      const list = await http.get('/api/categories').set(auth(solT)).expect(200);
      expect(list.body).toHaveLength(1);
    });
  });

  describe('flujo de reportes', () => {
    const newReport = (t: string, title = 'Proyector no enciende') =>
      http
        .post('/api/reports')
        .set(auth(t))
        .send({ title, description: 'El proyector del aula 101 no enciende', categoryId, locationId, priority: 'HIGH' });

    it('Crear → Asignar → Resolver → Calificar', async () => {
      const created = await newReport(solT).expect(201);
      const id = created.body.id;
      expect(created.body.status).toBe('PENDING');

      await http.get(`/api/reports/${id}`).set(auth(sol2T)).expect(404);

      await http.patch(`/api/reports/${id}/assign`).set(auth(adminT)).send({ technicianId: tech.id }).expect(200);

      // Otro técnico no puede tocarlo ni verlo.
      await http.patch(`/api/reports/${id}/status`).set(auth(tech2T)).send({ status: 'IN_PROGRESS' }).expect(403);

      await http.patch(`/api/reports/${id}/status`).set(auth(techT)).send({ status: 'IN_PROGRESS' }).expect(200);

      // RN-01: el solicitante ya no puede cancelar.
      await http.patch(`/api/reports/${id}/cancel`).set(auth(solT)).send({}).expect(400);
      // Tampoco calificar antes de resolver.
      await http.patch(`/api/reports/${id}/rate`).set(auth(solT)).send({ rating: 5 }).expect(400);

      await http
        .patch(`/api/reports/${id}/status`)
        .set(auth(techT))
        .send({ status: 'WAITING_PARTS' })
        .expect(400); // requiere justificación
      await http
        .patch(`/api/reports/${id}/status`)
        .set(auth(techT))
        .send({ status: 'RESOLVED', comment: 'Se cambió la lámpara' })
        .expect(200);

      // Cerrado: el técnico ya no puede modificarlo, el admin sí.
      await http.patch(`/api/reports/${id}/status`).set(auth(techT)).send({ status: 'IN_PROGRESS' }).expect(400);

      await http.patch(`/api/reports/${id}/rate`).set(auth(solT)).send({ rating: 9 }).expect(400);
      const rated = await http.patch(`/api/reports/${id}/rate`).set(auth(solT)).send({ rating: 5, comment: 'Rápido' }).expect(200);
      expect(rated.body.rating).toBe(5);
      await http.patch(`/api/reports/${id}/rate`).set(auth(solT)).send({ rating: 4 }).expect(400);

      const detail = await http.get(`/api/reports/${id}`).set(auth(solT)).expect(200);
      expect(detail.body.logs.map((l: { action: string }) => l.action)).toEqual([
        'CREATED',
        'ASSIGNED',
        'STATUS_CHANGED',
        'STATUS_CHANGED',
        'RATED',
      ]);

      await http.patch(`/api/reports/${id}/status`).set(auth(adminT)).send({ status: 'IN_PROGRESS' }).expect(200);
    });

    it('null en campos obligatorios → 400, no 500', async () => {
      const { body } = await newReport(solT, 'Teclado sin respuesta').expect(201);
      await http.patch(`/api/reports/${body.id}`).set(auth(solT)).send({ title: null }).expect(400);
      await http.patch(`/api/categories/${categoryId}`).set(auth(adminT)).send({ name: null }).expect(400);
      const users = await http.get('/api/users').set(auth(adminT)).expect(200);
      await http.patch(`/api/users/${users.body[0].id}`).set(auth(adminT)).send({ fullName: null }).expect(400);
      await http.delete(`/api/reports/${body.id}`).set(auth(adminT)).expect(200);
    });

    it('solicitante cancela y edita solo en Pendiente', async () => {
      const { body } = await newReport(solT, 'Silla rota en sala').expect(201);
      await http.patch(`/api/reports/${body.id}`).set(auth(sol2T)).send({ title: 'Cambio ajeno' }).expect(403);
      await http.patch(`/api/reports/${body.id}`).set(auth(solT)).send({ title: 'Silla rota (2)' }).expect(200);
      const res = await http.patch(`/api/reports/${body.id}/cancel`).set(auth(solT)).send({}).expect(200);
      expect(res.body.status).toBe('CANCELLED');
      await http.patch(`/api/reports/${body.id}`).set(auth(solT)).send({ title: 'Ya no' }).expect(400);
    });

    it('técnico toma un pendiente de la bolsa; un segundo técnico ya no puede', async () => {
      const { body } = await newReport(solT, 'Sin internet en lab').expect(201);
      const pool = await http.get('/api/reports?scope=pool').set(auth(tech2T)).expect(200);
      expect(pool.body.map((r: { id: string }) => r.id)).toContain(body.id);
      await http.patch(`/api/reports/${body.id}/take`).set(auth(tech2T)).expect(200);
      await http.patch(`/api/reports/${body.id}/take`).set(auth(techT)).expect(400);
      await http.get(`/api/reports/${body.id}`).set(auth(techT)).expect(404);
    });

    it('cada rol ve solo lo suyo', async () => {
      const sol2 = await http.get('/api/reports').set(auth(sol2T)).expect(200);
      expect(sol2.body).toHaveLength(0);
      const all = await http.get('/api/reports').set(auth(adminT)).expect(200);
      expect(all.body.length).toBe(3);
      await http.post('/api/reports').set(auth(techT)).send({}).expect(403);
    });

    it('comentarios y adjuntos solo para participantes', async () => {
      const { body } = await newReport(solT, 'Monitor parpadea').expect(201);
      await http.post(`/api/reports/${body.id}/comments`).set(auth(sol2T)).send({ comment: 'hola' }).expect(403);
      await http.post(`/api/reports/${body.id}/comments`).set(auth(solT)).send({ comment: 'Es urgente' }).expect(201);
      const before = readdirSync(process.env.UPLOADS_DIR!).length;
      await http
        .post(`/api/reports/${body.id}/attachments`)
        .set(auth(sol2T))
        .attach('file', Buffer.from([0x89, 0x50]), { filename: 'ajeno.png', contentType: 'image/png' })
        .expect(403);
      expect(readdirSync(process.env.UPLOADS_DIR!).length).toBe(before);
      await http
        .post(`/api/reports/${body.id}/attachments`)
        .set(auth(solT))
        .attach('file', Buffer.from('no es imagen'), { filename: 'x.txt', contentType: 'text/plain' })
        .expect(400);
      const ok = await http
        .post(`/api/reports/${body.id}/attachments`)
        .set(auth(solT))
        .attach('file', Buffer.from([0x89, 0x50, 0x4e, 0x47]), { filename: 'foto.png', contentType: 'image/png' })
        .expect(201);
      expect(ok.body.attachments[0]).toMatchObject({ fileName: 'foto.png', fileType: 'image/png' });
      await http.get(ok.body.attachments[0].fileUrl).expect(200);
    });

    it('dashboard solo admin', async () => {
      await http.get('/api/dashboard/stats').set(auth(techT)).expect(403);
      const res = await http.get('/api/dashboard/stats').set(auth(adminT)).expect(200);
      expect(res.body.total).toBe(4);
      expect(res.body.avgRating).toBe(5);
      expect(res.body.byStatus.CANCELLED).toBe(1);
    });

    it('admin desactiva un usuario y su token deja de servir', async () => {
      const users = await http.get('/api/users?role=SOLICITANT').set(auth(adminT)).expect(200);
      const sol2 = users.body.find((u: { email: string }) => u.email === 'sol2@test.edu');
      await http.delete(`/api/users/${sol2.id}`).set(auth(adminT)).expect(200);
      await http.get('/api/reports').set(auth(sol2T)).expect(401);
    });
  });
});
