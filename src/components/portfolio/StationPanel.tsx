"use client";

import { education, experience, profile, projects, skills } from "@/data/profile";
import type { Station } from "@/data/stations";
import { ArrowRight, Github, Linkedin, Mail } from "@/components/icons";

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <li
          key={item}
          className="rounded-full border border-line bg-foreground/5 px-2.5 py-0.5 text-[11px] text-foreground/85"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="mb-2 mt-5 font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
      {children}
    </h3>
  );
}

function Points({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((point) => (
        <li
          key={point}
          className="relative pl-4 text-sm leading-relaxed text-foreground/85 before:absolute before:left-0 before:top-[0.6em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-accent"
        >
          {point}
        </li>
      ))}
    </ul>
  );
}

function Out({ href, children }: { href: string; children: React.ReactNode }) {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="inline-flex items-center gap-1.5 text-sm text-foreground/85 underline decoration-line underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
    >
      {children}
    </a>
  );
}

function Links() {
  return (
    <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
      <Out href={`mailto:${profile.email}`}>
        <Mail size={15} /> Email
      </Out>
      <Out href={profile.links.linkedin}>
        <Linkedin size={15} /> LinkedIn
      </Out>
      <Out href={profile.links.github}>
        <Github size={15} /> GitHub
      </Out>
    </div>
  );
}

function Body({ station, onExpress }: { station: Station; onExpress: () => void }) {
  const section = station.section;
  switch (section.type) {
    case "home":
      return (
        <>
          <p className="text-lg font-semibold text-primary">{profile.name}</p>
          <p className="mt-2 leading-relaxed text-foreground/85">{profile.tagline}</p>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Use the bus stop sign, the stops along the bottom or the arrow
            keys, or tap a building to ride there.
          </p>
          <button
            onClick={onExpress}
            className="mt-4 rounded-full border border-line px-4 py-2 text-sm transition-colors hover:border-accent hover:text-accent"
          >
            Shortcut: 30-second version
          </button>
          <Links />
        </>
      );
    case "about":
      return (
        <div className="space-y-3 leading-relaxed text-foreground/85">
          {profile.about.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      );
    case "education":
      return (
        <>
          <p className="text-lg font-semibold text-primary">{education.school}</p>
          <p className="mt-1 text-sm text-foreground/85">{education.degree}</p>
          <p className="mt-1 font-mono text-xs text-muted">{education.period}</p>
          <Label>Coursework</Label>
          <Chips items={education.coursework} />
        </>
      );
    case "experience": {
      const job = experience[section.index];
      return (
        <>
          <p className="text-lg font-semibold text-primary">{job.title}</p>
          <p className="mt-1 text-sm text-foreground/85">{job.company}</p>
          <p className="mt-1 font-mono text-xs text-muted">
            {job.period} · {job.location}
          </p>
          <Label>What I did</Label>
          <Points items={job.points} />
        </>
      );
    }
    case "project": {
      const project = projects[section.index];
      return (
        <>
          <p className="leading-relaxed text-foreground/90">{project.summary}</p>
          <Label>Built with</Label>
          <Chips items={project.stack} />
          <Label>Highlights</Label>
          <Points items={project.points} />
          {(project.repo || project.demo) && (
            <div className="mt-5 flex gap-5">
              {project.repo && <Out href={project.repo}>Code</Out>}
              {project.demo && <Out href={project.demo}>Live demo</Out>}
            </div>
          )}
        </>
      );
    }
    case "skills":
      return (
        <>
          {skills.map((group, i) => (
            <div key={group.group}>
              {i === 0 ? (
                <h3 className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                  {group.group}
                </h3>
              ) : (
                <Label>{group.group}</Label>
              )}
              <Chips items={group.items} />
            </div>
          ))}
        </>
      );
    case "contact":
      return (
        <>
          <p className="text-xl font-semibold leading-snug text-primary">
            Have a role, project or idea in mind? I&apos;d love to hear about it.
          </p>
          <a
            href={`mailto:${profile.email}`}
            className="mt-4 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary transition hover:opacity-90"
          >
            <Mail size={16} /> {profile.email}
          </a>
          <Links />
        </>
      );
  }
}

export default function StationPanel({
  station,
  stop,
  next,
  onContinue,
  onClose,
  onExpress,
}: {
  station: Station;
  /** The stop's number on the route, starting from 0 at Home. */
  stop: number;
  next: Station | null;
  onContinue: () => void;
  onClose: () => void;
  onExpress: () => void;
}) {
  return (
    <aside
      aria-labelledby="station-title"
      className="paper pointer-events-auto flex max-h-full w-full flex-col overflow-hidden rounded-xl"
    >
      <header className="flex items-baseline justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
        <h2
          id="station-title"
          className="font-display text-2xl font-bold tracking-tight text-primary sm:text-3xl"
        >
          {station.name}
        </h2>
        <span className="text-right font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
          Stop {stop}
          <span className="block whitespace-nowrap">{station.place}</span>
        </span>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 pt-3 sm:px-6">
        <Body station={station} onExpress={onExpress} />
      </div>
      <footer className="flex gap-2 border-t border-line p-3 sm:p-4">
        {next ? (
          <button
            onClick={onContinue}
            className="group flex min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary transition hover:opacity-90"
          >
            <span className="truncate">
              <span className="hidden sm:inline">Ride on to </span>
              <span className="sm:hidden">Next: </span>
              {next.name}
            </span>
            <ArrowRight size={16} className="shrink-0 transition-transform group-hover:translate-x-0.5" />
          </button>
        ) : (
          <button
            onClick={onContinue}
            className="flex flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-on-primary transition hover:opacity-90"
          >
            Ride back home
          </button>
        )}
        <button
          onClick={onClose}
          className="shrink-0 rounded-full border border-line px-4 py-2.5 text-sm transition-colors hover:border-accent hover:text-accent"
        >
          Close
        </button>
      </footer>
    </aside>
  );
}
