import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Put,
  Post,
  Req,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { Request } from "express";
import * as fs from "fs";
import * as path from "path";

import { UsersService } from "./users.service";
import { AuthGuard } from "../common/guards/auth.guard";
import { CurrentUser } from "../common/decorators/current-user.decorator";
import { AuthUserDto } from "../auth/dto";

import { UpdateSettingsDto, UpdateProfileDto } from "./dto";

const multer = require("multer");

const profileUploadDir = path.join(process.cwd(), "uploads", "profile");
const allowedImageTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const profileImageStorage = multer.diskStorage({
  destination: (
    _req: Request,
    _file: any,
    callback: (error: Error | null, destination: string) => void,
  ) => {
    fs.mkdirSync(profileUploadDir, { recursive: true });
    callback(null, profileUploadDir);
  },
  filename: (
    _req: Request,
    file: any,
    callback: (error: Error | null, filename: string) => void,
  ) => {
    const extension =
      path.extname(file.originalname || "").toLowerCase() || ".jpg";
    callback(
      null,
      `${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`,
    );
  },
});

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
    @Req() req: Request,
  ) {
    if (!file) {
      throw new BadRequestException("Image file is required");
    }

    const publicBaseUrl =
      process.env.API_PUBLIC_URL || `${req.protocol}://${req.get("host")}/api`;
    const photoURL = `${publicBaseUrl}/uploads/profile/${file.filename}`;
    const updatedUser = await this.usersService.updateProfileImage(
      user.uid,
      photoURL,
    );

    return { user: updatedUser, photoURL };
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
