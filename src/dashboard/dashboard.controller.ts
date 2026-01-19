import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUserDto } from '../auth/dto';
import { CategoryBreakdownDto, MonthlyOverviewDto, MonthlyTrendDto } from './dto';

@Controller('dashboard')
@UseGuards(AuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('overview')
  async getMonthlyOverview(
    @CurrentUser() user: AuthUserDto,
    @Query('year') year?: string,
    @Query('month') month?: string,
  ): Promise<{ overview: MonthlyOverviewDto }> {
    const now = new Date();
    const y = year ? parseInt(year, 10) : now.getFullYear();
    const m = month ? parseInt(month, 10) : now.getMonth() + 1;

    const overview = await this.dashboardService.getMonthlyOverview(user.uid, y, m);
    return { overview };
  }

  @Get('expenses-by-category')
  async getExpensesByCategory(
    @CurrentUser() user: AuthUserDto,
    @Query('year') year?: string,
    @Query('month') month?: string,
  ): Promise<{ categories: CategoryBreakdownDto[] }> {
    const now = new Date();
    const y = year ? parseInt(year, 10) : now.getFullYear();
    const m = month ? parseInt(month, 10) : now.getMonth() + 1;

    const categories = await this.dashboardService.getExpensesByCategory(user.uid, y, m);
    return { categories };
  }

  @Get('income-by-category')
  async getIncomeByCategory(
    @CurrentUser() user: AuthUserDto,
    @Query('year') year?: string,
    @Query('month') month?: string,
  ): Promise<{ categories: CategoryBreakdownDto[] }> {
    const now = new Date();
    const y = year ? parseInt(year, 10) : now.getFullYear();
    const m = month ? parseInt(month, 10) : now.getMonth() + 1;

    const categories = await this.dashboardService.getIncomeByCategory(user.uid, y, m);
    return { categories };
  }

  @Get('trends')
  async getMonthlyTrends(
    @CurrentUser() user: AuthUserDto,
    @Query('year') year?: string,
  ): Promise<{ trends: MonthlyTrendDto[] }> {
    const y = year ? parseInt(year, 10) : new Date().getFullYear();
    const trends = await this.dashboardService.getMonthlyTrends(user.uid, y);
    return { trends };
  }

  @Get('yearly')
  async getYearlyOverview(
    @CurrentUser() user: AuthUserDto,
    @Query('year') year?: string,
  ) {
    const y = year ? parseInt(year, 10) : new Date().getFullYear();
    const overview = await this.dashboardService.getYearlyOverview(user.uid, y);
    return { overview };
  }
}
