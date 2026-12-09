import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { RoleType } from '@prisma/client';
import { CatalogsService } from './catalogs.service.js';
import { CreateLocationDto, UpdateLocationDto } from './dto/location.dto.js';
import { Roles } from '../auth/decorators/roles.decorator.js';

@Controller('locations')
export class LocationsController {
  constructor(private readonly catalogs: CatalogsService) {}

  @Get()
  list() {
    return this.catalogs.listLocations();
  }

  @Roles(RoleType.ADMIN)
  @Post()
  create(@Body() dto: CreateLocationDto) {
    return this.catalogs.createLocation(dto);
  }

  @Roles(RoleType.ADMIN)
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateLocationDto) {
    return this.catalogs.updateLocation(id, dto);
  }

  @Roles(RoleType.ADMIN)
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.catalogs.deleteLocation(id);
  }
}
