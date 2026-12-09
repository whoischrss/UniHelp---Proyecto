import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto.js';
import { CreateLocationDto, UpdateLocationDto } from './dto/location.dto.js';

@Injectable()
export class CatalogsService {
  constructor(private readonly prisma: PrismaService) {}

  listCategories() {
    return this.prisma.category.findMany({ orderBy: { name: 'asc' } });
  }

  async createCategory(dto: CreateCategoryDto) {
    try {
      return await this.prisma.category.create({ data: dto });
    } catch (e) {
      throw this.mapError(e, 'Ya existe una categoría con ese nombre');
    }
  }

  async updateCategory(id: string, dto: UpdateCategoryDto) {
    try {
      return await this.prisma.category.update({ where: { id }, data: dto });
    } catch (e) {
      throw this.mapError(e, 'Ya existe una categoría con ese nombre');
    }
  }

  async deleteCategory(id: string) {
    try {
      return await this.prisma.category.delete({ where: { id } });
    } catch (e) {
      throw this.mapError(e, 'La categoría está en uso por algún reporte');
    }
  }

  listLocations() {
    return this.prisma.location.findMany({ orderBy: [{ building: 'asc' }, { roomOrArea: 'asc' }] });
  }

  async createLocation(dto: CreateLocationDto) {
    return this.prisma.location.create({ data: dto });
  }

  async updateLocation(id: string, dto: UpdateLocationDto) {
    try {
      return await this.prisma.location.update({ where: { id }, data: dto });
    } catch (e) {
      throw this.mapError(e, 'No se pudo actualizar la ubicación');
    }
  }

  async deleteLocation(id: string) {
    try {
      return await this.prisma.location.delete({ where: { id } });
    } catch (e) {
      throw this.mapError(e, 'La ubicación está en uso por algún reporte');
    }
  }

  /** P2025 = no existe; P2002 = único duplicado; P2003 = en uso (FK). */
  private mapError(e: unknown, conflictMessage: string) {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === 'P2025') return new NotFoundException('Registro no encontrado');
      if (e.code === 'P2002' || e.code === 'P2003') return new ConflictException(conflictMessage);
    }
    return e;
  }
}
