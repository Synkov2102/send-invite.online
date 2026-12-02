"use client";

import { createContext, useContext, type ReactNode } from "react";
import type { PersonalInviteGuest } from "@/lib/invite-guest-types";
import type { InviteSitePalette } from "@/lib/invite-site-types";
import styles from "./guest-greeting.module.css";

type InviteGuestContextValue = {
  guest: PersonalInviteGuest;
  /** The template's colours, so guest blocks drawn outside CSS (the 3D hall) match it. */
  palette: InviteSitePalette | null;
  /** Null in the editor preview: the RSVP form then submits nowhere. */
  token: string | null;
};

const InviteGuestContext = createContext<InviteGuestContextValue | null>(null);

export function InviteGuestProvider({
  children,
  guest,
  palette,
  token,
}: Readonly<{
  children: ReactNode;
  guest?: PersonalInviteGuest;
  palette?: InviteSitePalette;
  token?: string;
}>) {
  if (!guest) {
    return children;
  }

  return (
    <InviteGuestContext.Provider value={{ guest, palette: palette ?? null, token: token ?? null }}>
      {children}
    </InviteGuestContext.Provider>
  );
}

/** The guest of a personal link or the editor's sample guest; null on the shared link. */
export function useInviteGuest() {
  return useContext(InviteGuestContext);
}

type GuestGreetingProps = Readonly<{
  /** Generic greeting shown on the shared link. */
  children: ReactNode;
  /** Custom markup for templates whose heading is split into styled parts. */
  render?: (salutation: string, name: string) => ReactNode;
  suffix?: string;
}>;

/** Swaps a template's «Дорогие гости» for «Дорогая Анна» on a personal link. */
export function GuestGreeting({ children, render, suffix = "" }: GuestGreetingProps) {
  const context = useInviteGuest();

  if (!context) {
    return children;
  }

  const { displayName, salutation } = context.guest;

  return (
    <span className={styles.name}>
      {render ? render(salutation, displayName) : `${salutation} ${displayName}${suffix}`}
    </span>
  );
}

/** For templates without a greeting line: prefixes the lead text on a personal link. */
export function GuestLeadGreeting() {
  const context = useInviteGuest();

  if (!context) {
    return null;
  }

  return (
    // strong, not span: templates style their own spans (a tiny «wedding day» caption).
    <strong className={styles.lead}>
      {context.guest.salutation} {context.guest.displayName}!
    </strong>
  );
}
