import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LendingService } from './lending.service';
import { LendingController } from './lending.controller';
import { Lending, LendingSchema } from './schemas/lending.schema';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Lending.name, schema: LendingSchema }]),
    AuthModule,
],
  controllers: [LendingController],
  providers: [LendingService],
  exports: [LendingService],
})
export class LendingModule {}
