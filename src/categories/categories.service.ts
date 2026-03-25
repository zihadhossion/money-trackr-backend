import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Category, CategoryDocument } from './schemas/category.schema';
import { CreateCategoryDto } from './dto';
import { I18nService, I18nContext } from 'nestjs-i18n';

// Default categories
const DEFAULT_EXPENSE_CATEGORIES = [
  { name: 'Food', icon: '🍔', color: '#ef4444' },
  { name: 'Transport', icon: '🚗', color: '#f97316' },
  { name: 'Bills', icon: '📄', color: '#eab308' },
  { name: 'Entertainment', icon: '🎮', color: '#22c55e' },
  { name: 'Shopping', icon: '🛍️', color: '#06b6d4' },
  { name: 'Health', icon: '💊', color: '#8b5cf6' },
  { name: 'Education', icon: '📚', color: '#ec4899' },
  { name: 'Other', icon: '📦', color: '#64748b' },
];

const DEFAULT_INCOME_CATEGORIES = [
  { name: 'Salary', icon: '💰', color: '#22c55e' },
  { name: 'Freelance', icon: '💻', color: '#3b82f6' },
  { name: 'Gifts', icon: '🎁', color: '#ec4899' },
  { name: 'Investment', icon: '📈', color: '#8b5cf6' },
  { name: 'Other', icon: '💵', color: '#64748b' },
];

@Injectable()
export class CategoriesService {
  constructor(
    @InjectModel(Category.name) private categoryModel: Model<CategoryDocument>,
    private readonly i18n: I18nService,
  ) {}

  private get lang(): string {
    return I18nContext.current()?.lang ?? 'en';
  }

  async initializeDefaultCategories(userId: string): Promise<void> {
    const existingCategories = await this.categoryModel.findOne({ userId }).exec();
    
    if (!existingCategories) {
      const expenseCategories = DEFAULT_EXPENSE_CATEGORIES.map(cat => ({
        userId,
        ...cat,
        type: 'expense',
        isDefault: true,
      }));

      const incomeCategories = DEFAULT_INCOME_CATEGORIES.map(cat => ({
        userId,
        ...cat,
        type: 'income',
        isDefault: true,
      }));

      await this.categoryModel.insertMany([...expenseCategories, ...incomeCategories]);
    }
  }

  async create(userId: string, createCategoryDto: CreateCategoryDto): Promise<CategoryDocument> {
    const category = new this.categoryModel({
      userId,
      ...createCategoryDto,
      isDefault: false,
    });
    return category.save();
  }

  async findAll(userId: string, type?: string): Promise<CategoryDocument[]> {
    await this.initializeDefaultCategories(userId);
    
    const query: any = { userId };
    if (type) {
      query.type = type;
    }
    return this.categoryModel.find(query).sort({ isDefault: -1, name: 1 }).exec();
  }

  async findOne(userId: string, id: string): Promise<CategoryDocument> {
    const category = await this.categoryModel.findOne({ _id: id, userId }).exec();
    if (!category) {
      throw new NotFoundException(this.i18n.t('categories.not_found', { lang: this.lang }));
    }
    return category;
  }

  async update(userId: string, id: string, updateData: Partial<CreateCategoryDto>): Promise<CategoryDocument> {
    const category = await this.categoryModel.findOneAndUpdate(
      { _id: id, userId, isDefault: false },
      { $set: updateData },
      { new: true },
    ).exec();

    if (!category) {
      throw new NotFoundException(this.i18n.t('categories.not_found_or_cannot_modify', { lang: this.lang }));
    }
    return category;
  }

  async remove(userId: string, id: string): Promise<void> {
    const result = await this.categoryModel.deleteOne({ _id: id, userId, isDefault: false }).exec();
    if (result.deletedCount === 0) {
      throw new NotFoundException(this.i18n.t('categories.not_found_or_cannot_delete', { lang: this.lang }));
    }
  }
}
