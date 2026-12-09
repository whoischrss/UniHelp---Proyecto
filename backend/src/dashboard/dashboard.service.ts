import { Injectable } from '@nestjs/common';
import { PriorityLevel, ReportStatus, RoleType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async stats() {
    const [total, byStatusRaw, byPriorityRaw, byCategoryRaw, byTechRaw, avg, categories, technicians, unassigned] =
      await Promise.all([
        this.prisma.report.count(),
        this.prisma.report.groupBy({ by: ['status'], _count: { _all: true } }),
        this.prisma.report.groupBy({ by: ['priority'], _count: { _all: true } }),
        this.prisma.report.groupBy({ by: ['categoryId'], _count: { _all: true } }),
        this.prisma.report.groupBy({
          by: ['technicianId', 'status'],
          where: { technicianId: { not: null } },
          _count: { _all: true },
        }),
        this.prisma.report.aggregate({ _avg: { rating: true }, _count: { rating: true } }),
        this.prisma.category.findMany({ select: { id: true, name: true } }),
        this.prisma.user.findMany({
          where: { role: RoleType.TECHNICIAN },
          select: { id: true, fullName: true },
        }),
        this.prisma.report.count({
          where: { technicianId: null, status: { notIn: [ReportStatus.RESOLVED, ReportStatus.CANCELLED] } },
        }),
      ]);

    const byStatus = Object.fromEntries(Object.values(ReportStatus).map((s) => [s, 0])) as Record<ReportStatus, number>;
    byStatusRaw.forEach((r) => (byStatus[r.status] = r._count._all));

    const byPriority = Object.fromEntries(Object.values(PriorityLevel).map((p) => [p, 0])) as Record<PriorityLevel, number>;
    byPriorityRaw.forEach((r) => (byPriority[r.priority] = r._count._all));

    const byCategory = categories
      .map((c) => ({
        name: c.name,
        count: byCategoryRaw.find((r) => r.categoryId === c.id)?._count._all ?? 0,
      }))
      .sort((a, b) => b.count - a.count);

    const byTechnician = technicians
      .map((t) => {
        const rows = byTechRaw.filter((r) => r.technicianId === t.id);
        const count = (s?: ReportStatus) =>
          rows.filter((r) => !s || r.status === s).reduce((n, r) => n + r._count._all, 0);
        return {
          name: t.fullName,
          assigned: count(),
          resolved: count(ReportStatus.RESOLVED),
          open: count() - count(ReportStatus.RESOLVED) - count(ReportStatus.CANCELLED),
        };
      })
      .sort((a, b) => b.assigned - a.assigned);

    return {
      total,
      unassigned,
      byStatus,
      byPriority,
      byCategory,
      byTechnician,
      avgRating: avg._avg.rating === null ? null : Number(avg._avg.rating.toFixed(2)),
      ratedCount: avg._count.rating,
    };
  }
}
