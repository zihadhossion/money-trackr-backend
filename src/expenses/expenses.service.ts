import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Expense, ExpenseDocument } from './schemas/expense.schema';
import { CreateExpenseDto } from './dto/create-expense.dto';
import { UpdateExpenseDto } from './dto/update-expense.dto';

@Injectable()
export class ExpensesService {
  constructor(@InjectModel(Expense.name) private expenseModel: Model<ExpenseDocument>) {}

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
  ): Promise<ExpenseDocument[]> {
    const query: any = { userId };

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = startDate;
      if (endDate) query.date.$lte = endDate;
    }

    if (category) {
      query.category = category;
    }

    return this.expenseModel.find(query).sort({ date: -1 }).exec();
  }

  async findOne(userId: string, id: string): Promise<ExpenseDocument> {
    const expense = await this.expenseModel.findOne({ _id: id, userId }).exec();
    if (!expense) {
      throw new NotFoundException('Expense not found');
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
      throw new NotFoundException('Expense not found');
    }
    return expense;
  }

  async remove(userId: string, id: string): Promise<void> {
    const result = await this.expenseModel.deleteOne({ _id: id, userId }).exec();
    if (result.deletedCount === 0) {
      throw new NotFoundException('Expense not found');
    }
  }

  async getTotalByDateRange(userId: string, startDate?: Date, endDate?: Date): Promise<number> {
    const match: any = { userId };
    if (startDate || endDate) {
      match.date = {};
      if (startDate) match.date.$gte = startDate;
      if (endDate) match.date.$lte = endDate;
    }

    const result = await this.expenseModel.aggregate([
      { $match: match },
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
    const match: any = { userId };
    if (startDate || endDate) {
      match.date = {};
      if (startDate) match.date.$gte = startDate;
      if (endDate) match.date.$lte = endDate;
    }

    return this.expenseModel.aggregate([
      { $match: match },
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
}
