// The bus route: one stop for each part of the portfolio, in the order the bus
// calls at them.
// Content for each stop comes from profile.ts.

import { experience, projects } from "./profile";

export type StationBuilding =
  | "home"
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
  building: StationBuilding;
  /** Accent colour for the building, so neighbouring stops look different. */
  color: string;
  section: StationSection;
};

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const officeColors = ["#6d8fb3", "#8b7fae"];
const workshopColors = ["#d08042", "#5f9c94", "#c4636b", "#cfa24a"];

export const stations: Station[] = [
  {
    id: "home",
    name: "Home",
    building: "home",
    color: "#c8553d",
    section: { type: "home" },
  },
  {
    id: "about",
    name: "About me",
    building: "cottage",
    color: "#d98b5f",
    section: { type: "about" },
  },
  {
    id: "education",
    name: "Education",
    building: "school",
    color: "#6d8fb3",
    section: { type: "education" },
  },
  ...experience.map(
    (job, index): Station => ({
      id: slug(job.company),
      name: job.company.replace("UBC Campus and Community Planning", "UBC Planning"),
      building: "office",
      color: officeColors[index % officeColors.length],
      section: { type: "experience", index },
    }),
  ),
  ...projects.map(
    (project, index): Station => ({
      id: slug(project.name),
      name: project.name,
      building: "workshop",
      color: workshopColors[index % workshopColors.length],
      section: { type: "project", index },
    }),
  ),
  {
    id: "skills",
    name: "Skills",
    building: "observatory",
    color: "#7d8fbf",
    section: { type: "skills" },
  },
  {
    id: "contact",
    name: "Contact",
    building: "post",
    color: "#c8553d",
    section: { type: "contact" },
  },
];
