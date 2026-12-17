"use client";

import { useEffect, useRef } from "react";
import {
  education,
  experience,
  profile,
  projects,
  skills,
} from "@/data/profile";
import { Close, Github, Linkedin, Mail, Train } from "@/components/icons";

function Heading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-4 font-mono text-[11px] uppercase tracking-[0.25em] text-accent">
      {children}
    </h2>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <li className="rounded-full border border-line bg-white/5 px-2.5 py-0.5 text-xs text-foreground/85">
      {children}
    </li>
  );
}

/**
 * The whole portfolio on one scrolling page, for a quick read or for
 * browsers that can't draw the planet.
 */
export default function Express({
  onClose,
  onRide,
}: {
  /** Omitted when there is nothing to go back to. */
  onClose?: () => void;
  onRide?: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    if (!onClose) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="express-title"
      className="absolute inset-0 z-40 overflow-y-auto bg-background/80 backdrop-blur-xl"
    >
      <div className="mx-auto max-w-3xl px-5 pb-20 pt-6 sm:px-8">
        <div className="sticky top-0 z-10 -mx-5 mb-6 flex items-center justify-between border-b border-line bg-background/95 px-5 py-3 sm:-mx-8 sm:px-8">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-muted">
            Express · 30 seconds
          </p>
          <div className="flex gap-2">
            {onRide && (
              <button
                onClick={onRide}
                className="flex items-center gap-2 rounded-full bg-accent-soft px-4 py-2 text-sm font-semibold text-accent-contrast transition hover:opacity-90"
              >
                <Train size={16} /> Ride the train
              </button>
            )}
            {onClose && (
              <button
                ref={closeRef}
                onClick={onClose}
                aria-label="Close express version"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-line transition-colors hover:border-accent hover:text-accent"
              >
                <Close size={16} />
              </button>
            )}
          </div>
        </div>

        <header>
          <h1
            id="express-title"
            className="font-display text-4xl font-bold tracking-tight text-accent-soft sm:text-6xl"
          >
            {profile.name}
          </h1>
          <p className="mt-2 text-lg text-muted sm:text-xl">{profile.role}</p>
          <p className="mt-5 max-w-xl text-lg leading-relaxed">{profile.tagline}</p>
          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            <a
              href={`mailto:${profile.email}`}
              className="flex items-center gap-2 rounded-full bg-accent-soft px-4 py-2 font-semibold text-accent-contrast transition hover:opacity-90"
            >
              <Mail size={16} /> {profile.email}
            </a>
            <a
              href={profile.links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-full border border-line px-4 py-2 transition-colors hover:border-accent hover:text-accent"
            >
              <Linkedin size={16} /> LinkedIn
            </a>
            <a
              href={profile.links.github}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-full border border-line px-4 py-2 transition-colors hover:border-accent hover:text-accent"
            >
              <Github size={16} /> GitHub
            </a>
          </div>
        </header>

        <section className="mt-14">
          <Heading>Experience</Heading>
          <ol className="space-y-8">
            {experience.map((job) => (
              <li key={`${job.company}-${job.title}`}>
                <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
                  <h3 className="text-lg font-semibold">
                    {job.title} <span className="text-accent">· {job.company}</span>
                  </h3>
                  <p className="shrink-0 font-mono text-xs text-muted">{job.period}</p>
                </div>
                <p className="mt-2 leading-relaxed text-foreground/85">{job.points[0]}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="mt-14">
          <Heading>Projects</Heading>
          <div className="grid gap-4 sm:grid-cols-2">
            {projects.map((project) => (
              <article key={project.name} className="glass flex flex-col rounded-2xl p-5">
                <h3 className="text-lg font-semibold text-accent-soft">{project.name}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-foreground/85">
                  {project.summary}
                </p>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {project.stack.map((tech) => (
                    <Tag key={tech}>{tech}</Tag>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-14">
          <Heading>Skills</Heading>
          <dl className="space-y-5">
            {skills.map((s) => (
              <div key={s.group} className="sm:grid sm:grid-cols-[9rem_1fr]">
                <dt className="mb-2 text-sm text-muted sm:mb-0 sm:pt-0.5">{s.group}</dt>
                <dd>
                  <ul className="flex flex-wrap gap-1.5">
                    {s.items.map((item) => (
                      <Tag key={item}>{item}</Tag>
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-14">
          <Heading>Education</Heading>
          <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
            <h3 className="text-lg font-semibold">{education.school}</h3>
            <p className="font-mono text-xs text-muted">{education.period}</p>
          </div>
          <p className="mt-1 text-foreground/85">{education.degree}</p>
        </section>

        <section className="mt-14">
          <Heading>Contact</Heading>
          <p className="max-w-xl text-2xl font-semibold leading-snug text-accent-soft sm:text-3xl">
            Have a role, project or idea in mind? I&apos;d love to hear about it.
          </p>
          <a
            href={`mailto:${profile.email}`}
            className="mt-5 inline-block text-lg underline decoration-accent underline-offset-4 transition-colors hover:text-accent"
          >
            {profile.email}
          </a>
        </section>
      </div>
    </div>
  );
}
