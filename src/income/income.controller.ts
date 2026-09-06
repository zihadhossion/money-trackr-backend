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
import { IncomeService } from './income.service';
import { CreateIncomeDto, UpdateIncomeDto } from './dto';
import { parseDateParam } from '../common/utils/query.util';
import { AuthGuard } from '../common/guards/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUserDto } from '../auth/dto';

@Controller('income')
@UseGuards(AuthGuard)
export class IncomeController {
  constructor(private readonly incomeService: IncomeService) {}

  @Post()
  async create(@CurrentUser() user: AuthUserDto, @Body() createIncomeDto: CreateIncomeDto) {
    const income = await this.incomeService.create(user.uid, createIncomeDto);
    return { income };
  }

  @Get()
  async findAll(
    @CurrentUser() user: AuthUserDto,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const start = parseDateParam(startDate);
    const end = parseDateParam(endDate);
    const result = await this.incomeService.findAll(
      user.uid,
      start,
      end,
      category,
      search,
      page ? parseInt(page, 10) : 1,
      limit ? parseInt(limit, 10) : 10,
    );
    return result;
  }

  @Get(':id')
  async findOne(@CurrentUser() user: AuthUserDto, @Param('id') id: string) {
    const income = await this.incomeService.findOne(user.uid, id);
    return { income };
  }

  @Put(':id')
  async update(
    @CurrentUser() user: AuthUserDto,
    @Param('id') id: string,
    @Body() updateIncomeDto: UpdateIncomeDto,
  ) {
    const income = await this.incomeService.update(user.uid, id, updateIncomeDto);
    return { income };
  }

  @Delete(':id')
  async remove(@CurrentUser() user: AuthUserDto, @Param('id') id: string) {
    await this.incomeService.remove(user.uid, id);
    return { success: true };
  }
}
