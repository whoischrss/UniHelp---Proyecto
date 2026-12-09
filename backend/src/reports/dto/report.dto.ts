import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { OmitOrValid } from '../../common/optional.decorator.js';
import { PriorityLevel, ReportStatus } from '@prisma/client';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateReportDto {
  @Transform(trim)
  @IsString()
  @MinLength(5, { message: 'El título debe tener al menos 5 caracteres' })
  @MaxLength(120)
  title: string;

  @Transform(trim)
  @IsString()
  @MinLength(10, { message: 'Describe la falla con al menos 10 caracteres' })
  @MaxLength(2000)
  description: string;

  @IsUUID('all', { message: 'Selecciona una categoría' })
  categoryId: string;

  @IsUUID('all', { message: 'Selecciona una ubicación' })
  locationId: string;

  @OmitOrValid()
  @IsEnum(PriorityLevel)
  priority?: PriorityLevel;
}

export class UpdateReportDto {
  @OmitOrValid()
  @Transform(trim)
  @IsString()
  @MinLength(5, { message: 'El título debe tener al menos 5 caracteres' })
  @MaxLength(120)
  title?: string;

  @OmitOrValid()
  @Transform(trim)
  @IsString()
  @MinLength(10, { message: 'Describe la falla con al menos 10 caracteres' })
  @MaxLength(2000)
  description?: string;

  @OmitOrValid()
  @IsUUID('all', { message: 'Selecciona una categoría' })
  categoryId?: string;

  @OmitOrValid()
  @IsUUID('all', { message: 'Selecciona una ubicación' })
  locationId?: string;

  @OmitOrValid()
  @IsEnum(PriorityLevel)
  priority?: PriorityLevel;
}

export class AssignReportDto {
  @IsUUID('all', { message: 'Selecciona un técnico' })
  technicianId: string;
}

export class ChangeStatusDto {
  @IsEnum(ReportStatus)
  status: ReportStatus;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  comment?: string;
}

export class CommentDto {
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'El comentario no puede estar vacío' })
  @MaxLength(1000)
  comment: string;
}

export class CancelReportDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  comment?: string;
}

export class RateReportDto {
  @Type(() => Number)
  @IsInt()
  @Min(1, { message: 'La calificación va de 1 a 5' })
  @Max(5, { message: 'La calificación va de 1 a 5' })
  rating: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(500)
  comment?: string;
}

export class ListReportsQuery {
  @IsOptional()
  @IsEnum(ReportStatus)
  status?: ReportStatus;

  @IsOptional()
  @IsEnum(PriorityLevel)
  priority?: PriorityLevel;

  /** Solo técnicos: `assigned` (mis reportes) o `pool` (pendientes sin asignar). */
  @IsOptional()
  @IsEnum(['assigned', 'pool'])
  scope?: 'assigned' | 'pool';

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  search?: string;
}
