// The bus route: one stop for each part of the portfolio, in the order the bus
// calls at them.
// Content for each stop comes from profile.ts.

import { experience, projects } from "./profile";

export type StationBuilding =
  | "canadaPlace"
  | "vancouverSpecial"
  | "clockTower"
  | "harbourCentre"
  | "koernerLibrary"
  | "centralLibrary"
  | "studentNest"
  | "bcPlace"
  | "barberCentre"
  | "scienceWorld"
  | "steamClock";

export type StationSection =
  | { type: "home" }
  | { type: "about" }
  | { type: "education" }
  | { type: "experience"; index: number }
  | { type: "project"; index: number }
  | { type: "skills" }
  | { type: "contact" };

export type Station = {
  id: string;
  name: string;
  building: StationBuilding;
  /** The Vancouver landmark the building is modelled on. */
  place: string;
  /** Accent colour for the stop, so neighbours look different. */
  color: string;
  section: StationSection;
};

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

type Landmark = Pick<Station, "building" | "place" | "color">;

// In the same order as the jobs and projects in profile.ts.
const jobLandmarks: Landmark[] = [
  { building: "harbourCentre", place: "Harbour Centre", color: "#6d8fb3" },
  { building: "koernerLibrary", place: "Koerner Library", color: "#5f9c94" },
];
const projectLandmarks: Landmark[] = [
  { building: "centralLibrary", place: "Central Library", color: "#c07a52" },
  { building: "studentNest", place: "The Nest", color: "#8b7fae" },
  { building: "bcPlace", place: "BC Place", color: "#c4636b" },
  { building: "barberCentre", place: "Irving K. Barber", color: "#cfa24a" },
];

export const stations: Station[] = [
  {
    id: "home",
    name: "Home",
    building: "canadaPlace",
    place: "Canada Place",
    color: "#c8553d",
    section: { type: "home" },
  },
  {
    id: "about",
    name: "About me",
    building: "vancouverSpecial",
    place: "Vancouver Special",
    color: "#d98b5f",
    section: { type: "about" },
  },
  {
    id: "education",
    name: "Education",
    building: "clockTower",
    place: "Ladner Clock Tower",
    color: "#6d8fb3",
    section: { type: "education" },
  },
  ...experience.map(
    (job, index): Station => ({
      id: slug(job.company),
      name: job.company.replace("UBC Campus and Community Planning", "UBC Planning"),
      ...jobLandmarks[index % jobLandmarks.length],
      section: { type: "experience", index },
    }),
  ),
  ...projects.map(
    (project, index): Station => ({
      id: slug(project.name),
      name: project.name,
      ...projectLandmarks[index % projectLandmarks.length],
      section: { type: "project", index },
    }),
  ),
  {
    id: "skills",
    name: "Skills",
    building: "scienceWorld",
    place: "Science World",
    color: "#7d8fbf",
    section: { type: "skills" },
  },
  {
    id: "contact",
    name: "Contact",
    building: "steamClock",
    place: "Gastown Steam Clock",
    color: "#c8553d",
    section: { type: "contact" },
  },
];
