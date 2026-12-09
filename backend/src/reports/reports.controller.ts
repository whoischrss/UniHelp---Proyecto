import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import multer from 'multer';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { unlink } from 'node:fs/promises';
import { RoleType } from '@prisma/client';
import { ReportsService } from './reports.service.js';
import {
  AssignReportDto,
  CancelReportDto,
  ChangeStatusDto,
  CommentDto,
  CreateReportDto,
  ListReportsQuery,
  RateReportDto,
  UpdateReportDto,
} from './dto/report.dto.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { JwtUser } from '../auth/auth.types.js';
import { UPLOADS_DIR } from '../common/uploads.js';

const MAX_FILE_BYTES = 5 * 1024 * 1024;

const uploadOptions = {
  storage: multer.diskStorage({
    destination: UPLOADS_DIR,
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: MAX_FILE_BYTES },
  fileFilter: (
    _req: unknown,
    file: { mimetype: string },
    cb: (error: Error | null, accept: boolean) => void,
  ) => {
    const ok = file.mimetype.startsWith('image/') || file.mimetype === 'application/pdf';
    cb(ok ? null : new BadRequestException('Solo se permiten imágenes o PDF'), ok);
  },
};

@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get()
  list(@CurrentUser() user: JwtUser, @Query() query: ListReportsQuery) {
    return this.reports.list(user, query);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: JwtUser) {
    return this.reports.findOne(id, user);
  }

  @Roles(RoleType.SOLICITANT, RoleType.ADMIN)
  @Post()
  create(@Body() dto: CreateReportDto, @CurrentUser() user: JwtUser) {
    return this.reports.create(dto, user);
  }

  @Roles(RoleType.SOLICITANT, RoleType.ADMIN)
  @Patch(':id')
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateReportDto,
    @CurrentUser() user: JwtUser,
  ) {
    return this.reports.update(id, dto, user);
  }

  @Roles(RoleType.ADMIN)
  @Patch(':id/assign')
  assign(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AssignReportDto,
    @CurrentUser() user: JwtUser,
  ) {
    return this.reports.assign(id, dto, user);
  }

  @Roles(RoleType.TECHNICIAN)
  @Patch(':id/take')
  take(@Param('id', ParseUUIDPipe) id: string, @CurrentUser() user: JwtUser) {
    return this.reports.take(id, user);
  }

  @Roles(RoleType.TECHNICIAN, RoleType.ADMIN)
  @Patch(':id/status')
  changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeStatusDto,
    @CurrentUser() user: JwtUser,
  ) {
    return this.reports.changeStatus(id, dto, user);
  }

  @Roles(RoleType.SOLICITANT, RoleType.ADMIN)
  @Patch(':id/cancel')
  cancel(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelReportDto,
    @CurrentUser() user: JwtUser,
  ) {
    return this.reports.cancel(id, dto, user);
  }

  @Post(':id/comments')
  comment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CommentDto,
    @CurrentUser() user: JwtUser,
  ) {
    return this.reports.comment(id, dto.comment, user);
  }

  @Roles(RoleType.SOLICITANT)
  @Patch(':id/rate')
  rate(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RateReportDto,
    @CurrentUser() user: JwtUser,
  ) {
    return this.reports.rate(id, dto, user);
  }

  @Post(':id/attachments')
  @UseInterceptors(FileInterceptor('file', uploadOptions))
  async attach(
    @Param('id', ParseUUIDPipe) id: string,
    @UploadedFile() file: Express.Multer.File | undefined,
    @CurrentUser() user: JwtUser,
  ) {
    if (!file) throw new BadRequestException('Adjunta un archivo en el campo "file"');
    try {
      return await this.reports.addAttachment(id, file, user);
    } catch (e) {
      // Si no se pudo registrar (sin permiso, reporte inexistente), no dejar basura en disco.
      await unlink(file.path).catch(() => undefined);
      throw e;
    }
  }

  @Roles(RoleType.ADMIN)
  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.reports.remove(id);
  }
}
