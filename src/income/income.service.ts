import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Income, IncomeDocument } from './schemas/income.schema';
import { CreateIncomeDto, UpdateIncomeDto } from './dto';
import { I18nService } from 'nestjs-i18n';
import { getCurrentLang } from '../common/utils/i18n.util';
import { buildDateRangeQuery, applyTextSearch } from '../common/utils/query.util';

@Injectable()
export class IncomeService {
  constructor(
    @InjectModel(Income.name) private incomeModel: Model<IncomeDocument>,
    private readonly i18n: I18nService,
  ) {}

  async create(userId: string, createIncomeDto: CreateIncomeDto): Promise<IncomeDocument> {
    const income = new this.incomeModel({
      userId,
      ...createIncomeDto,
      date: new Date(createIncomeDto.date),
    });
    return income.save();
  }

  async findAll(
    userId: string,
    startDate?: Date,
    endDate?: Date,
    category?: string,
    search?: string,
    page = 1,
    limit = 10,
  ): Promise<{ incomes: IncomeDocument[]; total: number; page: number; totalPages: number; periodTotal: number }> {
    const query = buildDateRangeQuery(userId, startDate, endDate);
    if (category) query.category = category;
    applyTextSearch(query, search, ['category', 'source', 'notes']);
    const skip = (page - 1) * limit;
    const [incomes, total, periodTotal] = await Promise.all([
      this.incomeModel.find(query).sort({ date: -1 }).skip(skip).limit(limit).exec(),
      this.incomeModel.countDocuments(query).exec(),
      // Mirrors the row query, so the header total matches the rows listed.
      this.sumMatching(query),
    ]);
    return { incomes, total, page, totalPages: Math.ceil(total / limit), periodTotal };
  }

  async findOne(userId: string, id: string): Promise<IncomeDocument> {
    const income = await this.incomeModel.findOne({ _id: id, userId }).exec();
    if (!income) {
      throw new NotFoundException(this.i18n.t('income.not_found', { lang: getCurrentLang() }));
    }
    return income;
  }

  async update(userId: string, id: string, updateIncomeDto: UpdateIncomeDto): Promise<IncomeDocument> {
    const updateData: any = { ...updateIncomeDto };
    if (updateIncomeDto.date) {
      updateData.date = new Date(updateIncomeDto.date);
    }

    const income = await this.incomeModel.findOneAndUpdate(
      { _id: id, userId },
      { $set: updateData },
      { new: true },
    ).exec();

    if (!income) {
      throw new NotFoundException(this.i18n.t('income.not_found', { lang: getCurrentLang() }));
    }
    return income;
  }

  async remove(userId: string, id: string): Promise<void> {
    const result = await this.incomeModel.deleteOne({ _id: id, userId }).exec();
    if (result.deletedCount === 0) {
      throw new NotFoundException(this.i18n.t('income.not_found', { lang: getCurrentLang() }));
    }
  }

  async getTotalByDateRange(userId: string, startDate?: Date, endDate?: Date): Promise<number> {
    return this.sumMatching(buildDateRangeQuery(userId, startDate, endDate));
  }

  // Sums whatever the given query selects. findAll hands it the fully
  // filtered query; the dashboard's date-range totals go through
  // getTotalByDateRange above.
  private async sumMatching(query: any): Promise<number> {
    const result = await this.incomeModel.aggregate([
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
    return this.incomeModel.aggregate([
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
    ]).exec();
  }

  // month is 1-12, taken in the given IANA timezone. Months with no income are omitted.
  async getMonthlyTotals(userId: string, startDate: Date, endDate: Date, timezone: string): Promise<{ month: number; total: number }[]> {
    return this.incomeModel.aggregate([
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
