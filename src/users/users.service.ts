import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';

interface CreateUserDto {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
}

interface UpdateSettingsDto {
  currency?: string;
  theme?: string;
  monthlyBudget?: number;
}

@Injectable()
export class UsersService {
  constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) {}

  async create(createUserDto: CreateUserDto): Promise<UserDocument> {
    const createdUser = new this.userModel(createUserDto);
    return createdUser.save();
  }

  async findByUid(uid: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ uid }).exec();
  }

  async updateSettings(uid: string, settings: UpdateSettingsDto): Promise<UserDocument | null> {
    return this.userModel.findOneAndUpdate(
      { uid },
      { $set: { settings } },
      { new: true },
    ).exec();
  }

  async getSettings(uid: string): Promise<{ currency: string; theme: string; monthlyBudget: number } | null> {
    const user = await this.findByUid(uid);
    return user?.settings || null;
  }
}
