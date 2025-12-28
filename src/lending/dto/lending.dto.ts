import { IsNumber, IsString, IsEnum, IsDateString, IsOptional, IsNotEmpty } from 'class-validator';

export class CreateLendingDto {
  @IsNumber()
  @IsNotEmpty()
  amount: number;

  @IsString()
  @IsNotEmpty()
  personName: string;

  @IsEnum(['LENT', 'BORROWED'])
  @IsNotEmpty()
  type: string;

  @IsDateString()
  @IsNotEmpty()
  date: string;

  @IsDateString()
  @IsOptional()
  dueDate?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateLendingDto {
  @IsNumber()
  @IsOptional()
  amount?: number;

  @IsString()
  @IsOptional()
  personName?: string;

  @IsEnum(['LENT', 'BORROWED'])
  @IsOptional()
  type?: string;

  @IsDateString()
  @IsOptional()
  date?: string;

  @IsDateString()
  @IsOptional()
  dueDate?: string;

  @IsEnum(['PENDING', 'PAID', 'PARTIAL'])
  @IsOptional()
  status?: string;

  @IsNumber()
  @IsOptional()
  remainingAmount?: number;

  @IsString()
  @IsOptional()
  notes?: string;
}
