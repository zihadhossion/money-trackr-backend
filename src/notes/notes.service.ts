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

  async findAll(
    userId: string,
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{ notes: NoteDocument[]; total: number; page: number; totalPages: number }> {
    const query: any = { userId };

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (page - 1) * limit;
    const [notes, total] = await Promise.all([
      this.noteModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .exec(),
      this.noteModel.countDocuments(query).exec(),
    ]);

    return {
      notes,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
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
