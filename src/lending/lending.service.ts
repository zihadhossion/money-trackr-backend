import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Lending, LendingDocument } from './schemas/lending.schema';
import { CreateLendingDto, UpdateLendingDto } from './dto';
import { I18nService } from 'nestjs-i18n';
import { getCurrentLang } from '../common/utils/i18n.util';
import { buildDateRangeQuery, applyTextSearch } from '../common/utils/query.util';

@Injectable()
export class LendingService {
  constructor(
    @InjectModel(Lending.name) private lendingModel: Model<LendingDocument>,
    private readonly i18n: I18nService,
  ) {}

  async create(userId: string, createLendingDto: CreateLendingDto): Promise<Lending> {
    const createdLending = new this.lendingModel({
      ...createLendingDto,
      userId,
      remainingAmount: createLendingDto.amount,
      status: 'PENDING',
      repayments: [],
    });
    return createdLending.save();
  }

  async findAll(
    userId: string,
    startDate?: Date,
    endDate?: Date,
    page = 1,
    limit = 10,
    type?: string,
    status?: string,
    search?: string,
  ): Promise<{ lendings: Lending[]; total: number; page: number; totalPages: number }> {
    const query = buildDateRangeQuery(userId, startDate, endDate);
    if (type) query.type = type;
    if (status) query.status = status;
    applyTextSearch(query, search, ['personName', 'notes']);
    const skip = (page - 1) * limit;
    const [lendings, total] = await Promise.all([
      this.lendingModel.find(query).sort({ date: -1 }).skip(skip).limit(limit).exec(),
      this.lendingModel.countDocuments(query).exec(),
    ]);
    return { lendings, total, page, totalPages: Math.ceil(total / limit) };
  }

  async findOne(id: string, userId: string): Promise<Lending> {
    const lending = await this.lendingModel.findOne({ _id: id, userId }).exec();
    if (!lending) {
      throw new NotFoundException(this.i18n.t('lending.not_found', { lang: getCurrentLang() }));
    }
    return lending;
  }

  async update(id: string, userId: string, updateLendingDto: UpdateLendingDto): Promise<Lending> {
    const existingLending = await this.findOne(id, userId);
    
    // If amount is updated and it was fully pending, update remainingAmount too
    if (updateLendingDto.amount !== undefined && existingLending.status === 'PENDING') {
      updateLendingDto.remainingAmount = updateLendingDto.amount;
    }

    const updatedLending = await this.lendingModel
      .findOneAndUpdate({ _id: id, userId }, updateLendingDto, { new: true })
      .exec();
    
    if (!updatedLending) {
      throw new NotFoundException(this.i18n.t('lending.not_found', { lang: getCurrentLang() }));
    }
    
    return updatedLending;
  }

  async remove(id: string, userId: string): Promise<void> {
    const result = await this.lendingModel.deleteOne({ _id: id, userId }).exec();
    if (result.deletedCount === 0) {
      throw new NotFoundException(this.i18n.t('lending.not_found', { lang: getCurrentLang() }));
    }
  }

  async addRepayment(id: string, userId: string, amount: number): Promise<Lending> {
    const lending = await this.findOne(id, userId);

    if (amount <= 0) {
      throw new Error(this.i18n.t('lending.repayment_must_be_positive', { lang: getCurrentLang() }));
    }

    if (amount > lending.remainingAmount) {
      throw new Error(this.i18n.t('lending.repayment_exceeds_remaining', { lang: getCurrentLang(), args: { amount, remaining: lending.remainingAmount } }));
    }

    const newRemainingAmount = lending.remainingAmount - amount;
    let newStatus = lending.status;

    if (newRemainingAmount === 0) {
      newStatus = 'PAID';
    } else if (newRemainingAmount < lending.amount) {
      newStatus = 'PARTIAL';
    }

    const updatedLending = await this.lendingModel
      .findOneAndUpdate(
        { _id: id, userId },
        { 
          $set: { 
            remainingAmount: newRemainingAmount, 
            status: newStatus 
          },
          $push: {
            repayments: { amount, date: new Date() }
          }
        },
        { new: true },
      )
      .exec();

    if (!updatedLending) {
      throw new NotFoundException(this.i18n.t('lending.not_found', { lang: getCurrentLang() }));
    }

    return updatedLending;
  }

  async getSummary(userId: string) {
    const lendings = await this.lendingModel.find({ userId }).exec();
    const summary = lendings.reduce(
      (acc, curr) => {
        if (curr.type === 'LENT') {
          acc.totalLent += curr.remainingAmount;
        } else {
          acc.totalBorrowed += curr.remainingAmount;
        }
        return acc;
      },
      { totalLent: 0, totalBorrowed: 0 },
    );
    return summary;
  }

  async getTotalFlowsByDateRange(userId: string, startDate?: Date, endDate?: Date) {
    const query: any = { userId };
    const repaymentQuery: any = { userId };

    if (startDate || endDate) {
      query.date = {};
      repaymentQuery['repayments.date'] = {};
      if (startDate) {
        query.date.$gte = startDate;
        repaymentQuery['repayments.date'].$gte = startDate;
      }
      if (endDate) {
        query.date.$lte = endDate;
        repaymentQuery['repayments.date'].$lte = endDate;
      }
    }

    const [initialFlows, repaymentFlows] = await Promise.all([
      // Initial Lent/Borrowed amounts in the range
      this.lendingModel.find(query).exec(),
      // Repayments made in the range
      this.lendingModel.find(repaymentQuery).exec(),
    ]);

    let totalLent = 0;
    let totalBorrowed = 0;
    let totalRepaymentsReceived = 0; // From LENT records
    let totalRepaymentsPaid = 0;     // From BORROWED records

    initialFlows.forEach(l => {
      if (l.type === 'LENT') totalLent += l.amount;
      else totalBorrowed += l.amount;
    });

    repaymentFlows.forEach(l => {
      l.repayments.forEach(r => {
        const isInRange = (!startDate || r.date >= startDate) && (!endDate || r.date <= endDate);
        if (isInRange) {
          if (l.type === 'LENT') totalRepaymentsReceived += r.amount;
          else totalRepaymentsPaid += r.amount;
        }
      });
    });

    return {
      totalLent,
      totalBorrowed,
      totalRepaymentsReceived,
      totalRepaymentsPaid,
    };
  }
}
