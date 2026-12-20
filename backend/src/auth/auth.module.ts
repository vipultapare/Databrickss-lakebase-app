import { Global, Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { DatabricksAuthGuard } from './databricks-auth.guard';

@Global()
@Module({
  controllers: [AuthController],
  providers: [AuthService, DatabricksAuthGuard],
  exports: [AuthService, DatabricksAuthGuard],
})
export class AuthModule {}
