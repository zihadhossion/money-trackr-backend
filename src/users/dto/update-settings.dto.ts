import { IsNumber, IsOptional, IsString } from 'class-validator';

export class UpdateSettingsDto {
  @IsString()
  @IsOptional()
  currency?: string;

  @IsString()
  @IsOptional()
  theme?: string;

  @IsNumber()
  @IsOptional()
  monthlyBudget?: number;
}
