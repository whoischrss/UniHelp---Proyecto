import { RoleType } from '@prisma/client';

/** Usuario autenticado que se adjunta a `request.user`. */
export interface JwtUser {
  id: string;
  email: string;
  fullName: string;
  role: RoleType;
}

export interface JwtPayload {
  sub: string;
  email: string;
  role: RoleType;
}
