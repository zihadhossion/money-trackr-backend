import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Income, IncomeDocument } from './schemas/income.schema';
import { CreateIncomeDto } from './dto/create-income.dto';
import { UpdateIncomeDto } from './dto/update-income.dto';

@Injectable()
export class IncomeService {
  constructor(@InjectModel(Income.name) private incomeModel: Model<IncomeDocument>) {}

  async create(userId: string, createIncomeDto: CreateIncomeDto): Promise<IncomeDocument> {
    const income = new this.incomeModel({
      userId,
      ...createIncomeDto,
      date: new Date(createIncomeDto.date),
    });
    return income.save();
  }

  async findAll(userId: string, startDate?: Date, endDate?: Date): Promise<IncomeDocument[]> {
    const query: any = { userId };

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = startDate;
      if (endDate) query.date.$lte = endDate;
    }

    return this.incomeModel.find(query).sort({ date: -1 }).exec();
  }

  async findOne(userId: string, id: string): Promise<IncomeDocument> {
    const income = await this.incomeModel.findOne({ _id: id, userId }).exec();
    if (!income) {
      throw new NotFoundException('Income not found');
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
      throw new NotFoundException('Income not found');
    }
    return income;
  }

  async remove(userId: string, id: string): Promise<void> {
    const result = await this.incomeModel.deleteOne({ _id: id, userId }).exec();
    if (result.deletedCount === 0) {
      throw new NotFoundException('Income not found');
    }
  }

  async getTotalByDateRange(userId: string, startDate?: Date, endDate?: Date): Promise<number> {
    const match: any = { userId };
    if (startDate || endDate) {
      match.date = {};
      if (startDate) match.date.$gte = startDate;
      if (endDate) match.date.$lte = endDate;
    }

    const result = await this.incomeModel.aggregate([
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

    return this.incomeModel.aggregate([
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
    ]).exec();
  }
}
