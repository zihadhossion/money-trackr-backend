import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

export type UserDocument = User & Document;

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, unique: true })
  uid: string;

  @Prop({ required: true })
  email: string;

  @Prop({ default: '' })
  displayName: string;

  @Prop({ default: '' })
  photoURL: string;

  @Prop({ default: '' })
  photoPublicId: string;

  @Prop({ type: Object, default: { currency: 'BDT', theme: 'light', monthlyBudget: 0 } })
  settings: {
    currency: string;
    theme: string;
    monthlyBudget: number;
  };
}

export const UserSchema = SchemaFactory.createForClass(User);
