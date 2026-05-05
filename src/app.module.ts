import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { appConfig } from "./config/app.config";
import { MongooseModule } from "@nestjs/mongoose";
import { I18nModule, AcceptLanguageResolver } from "nestjs-i18n";
import * as path from "path";
import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { IncomeModule } from "./income/income.module";
import { ExpensesModule } from "./expenses/expenses.module";
import { CategoriesModule } from "./categories/categories.module";
import { DashboardModule } from "./dashboard/dashboard.module";
import { NotesModule } from "./notes/notes.module";
import { LendingModule } from "./lending/lending.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: path.resolve(__dirname, "..", ".env"),
      load: [appConfig],
    }),
    MongooseModule.forRoot(
      process.env.MONGODB_URI || "mongodb://localhost:27017/money-trackr",
      {
        serverSelectionTimeoutMS: 5000,
        connectTimeoutMS: 10000,
      },
    ),
    I18nModule.forRoot({
      fallbackLanguage: "en",
      loaderOptions: {
        path: path.join(__dirname, "/i18n/"),
        watch: true,
      },
      resolvers: [AcceptLanguageResolver],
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
