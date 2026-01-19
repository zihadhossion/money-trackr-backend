import { Controller, Get, Post, Body, Patch, Param, Delete, UseGuards, Query } from '@nestjs/common';
import { LendingService } from './lending.service';
import { CreateLendingDto, UpdateLendingDto } from './dto';
import { AuthGuard as JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUserDto } from '../auth/dto';

@Controller('lending')
@UseGuards(JwtAuthGuard)
export class LendingController {
  constructor(private readonly lendingService: LendingService) {}

  @Post()
  create(@CurrentUser() user: AuthUserDto, @Body() createLendingDto: CreateLendingDto) {
    return this.lendingService.create(user.uid, createLendingDto);
  }

  @Get()
  findAll(
    @CurrentUser() user: AuthUserDto,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    const start = startDate ? new Date(startDate) : undefined;
    const end = endDate ? new Date(endDate) : undefined;
    return this.lendingService.findAll(user.uid, start, end);
  }

  @Get('summary')
  getSummary(@CurrentUser() user: AuthUserDto) {
    return this.lendingService.getSummary(user.uid);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUserDto, @Param('id') id: string) {
    return this.lendingService.findOne(id, user.uid);
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthUserDto, @Param('id') id: string, @Body() updateLendingDto: UpdateLendingDto) {
    return this.lendingService.update(id, user.uid, updateLendingDto);
  }

  @Post(':id/repayment')
  addRepayment(
    @CurrentUser() user: AuthUserDto,
    @Param('id') id: string,
    @Body('amount') amount: number,
  ) {
    return this.lendingService.addRepayment(id, user.uid, amount);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthUserDto, @Param('id') id: string) {
    return this.lendingService.remove(id, user.uid);
  }
}
