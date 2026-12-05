import type { ManagedInviteGuest } from "@/lib/invite-guest-types";

export type PlannerPerson = {
  /** The guest's group («Сторона невесты»…): it gives the person's colour. */
  group: string;
  guestId: string;
  id: string;
  label: string;
};

const GROUP_COLORS = [
  "#d4537e",
  "#1d9e75",
  "#378add",
  "#ba7517",
  "#7f77dd",
  "#d85a30",
  "#0f6e56",
  "#993556",
];
const NO_GROUP_COLOR = "#888780";
export const NO_GROUP_LABEL = "Без группы";

export function toPeople(guests: ManagedInviteGuest[]): PlannerPerson[] {
  return guests.flatMap((guest) =>
    guest.people.map((person, index) => ({
      group: guest.group,
      guestId: guest.id,
      id: person.id,
      label:
        person.name ||
        (guest.people.length > 1 ? `${guest.displayName}: гость ${index + 1}` : guest.displayName),
    })),
  );
}

/** One colour per guest group («Сторона невесты»…) in order of first appearance. */
export function getGroupColors(guests: ManagedInviteGuest[]) {
  const colors = new Map<string, string>();

  for (const guest of guests) {
    const group = guest.group.trim();

    if (group && !colors.has(group)) {
      colors.set(group, GROUP_COLORS[colors.size % GROUP_COLORS.length]);
    }
  }

  return (group: string) => colors.get(group.trim()) ?? NO_GROUP_COLOR;
}
