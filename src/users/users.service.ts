import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model } from "mongoose";
import { User, UserDocument } from "./schemas/user.schema";
import { UpdateSettingsDto } from "./dto/update-settings.dto";
import { UpdateProfileDto } from "./dto/update-profile.dto";

interface CreateUserDto {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  photoPublicId?: string;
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

  async findByEmail(email: string): Promise<UserDocument | null> {
    return this.userModel.findOne({ email }).exec();
  }

  async updateProfile(
    uid: string,
    profile: UpdateProfileDto,
  ): Promise<UserDocument> {
    const updateQuery: Record<string, any> = {};
    if (profile.displayName !== undefined)
      updateQuery["displayName"] = profile.displayName;

    const user = Object.keys(updateQuery).length
      ? await this.userModel
          .findOneAndUpdate({ uid }, { $set: updateQuery }, { new: true })
          .exec()
      : await this.findByUid(uid);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return user;
  }

  async updateProfileImage(
    uid: string,
    profileImage: { photoURL: string; photoPublicId: string },
  ): Promise<UserDocument> {
    const user = await this.userModel
      .findOneAndUpdate(
        { uid },
        { $set: { photoURL: profileImage.photoURL, photoPublicId: profileImage.photoPublicId } },
        { new: true },
      )
      .exec();

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return user;
  }

  async updateSettings(
    uid: string,
    settings: UpdateSettingsDto,
  ): Promise<UserDocument> {
    const updateQuery: Record<string, any> = {};
    if (settings.currency !== undefined)
      updateQuery["settings.currency"] = settings.currency;
    if (settings.theme !== undefined)
      updateQuery["settings.theme"] = settings.theme;
    if (settings.monthlyBudget !== undefined)
      updateQuery["settings.monthlyBudget"] = settings.monthlyBudget;

    const user = Object.keys(updateQuery).length
      ? await this.userModel
          .findOneAndUpdate({ uid }, { $set: updateQuery }, { new: true })
          .exec()
      : await this.findByUid(uid);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return user;
  }

  async getSettings(
    uid: string,
  ): Promise<{
    currency: string;
    theme: string;
    monthlyBudget: number;
  } | null> {
    const user = await this.findByUid(uid);
    return user?.settings || null;
  }
}
