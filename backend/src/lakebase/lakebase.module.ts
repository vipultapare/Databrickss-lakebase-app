import { Global, Module } from '@nestjs/common';
import { LakebaseService } from './lakebase.service';

@Global()
@Module({
  providers: [LakebaseService],
  exports: [LakebaseService],
})
export class LakebaseModule {}
