import { Controller, Get, Put, Body, UseGuards } from '@nestjs/common';

import { UsersService } from './users.service';
import { AuthGuard } from '../common/guards/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUserDto } from '../auth/dto';

import { UpdateSettingsDto } from './dto';

@Controller('users')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('settings')
  async getSettings(@CurrentUser() user: AuthUserDto) {
    const settings = await this.usersService.getSettings(user.uid);
    return { settings };
  }

  @Put('settings')
  async updateSettings(
    @CurrentUser() user: AuthUserDto,
    @Body() updateSettingsDto: UpdateSettingsDto,
  ) {
    const updatedUser = await this.usersService.updateSettings(user.uid, updateSettingsDto);
    return { settings: updatedUser?.settings };
  }
}
