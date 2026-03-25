import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { NotesService } from './notes.service';
import { CreateNoteDto, UpdateNoteDto } from './dto';
import { AuthGuard } from '../common/guards/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { AuthUserDto } from '../auth/dto';

@Controller('notes')
@UseGuards(AuthGuard)
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Post()
  async create(@CurrentUser() user: AuthUserDto, @Body() createNoteDto: CreateNoteDto) {
    const note = await this.notesService.create(user.uid, createNoteDto);
    return { note };
  }

  @Get()
  async findAll(@CurrentUser() user: AuthUserDto) {
    const notes = await this.notesService.findAll(user.uid);
    return { notes };
  }

  @Get(':id')
  async findOne(@CurrentUser() user: AuthUserDto, @Param('id') id: string) {
    const note = await this.notesService.findOne(user.uid, id);
    return { note };
  }

  @Put(':id')
  async update(
    @CurrentUser() user: AuthUserDto,
    @Param('id') id: string,
    @Body() updateNoteDto: UpdateNoteDto,
  ) {
    const note = await this.notesService.update(user.uid, id, updateNoteDto);
    return { note };
  }

  @Delete(':id')
  async remove(@CurrentUser() user: AuthUserDto, @Param('id') id: string) {
    await this.notesService.remove(user.uid, id);
    return { success: true };
  }
}
