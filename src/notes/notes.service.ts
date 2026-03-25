import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Note, NoteDocument } from './schemas/note.schema';
import { CreateNoteDto, UpdateNoteDto } from './dto';
import { I18nService } from 'nestjs-i18n';
import { getCurrentLang } from '../common/utils/i18n.util';

@Injectable()
export class NotesService {
  constructor(
    @InjectModel(Note.name) private noteModel: Model<NoteDocument>,
    private readonly i18n: I18nService,
  ) {}

  async create(userId: string, createNoteDto: CreateNoteDto): Promise<NoteDocument> {
    const note = new this.noteModel({
      userId,
      ...createNoteDto,
    });
    return note.save();
  }

  async findAll(userId: string): Promise<NoteDocument[]> {
    return this.noteModel.find({ userId }).sort({ createdAt: -1 }).exec();
  }

  async findOne(userId: string, id: string): Promise<NoteDocument> {
    const note = await this.noteModel.findOne({ _id: id, userId }).exec();
    if (!note) {
      throw new NotFoundException(this.i18n.t('notes.not_found', { lang: getCurrentLang() }));
    }
    return note;
  }

  async update(userId: string, id: string, updateNoteDto: UpdateNoteDto): Promise<NoteDocument> {
    const note = await this.noteModel.findOneAndUpdate(
      { _id: id, userId },
      { $set: updateNoteDto },
      { new: true },
    ).exec();

    if (!note) {
      throw new NotFoundException(this.i18n.t('notes.not_found', { lang: getCurrentLang() }));
    }
    return note;
  }

  async remove(userId: string, id: string): Promise<void> {
    const result = await this.noteModel.deleteOne({ _id: id, userId }).exec();
    if (result.deletedCount === 0) {
      throw new NotFoundException(this.i18n.t('notes.not_found', { lang: getCurrentLang() }));
    }
  }
}
