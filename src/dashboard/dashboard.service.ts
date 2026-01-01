import { Injectable } from '@nestjs/common';
import { IncomeService } from '../income/income.service';
import { ExpensesService } from '../expenses/expenses.service';
import { UsersService } from '../users/users.service';
import { LendingService } from '../lending/lending.service';

export interface MonthlyOverview {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  budgetUsed: number;
  budgetLimit: number;
}

export interface CategoryBreakdown {
  category: string;
  total: number;
  percentage: number;
}

export interface MonthlyTrend {
  month: string;
  income: number;
  expenses: number;
}

@Injectable()
export class DashboardService {
  constructor(
    private readonly incomeService: IncomeService,
    private readonly expensesService: ExpensesService,
    private readonly usersService: UsersService,
    private readonly lendingService: LendingService,
  ) {}

  async getMonthlyOverview(userId: string, year: number, month: number): Promise<MonthlyOverview> {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    
    const currentMonthStartDate = new Date(currentYear, currentMonth, 1);
    const currentMonthEndDate = new Date(currentYear, currentMonth + 1, 0, 23, 59, 59);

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

  async getExpensesByCategory(userId: string, year: number, month: number): Promise<CategoryBreakdown[]> {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const categories = await this.expensesService.getByCategory(userId, startDate, endDate);
    const total = categories.reduce((sum, cat) => sum + cat.total, 0);

    return categories.map(cat => ({
      category: cat.category,
      total: cat.total,
      percentage: total > 0 ? (cat.total / total) * 100 : 0,
    }));
  }

  async getIncomeByCategory(userId: string, year: number, month: number): Promise<CategoryBreakdown[]> {
    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const categories = await this.incomeService.getByCategory(userId, startDate, endDate);
    const total = categories.reduce((sum, cat) => sum + cat.total, 0);

    return categories.map(cat => ({
      category: cat.category,
      total: cat.total,
      percentage: total > 0 ? (cat.total / total) * 100 : 0,
    }));
  }

  async getMonthlyTrends(userId: string, year: number): Promise<MonthlyTrend[]> {
    const trends: MonthlyTrend[] = [];
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    for (let month = 1; month <= 12; month++) {
      const startDate = new Date(year, month - 1, 1);
      const endDate = new Date(year, month, 0, 23, 59, 59);

      const [income, expenses] = await Promise.all([
        this.incomeService.getTotalByDateRange(userId, startDate, endDate),
        this.expensesService.getTotalByDateRange(userId, startDate, endDate),
      ]);

      trends.push({
        month: months[month - 1],
        income,
        expenses,
      });
    }

    return trends;
  }

  async getYearlyOverview(userId: string, year: number): Promise<{ totalIncome: number; totalExpenses: number; balance: number }> {
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year, 11, 31, 23, 59, 59);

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
