import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type IncomeDocument = Income & Document;

@Schema({ timestamps: true })
export class Income {
  @Prop({ required: true })
  userId: string;

  @Prop({ required: true })
  amount: number;

  @Prop({ required: true })
  category: string;

  @Prop({ default: '' })
  source: string;

  @Prop({ required: true })
  date: Date;

  @Prop({ default: '' })
  notes: string;
}

export const IncomeSchema = SchemaFactory.createForClass(Income);
IncomeSchema.index({ userId: 1, date: -1 });
