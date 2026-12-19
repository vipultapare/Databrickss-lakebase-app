import {
  Controller,
  Get,
  NotImplementedException,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import type { AuthUserContext } from './auth.types';
import { CurrentUser } from './current-user.decorator';
import { DatabricksAuthGuard } from './databricks-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('mode')
  getMode() {
    return {
      mode: this.authService.getAuthMode(),
    };
  }

  @Get('me')
  @UseGuards(DatabricksAuthGuard)
  getMe(@CurrentUser() user: AuthUserContext) {
    // Never expose accessToken back to the browser
    return {
      email: user.email,
      displayName: user.displayName ?? null,
      authMode: user.mode,
    };
  }

  @Get('login')
  login() {
    const mode = this.authService.getAuthMode();
    if (mode !== 'databricks-oauth') {
      throw new NotImplementedException(
        `Browser SSO redirect (/auth/login) is only enabled in AUTH_MODE=databricks-oauth (current mode: ${mode}).`,
      );
    }
    throw new NotImplementedException(
      'Configure DATABRICKS_CLIENT_ID and DATABRICKS_CLIENT_SECRET from Account Console to enable custom OAuth SSO redirect.',
    );
  }

  @Get('callback')
  callback() {
    throw new NotImplementedException(
      'OAuth callback exchange is reserved for AUTH_MODE=databricks-oauth (Trial/Paid workspace with Account Console).',
    );
  }
}
