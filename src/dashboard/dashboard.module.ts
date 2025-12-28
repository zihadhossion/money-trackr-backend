import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { IncomeModule } from '../income/income.module';
import { ExpensesModule } from '../expenses/expenses.module';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { LendingModule } from '../lending/lending.module';

@Module({
  imports: [IncomeModule, ExpensesModule, AuthModule, UsersModule, LendingModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
