import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { InviteGuestStore } from "../guests/invite-guest.store";
import { InviteSeatingStore } from "../guests/invite-seating.store";
import { PaymentOrderStore } from "../payments/payment-order.store";
import { S3StorageService } from "../storage/s3-storage.service";
import { InviteResponseStore } from "./invite-response.store";
import { InviteSiteStore } from "./invite-site.store";
import { InviteTemplateStore } from "./invite-template.store";
import { CatalogMusicController } from "./catalog-music.controller";
import { SitesController } from "./sites.controller";
import { SitesService } from "./sites.service";

@Module({
  controllers: [CatalogMusicController, SitesController],
  exports: [InviteResponseStore, InviteSiteStore, SitesService],
  imports: [AuthModule],
  providers: [
    // Guests and seating of a deleted draft go with it.
    InviteGuestStore,
    InviteResponseStore,
    InviteSeatingStore,
    InviteSiteStore,
    InviteTemplateStore,
    // Read-only here, to tell a payment in progress from a plain draft on the dashboard.
    PaymentOrderStore,
    S3StorageService,
    SitesService,
  ],
})
export class SitesModule {}
