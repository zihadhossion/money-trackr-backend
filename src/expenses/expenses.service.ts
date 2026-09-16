import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Expense, ExpenseDocument } from './schemas/expense.schema';
import { CreateExpenseDto, UpdateExpenseDto } from './dto';
import { I18nService } from 'nestjs-i18n';
import { getCurrentLang } from '../common/utils/i18n.util';
import { buildDateRangeQuery, applyTextSearch } from '../common/utils/query.util';

@Injectable()
export class ExpensesService {
  constructor(
    @InjectModel(Expense.name) private expenseModel: Model<ExpenseDocument>,
    private readonly i18n: I18nService,
  ) {}

  async create(userId: string, createExpenseDto: CreateExpenseDto): Promise<ExpenseDocument> {
    const expense = new this.expenseModel({
      userId,
      ...createExpenseDto,
      date: new Date(createExpenseDto.date),
    });
    return expense.save();
  }

  async findAll(
    userId: string,
    startDate?: Date,
    endDate?: Date,
    category?: string,
    search?: string,
    page = 1,
    limit = 10,
  ): Promise<{ expenses: ExpenseDocument[]; total: number; page: number; totalPages: number; periodTotal: number }> {
    const query = buildDateRangeQuery(userId, startDate, endDate);
    if (category) query.category = category;
    applyTextSearch(query, search, ['category', 'notes']);
    const skip = (page - 1) * limit;

    const [expenses, total, periodTotal] = await Promise.all([
      this.expenseModel.find(query).sort({ date: -1 }).skip(skip).limit(limit).exec(),
      this.expenseModel.countDocuments(query).exec(),
      // The same query the rows come from, so the header total describes what
      // is actually listed. Summing only the date range meant a category
      // filter showed the whole month's figure above three filtered rows.
      this.sumMatching(query),
    ]);

    return { expenses, total, page, totalPages: Math.ceil(total / limit), periodTotal };
  }

  async findOne(userId: string, id: string): Promise<ExpenseDocument> {
    const expense = await this.expenseModel.findOne({ _id: id, userId }).exec();
    if (!expense) {
      throw new NotFoundException(this.i18n.t('expenses.not_found', { lang: getCurrentLang() }));
    }
    return expense;
  }

  async update(userId: string, id: string, updateExpenseDto: UpdateExpenseDto): Promise<ExpenseDocument> {
    const updateData: any = { ...updateExpenseDto };
    if (updateExpenseDto.date) {
      updateData.date = new Date(updateExpenseDto.date);
    }

    const expense = await this.expenseModel.findOneAndUpdate(
      { _id: id, userId },
      { $set: updateData },
      { new: true },
    ).exec();

    if (!expense) {
      throw new NotFoundException(this.i18n.t('expenses.not_found', { lang: getCurrentLang() }));
    }
    return expense;
  }

  async remove(userId: string, id: string): Promise<void> {
    const result = await this.expenseModel.deleteOne({ _id: id, userId }).exec();
    if (result.deletedCount === 0) {
      throw new NotFoundException(this.i18n.t('expenses.not_found', { lang: getCurrentLang() }));
    }
  }

  async getTotalByDateRange(userId: string, startDate?: Date, endDate?: Date): Promise<number> {
    return this.sumMatching(buildDateRangeQuery(userId, startDate, endDate));
  }

  // Sums whatever the given query selects. findAll hands it the fully
  // filtered query; the dashboard's date-range totals go through
  // getTotalByDateRange above.
  private async sumMatching(query: any): Promise<number> {
    const result = await this.expenseModel.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          total: { $sum: '$amount' },
        },
      },
    ]).exec();

    return result[0]?.total || 0;
  }

  async getByCategory(userId: string, startDate?: Date, endDate?: Date): Promise<{ category: string; total: number }[]> {
    return this.expenseModel.aggregate([
      { $match: buildDateRangeQuery(userId, startDate, endDate) },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
        },
      },
      {
        $project: {
          _id: 0,
          category: '$_id',
          total: 1,
        },
      },
      {
        $sort: { total: -1 },
      },
    ]).exec();
  }

  // month is 1-12, taken in the given IANA timezone. Months with no expenses are omitted.
  async getMonthlyTotals(userId: string, startDate: Date, endDate: Date, timezone: string): Promise<{ month: number; total: number }[]> {
    return this.expenseModel.aggregate([
      { $match: buildDateRangeQuery(userId, startDate, endDate) },
      {
        $group: {
          _id: { $month: { date: '$date', timezone } },
          total: { $sum: '$amount' },
        },
      },
      {
        $project: {
          _id: 0,
          month: '$_id',
          total: 1,
        },
      },
    ]).exec();
  }
}
