import { Injectable } from '@nestjs/common';
import { IncomeService } from '../income/income.service';
import { ExpensesService } from '../expenses/expenses.service';
import { UsersService } from '../users/users.service';
import { LendingService } from '../lending/lending.service';

import { CategoryBreakdownDto, MonthlyOverviewDto, MonthlyTrendDto } from './dto';

@Injectable()
export class DashboardService {
  constructor(
    private readonly incomeService: IncomeService,
    private readonly expensesService: ExpensesService,
    private readonly usersService: UsersService,
    private readonly lendingService: LendingService,
  ) {}

  async getMonthlyOverview(userId: string, year: number, month: number): Promise<MonthlyOverviewDto> {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    
    const currentMonthStartDate = new Date(currentYear, currentMonth, 1);
    const currentMonthEndDate = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59, 999);

    const [
      allTimeIncome, 
      allTimeExpenses, 
      allTimeLending,
      currentMonthExpenses,
      settings
    ] = await Promise.all([
      this.incomeService.getTotalByDateRange(userId),
      this.expensesService.getTotalByDateRange(userId),
      this.lendingService.getTotalFlowsByDateRange(userId),
      this.expensesService.getTotalByDateRange(userId, currentMonthStartDate, currentMonthEndDate),
      this.usersService.getSettings(userId),
    ]);

    const budgetLimit = settings?.monthlyBudget || 0;

    const allTimeMoneyIn = allTimeIncome + allTimeLending.totalBorrowed + allTimeLending.totalRepaymentsReceived;
    const allTimeMoneyOut = allTimeExpenses + allTimeLending.totalLent + allTimeLending.totalRepaymentsPaid;

    return {
      totalIncome: allTimeIncome,
      totalExpenses: allTimeExpenses,
      balance: allTimeMoneyIn - allTimeMoneyOut,
      budgetUsed: budgetLimit > 0 ? (currentMonthExpenses / budgetLimit) * 100 : 0,
      budgetLimit,
    };
  }

  async getExpensesByCategory(userId: string, year: number, month: number): Promise<CategoryBreakdownDto[]> {
    return this.getCategoryBreakdown(this.expensesService, userId, year, month);
  }

  async getIncomeByCategory(userId: string, year: number, month: number): Promise<CategoryBreakdownDto[]> {
    return this.getCategoryBreakdown(this.incomeService, userId, year, month);
  }

  private async getCategoryBreakdown(
    service: { getByCategory(userId: string, start: Date, end: Date): Promise<{ category: string; total: number }[]> },
    userId: string,
    year: number,
    month: number,
  ): Promise<CategoryBreakdownDto[]> {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59, 999);
    const categories = await service.getByCategory(userId, startDate, endDate);
    const total = categories.reduce((sum, cat) => sum + cat.total, 0);
    return categories.map(cat => ({
      category: cat.category,
      total: cat.total,
      percentage: total > 0 ? (cat.total / total) * 100 : 0,
    }));
  }

  async getMonthlyTrends(userId: string, year: number): Promise<MonthlyTrendDto[]> {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year, 11, 31, 23, 59, 59, 999);
    // The year bounds above are in the server's local time; bucket months in the
    // same zone so an entry near a month boundary lands where the range says it does.
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;

    const [incomeByMonth, expensesByMonth] = await Promise.all([
      this.incomeService.getMonthlyTotals(userId, startDate, endDate, timezone),
      this.expensesService.getMonthlyTotals(userId, startDate, endDate, timezone),
    ]);

    const income = new Map(incomeByMonth.map(m => [m.month, m.total]));
    const expenses = new Map(expensesByMonth.map(m => [m.month, m.total]));

    return months.map((name, i) => ({
      month: name,
      income: income.get(i + 1) || 0,
      expenses: expenses.get(i + 1) || 0,
    }));
  }

  async getYearlyOverview(userId: string, year: number): Promise<{ totalIncome: number; totalExpenses: number; balance: number }> {
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year, 11, 31, 23, 59, 59, 999);

    const [totalIncome, totalExpenses, lendingFlows] = await Promise.all([
      this.incomeService.getTotalByDateRange(userId, startDate, endDate),
      this.expensesService.getTotalByDateRange(userId, startDate, endDate),
      this.lendingService.getTotalFlowsByDateRange(userId, startDate, endDate),
    ]);

    const moneyIn = totalIncome + lendingFlows.totalBorrowed + lendingFlows.totalRepaymentsReceived;
    const moneyOut = totalExpenses + lendingFlows.totalLent + lendingFlows.totalRepaymentsPaid;

    return {
      totalIncome,
      totalExpenses,
      balance: moneyIn - moneyOut,
    };
  }
}
