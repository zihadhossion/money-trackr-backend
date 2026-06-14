import { Transform } from "class-transformer";
import {
  IsNumber,
  IsString,
  IsEnum,
  IsDateString,
  IsOptional,
  IsNotEmpty,
} from "class-validator";

export class CreateLendingDto {
  @Transform(({ value }) => (value === "" ? value : Number(value)))
  @IsNumber()
  @IsNotEmpty()
  amount: number;

  @IsString()
  @IsNotEmpty()
  personName: string;

  @IsEnum(["LENT", "BORROWED"])
  @IsNotEmpty()
  type: string;

  @IsDateString()
  @IsNotEmpty()
  date: string;

  @Transform(({ value }) => (value === "" ? undefined : value))
  @IsDateString()
  @IsOptional()
  dueDate?: string;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class UpdateLendingDto {
  @Transform(({ value }) => (value === "" ? value : Number(value)))
  @IsNumber()
  @IsOptional()
  amount?: number;

  @IsString()
  @IsOptional()
  personName?: string;

  @IsEnum(["LENT", "BORROWED"])
  @IsOptional()
  type?: string;

  @IsDateString()
  @IsOptional()
  date?: string;

  @Transform(({ value }) => (value === "" ? undefined : value))
  @IsDateString()
  @IsOptional()
  dueDate?: string;

  @IsEnum(["PENDING", "PAID", "PARTIAL"])
  @IsOptional()
  status?: string;

  @IsNumber()
  @IsOptional()
  remainingAmount?: number;

  @IsString()
  @IsOptional()
  notes?: string;
}
