/**
 * Datos iniciales (idempotente: se puede ejecutar varias veces).
 * Uso: npm run db:seed
 */
import 'dotenv/config';
import { PrismaClient, RoleType } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

const users = [
  { email: 'admin@unihelp.edu', password: 'Admin123!', fullName: 'Administrador UniHelp', role: RoleType.ADMIN },
  { email: 'tecnico@unihelp.edu', password: 'Tecnico123!', fullName: 'Técnico de Soporte', role: RoleType.TECHNICIAN },
  { email: 'solicitante@unihelp.edu', password: 'Solicitante123!', fullName: 'Docente Solicitante', role: RoleType.SOLICITANT },
];

const categories = [
  { name: 'Equipo de cómputo', description: 'PCs, laptops, periféricos' },
  { name: 'Red e Internet', description: 'Wi-Fi, cableado, conectividad' },
  { name: 'Proyector / Audiovisual', description: 'Proyectores, pantallas, audio' },
  { name: 'Mobiliario e infraestructura', description: 'Sillas, mesas, puertas, iluminación' },
];

const locations = [
  { building: 'Edificio A', roomOrArea: 'Aula 101' },
  { building: 'Edificio A', roomOrArea: 'Laboratorio de Cómputo 1' },
  { building: 'Edificio B', roomOrArea: 'Sala de Maestros' },
  { building: 'Biblioteca', roomOrArea: 'Planta baja' },
];

async function main() {
  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: {},
      create: { ...u, password: await bcrypt.hash(u.password, 10) },
    });
  }
  for (const c of categories) {
    await prisma.category.upsert({ where: { name: c.name }, update: {}, create: c });
  }
  for (const l of locations) {
    const exists = await prisma.location.findFirst({ where: l });
    if (!exists) await prisma.location.create({ data: l });
  }
  console.log('Seed listo. Usuarios de prueba:');
  users.forEach((u) => console.log(`  ${u.role.padEnd(10)} ${u.email} / ${u.password}`));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
