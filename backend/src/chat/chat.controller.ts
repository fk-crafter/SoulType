import {
  Controller,
  Get,
  Post,
  Body,
  Headers,
  Req,
  Res,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ChatService } from './chat.service';
import type { Request, Response } from 'express';
import { auth } from '../auth';
import { fromNodeHeaders } from 'better-auth/node';

@Controller('api/chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('history')
  async getHistory(@Req() req: Request) {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    if (!session?.user) throw new UnauthorizedException('User not identified');

    return this.chatService.getHistory(session.user.id);
  }

  @Post('send')
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  async sendMessage(
    @Req() req: Request,
    @Headers('x-user-lang') userLang: string,
    @Body() body: { content: string },
  ) {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    if (!session?.user) throw new UnauthorizedException('User not identified');

    const trimmedContent =
      typeof body?.content === 'string' ? body.content.trim() : '';
    if (!trimmedContent) {
      throw new BadRequestException('Message content cannot be empty');
    }
    if (trimmedContent.length > 4000) {
      throw new BadRequestException(
        'Message is too long (maximum 4000 characters)',
      );
    }

    const reply = await this.chatService.sendMessage(
      session.user.id,
      trimmedContent,
      userLang,
    );

    return {
      reply: reply.content,
      newScore: reply.newScore,
    };
  }

  @Post('stream')
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  async streamMessage(
    @Req() req: Request,
    @Res() res: Response,
    @Headers('x-user-lang') userLang: string,
    @Body() body: { content: string },
  ) {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });
    if (!session?.user) {
      throw new UnauthorizedException('Utilisateur non identifié');
    }

    const trimmedContent =
      typeof body?.content === 'string' ? body.content.trim() : '';
    if (!trimmedContent) {
      throw new BadRequestException('Le contenu du message ne peut pas être vide');
    }
    if (trimmedContent.length > 4000) {
      throw new BadRequestException(
        'Le message est trop long (maximum 4000 caractères)',
      );
    }

    req.socket?.setNoDelay(true);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();

    await this.chatService.streamMessage(
      session.user.id,
      trimmedContent,
      userLang,
      res,
    );
  }
}
