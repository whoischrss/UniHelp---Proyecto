import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post } from '@nestjs/common';
import { RoleType } from '@prisma/client';
import { CatalogsService } from './catalogs.service.js';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto.js';
import { Roles } from '../auth/decorators/roles.decorator.js';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly catalogs: CatalogsService) {}

  @Get()
  list() {
    return this.catalogs.listCategories();
  }

  @Roles(RoleType.ADMIN)
  @Post()
  create(@Body() dto: CreateCategoryDto) {
    return this.catalogs.createCategory(dto);
  }

  @Roles(RoleType.ADMIN)
  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCategoryDto) {
    return this.catalogs.updateCategory(id, dto);
  }

  @Roles(RoleType.ADMIN)
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.catalogs.deleteCategory(id);
  }
}
