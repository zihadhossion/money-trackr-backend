import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { DashboardService } from './dashboard.service';
import { AuthGuard } from '../common/guards/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUserDto } from '../auth/dto';
import { CategoryBreakdownDto, MonthlyOverviewDto, MonthlyTrendDto } from './dto';

@Controller('dashboard')
@UseGuards(AuthGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  private parseYearMonth(year?: string, month?: string): { y: number; m: number } {
    const now = new Date();
    return {
      y: year ? parseInt(year, 10) : now.getFullYear(),
      m: month ? parseInt(month, 10) : now.getMonth() + 1,
    };
  }

  @Get('overview')
  async getMonthlyOverview(
    @CurrentUser() user: AuthUserDto,
    @Query('year') year?: string,
    @Query('month') month?: string,
  ): Promise<{ overview: MonthlyOverviewDto }> {
    const { y, m } = this.parseYearMonth(year, month);
    const overview = await this.dashboardService.getMonthlyOverview(user.uid, y, m);
    return { overview };
  }

  @Get('expenses-by-category')
  async getExpensesByCategory(
    @CurrentUser() user: AuthUserDto,
    @Query('year') year?: string,
    @Query('month') month?: string,
  ): Promise<{ categories: CategoryBreakdownDto[] }> {
    const { y, m } = this.parseYearMonth(year, month);
    const categories = await this.dashboardService.getExpensesByCategory(user.uid, y, m);
    return { categories };
  }

  @Get('income-by-category')
  async getIncomeByCategory(
    @CurrentUser() user: AuthUserDto,
    @Query('year') year?: string,
    @Query('month') month?: string,
  ): Promise<{ categories: CategoryBreakdownDto[] }> {
    const { y, m } = this.parseYearMonth(year, month);
    const categories = await this.dashboardService.getIncomeByCategory(user.uid, y, m);
    return { categories };
  }

  @Get('trends')
  async getMonthlyTrends(
    @CurrentUser() user: AuthUserDto,
    @Query('year') year?: string,
  ): Promise<{ trends: MonthlyTrendDto[] }> {
    const { y } = this.parseYearMonth(year);
    const trends = await this.dashboardService.getMonthlyTrends(user.uid, y);
    return { trends };
  }

  @Get('yearly')
  async getYearlyOverview(
    @CurrentUser() user: AuthUserDto,
    @Query('year') year?: string,
  ) {
    const { y } = this.parseYearMonth(year);
    const overview = await this.dashboardService.getYearlyOverview(user.uid, y);
    return { overview };
  }
}
