import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type LendingDocument = Lending & Document;

@Schema({ timestamps: true })
export class Lending {
  @Prop({ required: true })
  userId: string;

  @Prop({ required: true })
  amount: number;

  @Prop({ required: true })
  personName: string;

  @Prop({ required: true, enum: ['LENT', 'BORROWED'] })
  type: string;

  @Prop({ required: true })
  date: Date;

  @Prop()
  dueDate: Date;

  @Prop({ required: true, enum: ['PENDING', 'PAID', 'PARTIAL'], default: 'PENDING' })
  status: string;

  @Prop({ required: true })
  remainingAmount: number;

  @Prop({ default: '' })
  notes: string;

  @Prop([{ amount: Number, date: Date }])
  repayments: { amount: number; date: Date }[];
}

export const LendingSchema = SchemaFactory.createForClass(Lending);
LendingSchema.index({ userId: 1, date: -1 });
