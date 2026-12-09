import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Report, ReportStatus, RoleType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import type { JwtUser } from '../auth/auth.types.js';
import {
  AssignReportDto,
  CancelReportDto,
  ChangeStatusDto,
  CreateReportDto,
  ListReportsQuery,
  RateReportDto,
  UpdateReportDto,
} from './dto/report.dto.js';
import { ReportAction } from './report-actions.js';

const userSummary = { select: { id: true, fullName: true, email: true, role: true } };

const listInclude = {
  creator: userSummary,
  technician: userSummary,
  category: true,
  location: true,
  _count: { select: { attachments: true, logs: true } },
} satisfies Prisma.ReportInclude;

const detailInclude = {
  creator: userSummary,
  technician: userSummary,
  category: true,
  location: true,
  logs: { include: { user: userSummary }, orderBy: { createdAt: 'asc' } },
  attachments: { include: { uploader: userSummary }, orderBy: { createdAt: 'asc' } },
} satisfies Prisma.ReportInclude;

const CLOSED: ReportStatus[] = [ReportStatus.RESOLVED, ReportStatus.CANCELLED];

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Qué reportes puede ver cada rol (matriz de actores). */
  private visibilityFilter(user: JwtUser): Prisma.ReportWhereInput {
    switch (user.role) {
      case RoleType.ADMIN:
        return {};
      case RoleType.TECHNICIAN:
        return {
          OR: [
            { technicianId: user.id },
            { technicianId: null, status: ReportStatus.PENDING },
          ],
        };
      default:
        return { creatorId: user.id };
    }
  }

  async list(user: JwtUser, q: ListReportsQuery) {
    const and: Prisma.ReportWhereInput[] = [this.visibilityFilter(user)];
    if (q.status) and.push({ status: q.status });
    if (q.priority) and.push({ priority: q.priority });
    if (user.role === RoleType.TECHNICIAN && q.scope === 'assigned') {
      and.push({ technicianId: user.id });
    }
    if (user.role === RoleType.TECHNICIAN && q.scope === 'pool') {
      and.push({ technicianId: null, status: ReportStatus.PENDING });
    }
    if (q.search) {
      and.push({
        OR: [
          { title: { contains: q.search, mode: 'insensitive' } },
          { description: { contains: q.search, mode: 'insensitive' } },
        ],
      });
    }
    return this.prisma.report.findMany({
      where: { AND: and },
      include: listInclude,
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async findOne(id: string, user: JwtUser) {
    const report = await this.prisma.report.findFirst({
      where: { AND: [{ id }, this.visibilityFilter(user)] },
      include: detailInclude,
    });
    if (!report) throw new NotFoundException('Reporte no encontrado');
    return report;
  }

  async create(dto: CreateReportDto, user: JwtUser) {
    await this.assertCatalogs(dto.categoryId, dto.locationId);
    const report = await this.prisma.report.create({
      data: {
        title: dto.title,
        description: dto.description,
        priority: dto.priority,
        categoryId: dto.categoryId,
        locationId: dto.locationId,
        creatorId: user.id,
        logs: {
          create: {
            action: ReportAction.CREATED,
            newStatus: ReportStatus.PENDING,
            userId: user.id,
          },
        },
      },
    });
    return this.findOne(report.id, user);
  }

  /** El solicitante solo edita mientras está Pendiente; el admin siempre. */
  async update(id: string, dto: UpdateReportDto, user: JwtUser) {
    const report = await this.getRaw(id);
    if (user.role !== RoleType.ADMIN) {
      if (report.creatorId !== user.id) throw new ForbiddenException('No puedes editar este reporte');
      if (report.status !== ReportStatus.PENDING) {
        throw new BadRequestException('Solo puedes editar reportes en estado Pendiente');
      }
    }
    if (dto.categoryId || dto.locationId) {
      await this.assertCatalogs(dto.categoryId, dto.locationId);
    }
    await this.prisma.report.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        priority: dto.priority,
        categoryId: dto.categoryId,
        locationId: dto.locationId,
        logs: { create: { action: ReportAction.UPDATED, userId: user.id } },
      },
    });
    return this.findOne(id, user);
  }

  async assign(id: string, dto: AssignReportDto, user: JwtUser) {
    const report = await this.getRaw(id);
    if (CLOSED.includes(report.status)) {
      throw new BadRequestException('No se puede asignar un reporte cerrado');
    }
    const tech = await this.prisma.user.findUnique({ where: { id: dto.technicianId } });
    if (!tech || tech.role !== RoleType.TECHNICIAN || !tech.isActive) {
      throw new BadRequestException('El usuario seleccionado no es un técnico activo');
    }
    await this.prisma.report.update({
      where: { id },
      data: {
        technicianId: tech.id,
        logs: {
          create: {
            action: ReportAction.ASSIGNED,
            comment: tech.fullName,
            userId: user.id,
          },
        },
      },
    });
    return this.findOne(id, user);
  }

  /** Auto-asignación controlada: un técnico toma un pendiente de la bolsa. */
  async take(id: string, user: JwtUser) {
    const updated = await this.prisma.report.updateMany({
      where: { id, technicianId: null, status: ReportStatus.PENDING },
      data: { technicianId: user.id },
    });
    if (updated.count === 0) {
      throw new BadRequestException('El reporte ya no está disponible en la bolsa de pendientes');
    }
    await this.log(id, user.id, { action: ReportAction.TAKEN });
    return this.findOne(id, user);
  }

  async changeStatus(id: string, dto: ChangeStatusDto, user: JwtUser) {
    const report = await this.getRaw(id);
    const isAdmin = user.role === RoleType.ADMIN;
    if (!isAdmin && report.technicianId !== user.id) {
      throw new ForbiddenException('Solo el técnico asignado puede cambiar el estado');
    }
    if (!isAdmin && CLOSED.includes(report.status)) {
      throw new BadRequestException('El reporte está cerrado; solo un administrador puede reabrirlo');
    }
    if (report.status === dto.status) {
      throw new BadRequestException('El reporte ya tiene ese estado');
    }
    if (!isAdmin && dto.status === ReportStatus.PENDING) {
      throw new BadRequestException('Un técnico no puede regresar un reporte a Pendiente');
    }
    const needsReason: ReportStatus[] = [ReportStatus.WAITING_PARTS, ReportStatus.CANCELLED];
    if (!isAdmin && needsReason.includes(dto.status) && !dto.comment) {
      throw new BadRequestException('Debes justificar la demora o cancelación en el comentario');
    }
    await this.prisma.report.update({
      where: { id },
      data: {
        status: dto.status,
        logs: {
          create: {
            action: ReportAction.STATUS_CHANGED,
            previousStatus: report.status,
            newStatus: dto.status,
            comment: dto.comment,
            userId: user.id,
          },
        },
      },
    });
    return this.findOne(id, user);
  }

  /** RN-01: el solicitante solo cancela mientras está Pendiente. */
  async cancel(id: string, dto: CancelReportDto, user: JwtUser) {
    const report = await this.getRaw(id);
    if (user.role !== RoleType.ADMIN) {
      if (report.creatorId !== user.id) throw new ForbiddenException('No puedes cancelar este reporte');
      if (report.status !== ReportStatus.PENDING) {
        throw new BadRequestException(
          'Solo puedes cancelar reportes Pendientes. Si ya está en atención, pide la cancelación en un comentario.',
        );
      }
    }
    if (report.status === ReportStatus.CANCELLED) {
      throw new BadRequestException('El reporte ya está cancelado');
    }
    await this.prisma.report.update({
      where: { id },
      data: {
        status: ReportStatus.CANCELLED,
        logs: {
          create: {
            action: ReportAction.CANCELLED,
            previousStatus: report.status,
            newStatus: ReportStatus.CANCELLED,
            comment: dto.comment,
            userId: user.id,
          },
        },
      },
    });
    return this.findOne(id, user);
  }

  async comment(id: string, text: string, user: JwtUser) {
    const report = await this.getRaw(id);
    this.assertParticipant(report, user);
    await this.log(id, user.id, { action: ReportAction.COMMENT, comment: text });
    return this.findOne(id, user);
  }

  async rate(id: string, dto: RateReportDto, user: JwtUser) {
    const report = await this.getRaw(id);
    if (report.creatorId !== user.id) {
      throw new ForbiddenException('Solo quien creó el reporte puede calificarlo');
    }
    if (report.status !== ReportStatus.RESOLVED) {
      throw new BadRequestException('Solo se pueden calificar reportes resueltos');
    }
    if (report.rating !== null) throw new BadRequestException('Este reporte ya fue calificado');
    await this.prisma.report.update({
      where: { id },
      data: {
        rating: dto.rating,
        ratingComment: dto.comment,
        logs: {
          create: {
            action: ReportAction.RATED,
            comment: `Calificación: ${dto.rating}/5${dto.comment ? ` — ${dto.comment}` : ''}`,
            userId: user.id,
          },
        },
      },
    });
    return this.findOne(id, user);
  }

  async addAttachment(
    id: string,
    file: { filename: string; originalname: string; mimetype: string },
    user: JwtUser,
  ) {
    const report = await this.getRaw(id);
    this.assertParticipant(report, user);
    await this.prisma.attachment.create({
      data: {
        reportId: id,
        uploaderId: user.id,
        fileName: file.originalname,
        fileType: file.mimetype,
        fileUrl: `/uploads/${file.filename}`,
      },
    });
    await this.log(id, user.id, { action: ReportAction.ATTACHMENT, comment: file.originalname });
    return this.findOne(id, user);
  }

  async remove(id: string) {
    await this.getRaw(id);
    await this.prisma.report.delete({ where: { id } });
    return { deleted: true };
  }

  private async getRaw(id: string): Promise<Report> {
    const report = await this.prisma.report.findUnique({ where: { id } });
    if (!report) throw new NotFoundException('Reporte no encontrado');
    return report;
  }

  private assertParticipant(report: Report, user: JwtUser) {
    const ok =
      user.role === RoleType.ADMIN ||
      report.creatorId === user.id ||
      report.technicianId === user.id;
    if (!ok) throw new ForbiddenException('No participas en este reporte');
  }

  private async assertCatalogs(categoryId?: string, locationId?: string) {
    if (categoryId && !(await this.prisma.category.findUnique({ where: { id: categoryId } }))) {
      throw new BadRequestException('La categoría no existe');
    }
    if (locationId && !(await this.prisma.location.findUnique({ where: { id: locationId } }))) {
      throw new BadRequestException('La ubicación no existe');
    }
  }

  private log(
    reportId: string,
    userId: string,
    data: { action: string; comment?: string },
  ) {
    return this.prisma.reportLog.create({ data: { reportId, userId, ...data } });
  }
}
