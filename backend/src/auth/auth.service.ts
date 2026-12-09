import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { RoleType, User } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import type { JwtPayload } from './auth.types.js';

/** Hash de una contraseña al azar: se compara contra él cuando el correo no existe,
 *  para que la respuesta tarde lo mismo y no revele qué correos están registrados. */
const DUMMY_HASH = bcrypt.hashSync(`dummy-${Math.random()}`, 10);

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly users: UsersService,
  ) {}

  /** El registro público siempre crea Solicitantes. */
  async register(dto: RegisterDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('El correo ya está registrado');
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        fullName: dto.fullName,
        password: await bcrypt.hash(dto.password, 10),
        role: RoleType.SOLICITANT,
      },
    });
    return this.buildSession(user);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    const ok = await bcrypt.compare(dto.password, user?.password ?? DUMMY_HASH);
    if (!user || !ok) throw new UnauthorizedException('Correo o contraseña incorrectos');
    if (!user.isActive) throw new UnauthorizedException('Tu cuenta está desactivada');
    return this.buildSession(user);
  }

  private buildSession(user: User) {
    const payload: JwtPayload = { sub: user.id, email: user.email, role: user.role };
    return { accessToken: this.jwt.sign(payload), user: this.users.toPublic(user) };
  }
}
