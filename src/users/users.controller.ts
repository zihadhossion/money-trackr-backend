import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Put,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { Request } from "express";
import type { UploadApiErrorResponse, UploadApiResponse } from "cloudinary";

import { UsersService } from "./users.service";
import { AuthGuard } from "../common/guards/auth.guard";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { AuthUserDto } from "../auth/dto";
import cloudinary from "../config/cloudinary.config";

import { UpdateSettingsDto, UpdateProfileDto } from "./dto";

const multer = require("multer");

const allowedImageTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const profileImageStorage = multer.memoryStorage();

@Controller("users")
@UseGuards(AuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get("settings")
  async getSettings(@CurrentUser() user: AuthUserDto) {
    const settings = await this.usersService.getSettings(user.uid);
    return { settings };
  }

  @Put("profile")
  async updateProfile(
    @CurrentUser() user: AuthUserDto,
    @Body() updateProfileDto: UpdateProfileDto,
  ) {
    const updatedUser = await this.usersService.updateProfile(
      user.uid,
      updateProfileDto,
    );
    return { user: updatedUser };
  }

  @Post("profile/image")
  @UseInterceptors(
    FileInterceptor("image", {
      storage: profileImageStorage,
      limits: { fileSize: 2 * 1024 * 1024 },
      fileFilter: (
        _req: Request,
        file: any,
        callback: (error: Error | null, acceptFile: boolean) => void,
      ) => {
        if (!allowedImageTypes.has(file.mimetype)) {
          callback(
            new BadRequestException(
              "Only JPG, PNG, WEBP, and GIF images are allowed",
            ),
            false,
          );
          return;
        }

        callback(null, true);
      },
    }),
  )
  async uploadProfileImage(
    @CurrentUser() user: AuthUserDto,
    @UploadedFile() file: any,
  ) {
    if (
      !process.env.CLOUDINARY_CLOUD_NAME ||
      !process.env.CLOUDINARY_API_KEY ||
      !process.env.CLOUDINARY_API_SECRET
    ) {
      throw new BadRequestException("Cloudinary is not configured");
    }

    if (!file) {
      throw new BadRequestException("Image file is required");
    }

    const existingUser = await this.usersService.findByUid(user.uid);
    if (!existingUser) {
      throw new BadRequestException("User not found");
    }

    const folder = process.env.CLOUDINARY_FOLDER || undefined;
    const uploadResult = await new Promise<UploadApiResponse>((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        { folder },
        (error: UploadApiErrorResponse | undefined, result: UploadApiResponse | undefined) => {
          if (error || !result) {
            reject(error || new Error("Cloudinary upload failed"));
            return;
          }

          resolve(result);
        },
      );

      uploadStream.end(file.buffer);
    });

    if (existingUser.photoPublicId) {
      try {
        await cloudinary.uploader.destroy(existingUser.photoPublicId);
      } catch (error) {
        console.warn("Failed to remove previous profile image", error);
      }
    }

    const updatedUser = await this.usersService.updateProfileImage(user.uid, {
      photoURL: uploadResult.secure_url,
      photoPublicId: uploadResult.public_id,
    });

    return { user: updatedUser, photoURL: uploadResult.secure_url };
  }

  @Put("settings")
  async updateSettings(
    @CurrentUser() user: AuthUserDto,
    @Body() updateSettingsDto: UpdateSettingsDto,
  ) {
    const updatedUser = await this.usersService.updateSettings(
      user.uid,
      updateSettingsDto,
    );
    return { settings: updatedUser.settings };
  }
}
