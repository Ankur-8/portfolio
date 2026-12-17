// The train's route: one stop for each part of the portfolio, in riding order.
// Content for each stop comes from profile.ts.

import { experience, projects } from "./profile";

export type StationBuilding =
  | "station"
  | "cottage"
  | "school"
  | "office"
  | "workshop"
  | "observatory"
  | "post";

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
  /** Shown on the split-flap board: capitals, at most BOARD_WIDTH. */
  board: string;
  building: StationBuilding;
  /** Accent colour for the building, so neighbouring stops look different. */
  color: string;
  section: StationSection;
};

export const BOARD_WIDTH = 14;

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const board = (s: string) => s.toUpperCase().slice(0, BOARD_WIDTH);

const officeColors = ["#5b7fd6", "#8e6ad1"];
const workshopColors = ["#e07a4f", "#4fa3a5", "#d65b78", "#c9a43c"];

export const stations: Station[] = [
  {
    id: "home",
    name: "Home Station",
    board: "HOME STATION",
    building: "station",
    color: "#d2543f",
    section: { type: "home" },
  },
  {
    id: "about",
    name: "About me",
    board: "ABOUT ME",
    building: "cottage",
    color: "#c9573e",
    section: { type: "about" },
  },
  {
    id: "education",
    name: "Education",
    board: "EDUCATION",
    building: "school",
    color: "#c0453a",
    section: { type: "education" },
  },
  ...experience.map(
    (job, index): Station => ({
      id: slug(job.company),
      name: job.company.replace("UBC Campus and Community Planning", "UBC Planning"),
      board: board(
        job.company.replace("UBC Campus and Community Planning", "UBC Planning"),
      ),
      building: "office",
      color: officeColors[index % officeColors.length],
      section: { type: "experience", index },
    }),
  ),
  ...projects.map(
    (project, index): Station => ({
      id: slug(project.name),
      name: project.name,
      board: board(project.name),
      building: "workshop",
      color: workshopColors[index % workshopColors.length],
      section: { type: "project", index },
    }),
  ),
  {
    id: "skills",
    name: "Skills",
    board: "SKILLS",
    building: "observatory",
    color: "#7a6bd6",
    section: { type: "skills" },
  },
  {
    id: "contact",
    name: "Contact",
    board: "CONTACT",
    building: "post",
    color: "#d24a5c",
    section: { type: "contact" },
  },
];
