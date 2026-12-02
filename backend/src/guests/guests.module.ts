import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { SitesModule } from "../sites/sites.module";
import { GuestsController, PersonalInvitesController } from "./guests.controller";
import { GuestsService } from "./guests.service";
import { InviteGuestStore } from "./invite-guest.store";
import { InviteSeatingStore } from "./invite-seating.store";

@Module({
  controllers: [GuestsController, PersonalInvitesController],
  imports: [AuthModule, SitesModule],
  providers: [GuestsService, InviteGuestStore, InviteSeatingStore],
})
export class GuestsModule {}
