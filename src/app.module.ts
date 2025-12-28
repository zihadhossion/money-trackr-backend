import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { IncomeModule } from './income/income.module';
import { ExpensesModule } from './expenses/expenses.module';
import { CategoriesModule } from './categories/categories.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { NotesModule } from './notes/notes.module';
import { LendingModule } from './lending/lending.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://localhost:27017/money-trackr', {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 10000,
    }),
    AuthModule,
    UsersModule,
    IncomeModule,
    ExpensesModule,
    CategoriesModule,
    DashboardModule,
    NotesModule,
    LendingModule,
  ],
})
export class AppModule {}
