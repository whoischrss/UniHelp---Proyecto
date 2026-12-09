import { SetMetadata } from '@nestjs/common';
import { RoleType } from '@prisma/client';

export const ROLES_KEY = 'roles';
/** Restringe un endpoint a los roles indicados. */
export const Roles = (...roles: RoleType[]) => SetMetadata(ROLES_KEY, roles);
