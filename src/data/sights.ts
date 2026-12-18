// Vancouver sights hidden around the planet. Tapping one shows this card.

export type SightId = "seabus" | "orca" | "floatplane" | "geese" | "gun";

export type Sight = {
  name: string;
  /** What it says when tapped. */
  says: string;
  note: string;
};

export const sights: Record<SightId, Sight> = {
  seabus: {
    name: "The SeaBus",
    says: "Toot!",
    note: "The passenger ferry between downtown and North Vancouver, about 12 minutes across the inlet.",
  },
  orca: {
    name: "An orca",
    says: "Splash!",
    note: "Orcas swim the waters around Vancouver. Spotting one from shore makes your day.",
  },
  floatplane: {
    name: "A floatplane",
    says: "Vrrrm!",
    note: "They take off from Coal Harbour, right beside downtown, for Victoria and the islands.",
  },
  geese: {
    name: "Canada geese",
    says: "Honk!",
    note: "They own every lawn in the city, and they know it.",
  },
  gun: {
    name: "The Nine O'Clock Gun",
    says: "Boom!",
    note: "A cannon in Stanley Park that fires every night at nine. This one does too, on Vancouver time.",
  },
};

export const sightCount = Object.keys(sights).length;
