import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { RoleType, User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

export type PublicUser = Omit<User, 'password'>;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /** Nunca se devuelve el hash de la contraseña. */
  toPublic(user: User): PublicUser {
    const { password: _password, ...rest } = user;
    return rest;
  }

  async findAll(role?: RoleType) {
    const users = await this.prisma.user.findMany({
      where: role ? { role } : undefined,
      orderBy: { createdAt: 'desc' },
    });
    return users.map((u) => this.toPublic(u));
  }

  async findTechnicians() {
    const users = await this.prisma.user.findMany({
      where: { role: RoleType.TECHNICIAN, isActive: true },
      orderBy: { fullName: 'asc' },
    });
    return users.map((u) => this.toPublic(u));
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Usuario no encontrado');
    return this.toPublic(user);
  }

  async create(dto: CreateUserDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('El correo ya está registrado');
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        fullName: dto.fullName,
        role: dto.role ?? RoleType.SOLICITANT,
        password: await bcrypt.hash(dto.password, 10),
      },
    });
    return this.toPublic(user);
  }

  async update(id: string, dto: UpdateUserDto, actorId: string) {
    await this.findOne(id);
    if (id === actorId && (dto.isActive === false || (dto.role && dto.role !== RoleType.ADMIN))) {
      throw new BadRequestException('No puedes desactivarte ni quitarte el rol de administrador');
    }
    const user = await this.prisma.user.update({
      where: { id },
      data: {
        fullName: dto.fullName,
        role: dto.role,
        isActive: dto.isActive,
        password: dto.password ? await bcrypt.hash(dto.password, 10) : undefined,
      },
    });
    return this.toPublic(user);
  }

  /** "Eliminar" = desactivar, para conservar el historial de reportes. */
  deactivate(id: string, actorId: string) {
    return this.update(id, { isActive: false }, actorId);
  }
}
