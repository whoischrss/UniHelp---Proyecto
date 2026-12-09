import { Controller, Get } from '@nestjs/common';
import { RoleType } from '@prisma/client';
import { DashboardService } from './dashboard.service.js';
import { Roles } from '../auth/decorators/roles.decorator.js';

@Roles(RoleType.ADMIN)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('stats')
  stats() {
    return this.dashboard.stats();
  }
}
