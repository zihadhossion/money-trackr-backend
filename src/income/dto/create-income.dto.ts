import { IsNumber, IsString, IsDateString, IsOptional, Min } from 'class-validator';

export class CreateIncomeDto {
  @IsNumber()
  @Min(0)
  amount: number;

  @IsString()
  category: string;

  @IsString()
  @IsOptional()
  source?: string;

  @IsDateString()
  date: string;

  @IsString()
  @IsOptional()
  notes?: string;
}
