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
import { CreateCategoryDto } from './dto';
import { AuthGuard } from '../common/guards/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUserDto } from '../auth/dto';

@Controller('categories')
@UseGuards(AuthGuard)
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Post()
  async create(@CurrentUser() user: AuthUserDto, @Body() createCategoryDto: CreateCategoryDto) {
    const category = await this.categoriesService.create(user.uid, createCategoryDto);
    return { category };
  }

  @Get()
  async findAll(@CurrentUser() user: AuthUserDto, @Query('type') type?: string) {
    const categories = await this.categoriesService.findAll(user.uid, type);
    return { categories };
  }

  @Get(':id')
  async findOne(@CurrentUser() user: AuthUserDto, @Param('id') id: string) {
    const category = await this.categoriesService.findOne(user.uid, id);
    return { category };
  }

  @Put(':id')
  async update(
    @CurrentUser() user: AuthUserDto,
    @Param('id') id: string,
    @Body() updateData: Partial<CreateCategoryDto>,
  ) {
    const category = await this.categoriesService.update(user.uid, id, updateData);
    return { category };
  }

  @Delete(':id')
  async remove(@CurrentUser() user: AuthUserDto, @Param('id') id: string) {
    await this.categoriesService.remove(user.uid, id);
    return { success: true };
  }
}
