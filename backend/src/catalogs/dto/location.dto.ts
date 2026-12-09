import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { Transform } from 'class-transformer';
import { OmitOrValid } from '../../common/optional.decorator.js';

const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateLocationDto {
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  building: string;

  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  roomOrArea: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(300)
  description?: string;
}

export class UpdateLocationDto {
  @OmitOrValid()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  building?: string;

  @OmitOrValid()
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  roomOrArea?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(300)
  description?: string | null;
}
