import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  Param,
  Patch,
  Post,
  Put,
  UnauthorizedException,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { getSessionToken } from "../auth/bearer-token";
import { AuthService } from "../auth/auth.service";
import { GuestsService } from "./guests.service";

@Controller("sites/:id/guests")
export class GuestsController {
  constructor(
    private readonly authService: AuthService,
    private readonly guestsService: GuestsService,
  ) {}

  @Get()
  async listGuests(
    @Param("id") id: string,
    @Headers("authorization") authorization?: string,
    @Headers("cookie") cookieHeader?: string,
  ) {
    const user = await this.getUserOrThrow(authorization, cookieHeader);

    return this.guestsService.listGuests(user.id, id);
  }

  @Post()
  async createGuests(
    @Param("id") id: string,
    @Body() body: unknown,
    @Headers("authorization") authorization?: string,
    @Headers("cookie") cookieHeader?: string,
  ) {
    const user = await this.getUserOrThrow(authorization, cookieHeader);

    return this.guestsService.createGuests(user.id, id, body);
  }

  @Post("sent")
  async markGuestsSent(
    @Param("id") id: string,
    @Body() body: unknown,
    @Headers("authorization") authorization?: string,
    @Headers("cookie") cookieHeader?: string,
  ) {
    const user = await this.getUserOrThrow(authorization, cookieHeader);

    return this.guestsService.markGuestsSent(user.id, id, body);
  }

  @Get("seating")
  async getSeating(
    @Param("id") id: string,
    @Headers("authorization") authorization?: string,
    @Headers("cookie") cookieHeader?: string,
  ) {
    const user = await this.getUserOrThrow(authorization, cookieHeader);

    return this.guestsService.getSeating(user.id, id);
  }

  @Put("seating")
  async saveSeating(
    @Param("id") id: string,
    @Body() body: unknown,
    @Headers("authorization") authorization?: string,
    @Headers("cookie") cookieHeader?: string,
  ) {
    const user = await this.getUserOrThrow(authorization, cookieHeader);

    return this.guestsService.saveSeating(user.id, id, body);
  }

  @Patch("seating/visibility")
  async setSeatingVisibility(
    @Param("id") id: string,
    @Body() body: unknown,
    @Headers("authorization") authorization?: string,
    @Headers("cookie") cookieHeader?: string,
  ) {
    const user = await this.getUserOrThrow(authorization, cookieHeader);

    return this.guestsService.setSeatingVisibility(user.id, id, body);
  }

  @Get(":guestId/preview")
  async previewPersonalInvite(
    @Param("id") id: string,
    @Param("guestId") guestId: string,
    @Headers("authorization") authorization?: string,
    @Headers("cookie") cookieHeader?: string,
  ) {
    const user = await this.getUserOrThrow(authorization, cookieHeader);

    return this.guestsService.previewPersonalInvite(user.id, id, guestId);
  }

  @Patch(":guestId")
  async updateGuest(
    @Param("id") id: string,
    @Param("guestId") guestId: string,
    @Body() body: unknown,
    @Headers("authorization") authorization?: string,
    @Headers("cookie") cookieHeader?: string,
  ) {
    const user = await this.getUserOrThrow(authorization, cookieHeader);

    return this.guestsService.updateGuest(user.id, id, guestId, body);
  }

  @Post(":guestId/token")
  async regenerateGuestToken(
    @Param("id") id: string,
    @Param("guestId") guestId: string,
    @Headers("authorization") authorization?: string,
    @Headers("cookie") cookieHeader?: string,
  ) {
    const user = await this.getUserOrThrow(authorization, cookieHeader);

    return this.guestsService.regenerateGuestToken(user.id, id, guestId);
  }

  @Post(":guestId/sent")
  async markGuestSent(
    @Param("id") id: string,
    @Param("guestId") guestId: string,
    @Headers("authorization") authorization?: string,
    @Headers("cookie") cookieHeader?: string,
  ) {
    const user = await this.getUserOrThrow(authorization, cookieHeader);

    return this.guestsService.markGuestSent(user.id, id, guestId);
  }

  @Delete(":guestId/sent")
  async unmarkGuestSent(
    @Param("id") id: string,
    @Param("guestId") guestId: string,
    @Headers("authorization") authorization?: string,
    @Headers("cookie") cookieHeader?: string,
  ) {
    const user = await this.getUserOrThrow(authorization, cookieHeader);

    return this.guestsService.markGuestSent(user.id, id, guestId, false);
  }

  @Delete(":guestId")
  async deleteGuest(
    @Param("id") id: string,
    @Param("guestId") guestId: string,
    @Headers("authorization") authorization?: string,
    @Headers("cookie") cookieHeader?: string,
  ) {
    const user = await this.getUserOrThrow(authorization, cookieHeader);

    return this.guestsService.deleteGuest(user.id, id, guestId);
  }

  private async getUserOrThrow(authorization?: string, cookieHeader?: string) {
    const user = await this.authService.getCurrentUser(
      getSessionToken(authorization, cookieHeader),
    );

    if (!user) {
      throw new UnauthorizedException({
        error: "Войдите в аккаунт.",
      });
    }

    return user;
  }
}

@Controller("invites")
export class PersonalInvitesController {
  constructor(private readonly guestsService: GuestsService) {}

  @Throttle({
    default: { limit: 30, ttl: 60_000 },
    hourly: { limit: 300, ttl: 3_600_000 },
  })
  @Get(":token")
  getPersonalInvite(@Param("token") token: string) {
    return this.guestsService.getPersonalInvite(token);
  }

  @Throttle({
    default: { limit: 15, ttl: 60_000 },
    hourly: { limit: 40, ttl: 3_600_000 },
  })
  @Post(":token/responses")
  savePersonalResponse(@Param("token") token: string, @Body() body: unknown) {
    return this.guestsService.savePersonalResponse(token, body);
  }
}
