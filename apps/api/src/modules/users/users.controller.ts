import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthenticatedUser, RequestWithAuth } from '../../common/auth/auth.types';
import {
  CurrentUser,
  RequirePermissions,
  RequirePlatformRoles,
} from '../../common/decorators/auth.decorators';
import { PlatformRolesGuard } from '../../common/guards/platform-roles.guard';
import { AdminUpdateUserStatusDto, UpdateProfileDto } from './dto/users.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth('bearer-jwt')
@Controller()
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('users/me')
  @ApiOperation({ summary: 'Get current authenticated user profile' })
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.usersService.getMyProfile(user.id);
  }

  @Patch('users/me')
  @ApiOperation({ summary: 'Update current user profile (no role/status mass assignment)' })
  updateMe(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: UpdateProfileDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.usersService.updateMyProfile(user, dto, {
      requestId: req.requestId,
      ipAddress: req.ip,
      userAgent:
        typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : undefined,
    });
  }

  @Patch('admin/users/:userId/status')
  @UseGuards(PlatformRolesGuard)
  @RequirePlatformRoles('PLATFORM_ADMIN')
  @RequirePermissions('user:admin_manage')
  @ApiOperation({ summary: 'Suspend, deactivate, or reactivate a user account (PLATFORM_ADMIN)' })
  adminUpdateStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() dto: AdminUpdateUserStatusDto,
    @Req() req: RequestWithAuth,
  ) {
    return this.usersService.adminUpdateStatus(actor, userId, dto, {
      requestId: req.requestId,
      ipAddress: req.ip,
      userAgent:
        typeof req.headers['user-agent'] === 'string' ? req.headers['user-agent'] : undefined,
    });
  }
}
