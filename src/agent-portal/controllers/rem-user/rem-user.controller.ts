import {
  UseGuards,
  Controller,
  Headers,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UnauthorizedException,
  BadRequestException,
  UseInterceptors,
  Patch,
} from '@nestjs/common';

import {
  RemUserService,
  UserCreationResponse,
} from '../../services/rem-user/rem-user.service';
import { RemUser } from '../../../database/models/rem-users.model';
import * as opentracing from 'opentracing';
import { WhereOptions } from 'sequelize';
import {
  CreateUserDto,
  UpdateUserDto,
  SendEmailDto,
  CreateSuperCheckerDto,
  CreateBranchAgentDto,
  UpdateBranchAgentDto,
  UpdateSuperCheckerDto,
} from '../../dto/rem-user.dto';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtGuard } from '../../../auth/jwt.guard';
import { LoginDto } from '../../dto/login.dto';
import { MailerService } from '../../../shared/services/mailer/mailer.service';
import { AESEncryptionInterceptor } from '../../../middleware/encryption/encryption.service';
import { AnyArray } from 'mongoose';
@ApiTags('Users')
@Controller('rem-users')
// @ApiBearerAuth('access_token') // 🔹 Must match the name used in Swagger setup
export class RemUserController {
  constructor(
    private readonly userService: RemUserService,
    private readonly mailService: MailerService,
  ) {}

  @UseGuards(JwtGuard)
  @Get()
  @UseInterceptors(AESEncryptionInterceptor)
  async findAll(@Query() params: Record<string, any> = {}): Promise<any> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('find-all-users-request');

    const {
      sortBy = 'created_at',
      sortOrder = 'DESC',
      ...whereParams
    } = params;
    const whereCondition: WhereOptions<RemUser> =
      whereParams as WhereOptions<RemUser>;

    const order: any[] = [[sortBy, sortOrder.toUpperCase()]];

    const result = await this.userService.findAll(span, whereCondition, order);
    span.finish();
    return result;
  }

  // @UseGuards(JwtGuard)
  @Post()
  // @UseInterceptors(AESEncryptionInterceptor)
  @ApiOperation({ summary: 'Create a new user' })
  @ApiResponse({
    status: 201,
    description: 'The user has been successfully created.',
    type: RemUser,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid data provided.',
  })
  async createUser(
    @Body() createUserDto: CreateUserDto,
    @Headers('Authorization') authHeader: string, // Extract Authorization header
  ): Promise<UserCreationResponse> {
    // Ensure the return type matches the custom response
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('create-user-request');
    const token = authHeader?.replace('Bearer ', '');
    if (false) {
      throw new UnauthorizedException(
        'Authorization token is missing or invalid',
      );
    }
    try {
      return await this.userService.createUser(span, createUserDto, token);
    } finally {
      span.finish();
    }
  }

  @UseGuards(JwtGuard)
  @Put(':id')
  @UseInterceptors(AESEncryptionInterceptor)
  @ApiOperation({ summary: 'Update a user' })
  @ApiResponse({
    status: 200,
    description: 'The user has been successfully updated.',
    type: RemUser,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid data provided.',
  })
  @ApiResponse({ status: 404, description: 'User not found.' })
  @ApiBody({ type: UpdateUserDto }) // ✅ Ensure Swagger shows request body
  async update(
    @Param('id') id: string,
    @Body() updateUserDto: Partial<UpdateUserDto>,
  ): Promise<RemUser> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('update-user-request');

    try {
      return await this.userService.updateUser(span, id, updateUserDto);
    } finally {
      span.finish();
    }
  }

  @Post('login')
  @ApiOperation({ summary: 'User login' })
  @ApiResponse({ status: 200, description: 'User logged in successfully' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  // @UseInterceptors(AESEncryptionInterceptor)
  async login(@Body() loginDto: LoginDto) {
    return this.userService.login(loginDto);
  }

  @UseGuards(JwtGuard)
  @Get('email')
  @ApiOperation({ summary: 'Find user by email' })
  @ApiResponse({ status: 200, description: 'User found', type: RemUser })
  @ApiResponse({ status: 404, description: 'User not found' })
  async findByEmail(@Query('email') email: string): Promise<RemUser> {
    return await this.userService.findByEmail(email);
  }

  @UseGuards(JwtGuard)
  @Post('refresh')
  @ApiOperation({ summary: 'Refresh access token' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        refresh_token: { type: 'string', example: 'your_refresh_token_here' },
      },
      required: ['refresh_token'],
    },
  })
  @ApiResponse({ status: 200, description: 'New access token generated' })
  @ApiResponse({ status: 401, description: 'Invalid or expired refresh token' })
  async refreshToken(
    @Body('refresh_token') refreshToken: string,
  ): Promise<{ access_token: string }> {
    return await this.userService.refreshToken(refreshToken);
  }

  @Post('forgot-password')
  @ApiOperation({ summary: 'Send password reset link' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        email: { type: 'string', example: 'user@example.com' },
      },
      required: ['email'],
    },
  })
  @ApiResponse({ status: 200, description: 'Password reset link sent' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async forgotPassword(
    @Body('email') email: string,
  ): Promise<{ message: string }> {
    return await this.userService.forgotPassword(email);
  }

  @Post('reset-password')
  @ApiOperation({ summary: 'Reset user password' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        token: { type: 'string', example: '' },
        newPassword: { type: 'string', example: '' },
        confirmPassword: { type: 'string', example: '' },
      },
      required: ['token', 'newPassword', 'confirmPassword'],
    },
  })
  @ApiResponse({ status: 200, description: 'Password reset successfully' })
  @ApiResponse({ status: 400, description: 'Passwords do not match' })
  @ApiResponse({ status: 401, description: 'Invalid or expired token' })
  async resetPassword(
    @Body('token') token: string,
    @Body('newPassword') newPassword: string,
    @Body('confirmPassword') confirmPassword: string,
  ): Promise<{ message: string }> {
    return await this.userService.resetPassword(
      token,
      newPassword,
      confirmPassword,
    );
  }

  @UseGuards(JwtGuard)
  @Post('send-email')
  @ApiOperation({
    summary: 'Send an email',
    description: 'Sends an email to the specified recipient.',
  })
  @ApiBody({
    type: SendEmailDto,
    description: 'Email details required to send an email',
  })
  @ApiResponse({ status: 200, description: 'Email sent successfully' })
  @ApiResponse({ status: 400, description: 'Invalid request data' })
  @ApiResponse({ status: 500, description: 'Failed to send email' })
  async sendEmail(@Body() body: SendEmailDto) {
    const { to, subject, text, html } = body;
    try {
      const result = await this.mailService.sendMail(to, subject, text, html);
      return { message: 'Email sent successfully', result };
    } catch (error) {
      return { message: 'Failed to send email', error: error.message };
    }
  }

  @Post('create-branch-agent')
  async createBranchAgent(@Body() dto: CreateBranchAgentDto) {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('create-super-checker-request');
    return this.userService.createBranchAgent(span, dto);
  }

  @Post('create-super-checker')
  async create(@Body() dto: CreateSuperCheckerDto) {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('create-super-checker-request');
    return this.userService.createSuperChecker(span, dto);
  }

  @Get('getAllSuperCheckers')
  @ApiOperation({ summary: 'Find user by email' })
  @ApiResponse({ status: 200, description: 'User found', type: RemUser })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getAllSuperCheckers(@Query('email') email: string): Promise<RemUser> {
    return await this.userService.getAllSuperCheckers();
  }

  @Get('getAllBranchAgents')
  @ApiOperation({ summary: 'Find user by email' })
  @ApiResponse({ status: 200, description: 'User found', type: RemUser })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getAllBranchAgents(@Query('email') email: string): Promise<any> {
    return await this.userService.getAllBranchAgents();
  }

  @Patch('update-branch-agent/:id')
  @ApiOperation({ summary: 'Update branch agent' })
  @ApiResponse({
    status: 200,
    description: 'Branch agent updated successfully',
  })
  @ApiResponse({ status: 404, description: 'User not found' })
  async updateBranchAgent(
    @Param('id') id: string,
    @Body() dto: UpdateBranchAgentDto,
  ) {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('update-branch-agent-request');
    console.log('first', id);
    return this.userService.updateBranchAgent(span, id, dto);
  }

  @Patch('update-super-checker/:id')
  @ApiOperation({ summary: 'Update super checker' })
  @ApiResponse({
    status: 200,
    description: 'Super checker updated successfully',
  })
  @ApiResponse({ status: 404, description: 'Super checker not found' })
  async updateSuperChecker(
    @Param('id') id: string,
    @Body() dto: UpdateSuperCheckerDto,
  ) {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('update-super-checker-request');
    return this.userService.updateSuperChecker(span, id, dto);
  }

  // @UseGuards(JwtGuard)
  @Patch('active-inactive/:id')
  @ApiOperation({ summary: 'Deactivate a user' })
  @ApiResponse({ status: 200, description: 'User successfully deactivated.' })
  @ApiResponse({ status: 404, description: 'User not found.' })
  async deactivate(
    @Param('id') id: string,
  ): Promise<{ message: string; data: any }> {
    const tracer = opentracing.globalTracer();
    const span = tracer.startSpan('deactivate-user-request');

    try {
      const updatedUser = await this.userService.deleteUser(span, id);
      return {
        message: 'User deactivated successfully',
        data: updatedUser,
      };
    } finally {
      span.finish();
    }
  }
}
