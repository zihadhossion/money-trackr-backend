import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';
import { IsNumber, IsOptional, IsString } from 'class-validator';
import { UsersService } from './users.service';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUser } from '../auth/auth.service';

class UpdateSettingsDto {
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

@Controller('users')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('settings')
  async getSettings(@CurrentUser() user: AuthUser) {
    const settings = await this.usersService.getSettings(user.uid);
    return { settings };
  }

  @Put('settings')
  async updateSettings(
    @CurrentUser() user: AuthUser,
    @Body() updateSettingsDto: UpdateSettingsDto,
  ) {
    const updatedUser = await this.usersService.updateSettings(user.uid, updateSettingsDto);
    return { settings: updatedUser?.settings };
  }
}
