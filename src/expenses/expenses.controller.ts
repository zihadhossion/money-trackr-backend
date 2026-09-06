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
import { ExpensesService } from './expenses.service';
import { CreateExpenseDto, UpdateExpenseDto } from './dto';
import { parseDateParam } from '../common/utils/query.util';
import { AuthGuard } from '../common/guards/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUserDto } from '../auth/dto';

@Controller('expenses')
@UseGuards(AuthGuard)
export class ExpensesController {
  constructor(private readonly expensesService: ExpensesService) {}

  @Post()
  async create(@CurrentUser() user: AuthUserDto, @Body() createExpenseDto: CreateExpenseDto) {
    const expense = await this.expensesService.create(user.uid, createExpenseDto);
    return { expense };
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
    const result = await this.expensesService.findAll(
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
    const expense = await this.expensesService.findOne(user.uid, id);
    return { expense };
  }

  @Put(':id')
  async update(
    @CurrentUser() user: AuthUserDto,
    @Param('id') id: string,
    @Body() updateExpenseDto: UpdateExpenseDto,
  ) {
    const expense = await this.expensesService.update(user.uid, id, updateExpenseDto);
    return { expense };
  }

  @Delete(':id')
  async remove(@CurrentUser() user: AuthUserDto, @Param('id') id: string) {
    await this.expensesService.remove(user.uid, id);
    return { success: true };
  }
}
