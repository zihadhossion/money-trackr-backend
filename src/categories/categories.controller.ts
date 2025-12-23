import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUser } from '../auth/auth.service';

@Controller('categories')
@UseGuards(AuthGuard)
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Post()
  async create(@CurrentUser() user: AuthUser, @Body() createCategoryDto: CreateCategoryDto) {
    const category = await this.categoriesService.create(user.uid, createCategoryDto);
    return { category };
  }

  @Get()
  async findAll(@CurrentUser() user: AuthUser, @Query('type') type?: string) {
    const categories = await this.categoriesService.findAll(user.uid, type);
    return { categories };
  }

  @Get(':id')
  async findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const category = await this.categoriesService.findOne(user.uid, id);
    return { category };
  }

  @Put(':id')
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() updateData: Partial<CreateCategoryDto>,
  ) {
    const category = await this.categoriesService.update(user.uid, id, updateData);
    return { category };
  }

  @Delete(':id')
  async remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    await this.categoriesService.remove(user.uid, id);
    return { success: true };
  }
}
