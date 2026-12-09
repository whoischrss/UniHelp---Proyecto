import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { JwtUser } from '../auth.types.js';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): JwtUser =>
    ctx.switchToHttp().getRequest().user,
);
