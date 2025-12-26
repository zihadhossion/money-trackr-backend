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
import { CreateNoteDto } from './dto/create-note.dto';
import { UpdateNoteDto } from './dto/update-note.dto';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import { AuthUser } from '../auth/auth.service';

@Controller('notes')
@UseGuards(AuthGuard)
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Post()
  async create(@CurrentUser() user: AuthUser, @Body() createNoteDto: CreateNoteDto) {
    const note = await this.notesService.create(user.uid, createNoteDto);
    return { note };
  }

  @Get()
  async findAll(@CurrentUser() user: AuthUser) {
    const notes = await this.notesService.findAll(user.uid);
    return { notes };
  }

  @Get(':id')
  async findOne(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const note = await this.notesService.findOne(user.uid, id);
    return { note };
  }

  @Put(':id')
  async update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() updateNoteDto: UpdateNoteDto,
  ) {
    const note = await this.notesService.update(user.uid, id, updateNoteDto);
    return { note };
  }

  @Delete(':id')
  async remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    await this.notesService.remove(user.uid, id);
    return { success: true };
  }
}
