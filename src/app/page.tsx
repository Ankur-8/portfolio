import type { CSSProperties } from "react";
import { PixelArt, type Sprite } from "@/components/PixelArt";
import { RevealOnScroll } from "@/components/RevealOnScroll";
import {
  avatar,
  bolt,
  briefcase,
  envelope,
  gem,
  heart,
} from "@/components/sprites";
import {
  education,
  experience,
  profile,
  projects,
  skills,
} from "@/data/profile";

const nav = [
  { href: "#about", label: "About", mobile: false },
  { href: "#experience", label: "Experience", mobile: true },
  { href: "#projects", label: "Projects", mobile: true },
  { href: "#skills", label: "Skills", mobile: false },
  { href: "#contact", label: "Contact", mobile: true },
];

// Decorative twinkling pixels in the hero. desktopOnly stars would sit on
// top of the text in the single-column phone layout.
const stars: {
  top: string;
  left: string;
  size: number;
  color: string;
  delay: number;
  desktopOnly?: boolean;
}[] = [
  { top: "8%", left: "4%", size: 6, color: "var(--gold)", delay: 0 },
  { top: "18%", left: "62%", desktopOnly: true, size: 4, color: "var(--ink)", delay: 600 },
  { top: "4%", left: "88%", size: 8, color: "var(--pink)", delay: 1200 },
  { top: "46%", left: "96%", size: 4, color: "var(--gold)", delay: 300 },
  { top: "72%", left: "56%", desktopOnly: true, size: 6, color: "var(--pink)", delay: 1800 },
  { top: "86%", left: "92%", size: 4, color: "var(--ink)", delay: 900 },
  { top: "60%", left: "2%", desktopOnly: true, size: 4, color: "var(--ink)", delay: 1500 },
  { top: "30%", left: "40%", desktopOnly: true, size: 4, color: "var(--gold)", delay: 2100 },
];

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

function Section({
  id,
  title,
  icon,
  children,
}: {
  id: string;
  title: string;
  icon: Sprite;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 py-14 sm:py-16">
      <div data-reveal className="mb-10 flex items-center gap-4">
        <PixelArt sprite={icon} className="size-7 shrink-0" />
        <h2 className="font-pixel text-xs uppercase tracking-wider text-ink sm:text-sm">
          {title}
        </h2>
        <span className="pixel-dash h-1 flex-1" aria-hidden />
      </div>
      {children}
    </section>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <li className="pixel-tag px-2 py-0.5 font-pixel-ui text-xs text-muted">
      {children}
    </li>
  );
}

function ButtonLink({
  href,
  primary = false,
  external = false,
  children,
}: {
  href: string;
  primary?: boolean;
  external?: boolean;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`pixel-btn inline-block px-5 py-2.5 font-pixel-ui text-sm uppercase ${
        primary
          ? "bg-gold text-on-gold"
          : "bg-surface hover:bg-gold hover:text-on-gold"
      }`}
    >
      {children}
    </a>
  );
}

export default function Home() {
  return (
    <>
      <RevealOnScroll />

      <header className="sticky top-0 z-20 border-b-2 border-line bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <a
            href="#top"
            className="flex items-center gap-2 font-pixel text-[10px]"
            aria-label="Back to top"
          >
            <span className="pixel-box grid size-8 place-items-center bg-gold text-on-gold">
              AB
            </span>
          </a>
          <nav aria-label="Sections">
            <ul className="flex gap-5 font-pixel-ui text-sm text-muted sm:gap-7">
              {nav.map((item) => (
                <li
                  key={item.href}
                  className={item.mobile ? "" : "hidden sm:block"}
                >
                  <a
                    href={item.href}
                    className="nav-link transition-colors hover:text-foreground"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-3xl px-4 sm:px-6">
        {/* Hero */}
        <section className="relative isolate pb-12 pt-14 sm:pt-24">
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            {stars.map((s) => (
              <span
                key={`${s.top}-${s.left}`}
                className={`twinkle absolute ${s.desktopOnly ? "hidden sm:block" : ""}`}
                style={{
                  top: s.top,
                  left: s.left,
                  width: s.size,
                  height: s.size,
                  background: s.color,
                  ...delay(s.delay),
                }}
              />
            ))}
          </div>

          <div className="grid items-center gap-10 sm:grid-cols-[1fr_auto]">
            <div>
              <p className="intro font-pixel-ui text-sm uppercase text-ink"
              >
                &gt; Hello, world! I&apos;m
              </p>
              <h1
                style={delay(100)}
                className="intro mt-5 font-pixel text-[22px] leading-snug sm:text-4xl sm:leading-tight"
              >
                {profile.name}
                <span className="blink text-ink">_</span>
              </h1>
              <p
                style={delay(200)}
                className="intro mt-4 font-pixel-ui text-lg text-muted sm:text-xl"
              >
                {profile.role}
              </p>
              <p
                style={delay(300)}
                className="intro mt-6 max-w-xl text-lg leading-relaxed"
              >
                {profile.tagline}
              </p>
              <div
                style={delay(400)}
                className="intro mt-8 flex flex-wrap gap-4"
              >
                <ButtonLink href={`mailto:${profile.email}`} primary>
                  ▶ Get in touch
                </ButtonLink>
                <ButtonLink href={profile.links.github} external>
                  GitHub
                </ButtonLink>
                <ButtonLink href={profile.links.linkedin} external>
                  LinkedIn
                </ButtonLink>
              </div>
            </div>

            <div style={delay(250)} className="intro order-first sm:order-none">
              <div className="sprite-frame pixel-box inline-block bg-backdrop p-4 sm:p-5">
                <PixelArt
                  sprite={avatar}
                  className="sprite size-24 sm:size-40"
                  title="Pixel art of Ankur at a laptop"
                />
              </div>
            </div>
          </div>
        </section>

        <Section id="about" title="About" icon={heart}>
          <div className="space-y-4 text-lg leading-relaxed">
            {profile.about.map((p, i) => (
              <p key={p} data-reveal style={delay(i * 120)}>
                {p}
              </p>
            ))}
          </div>
        </Section>

        <Section id="experience" title="Experience" icon={briefcase}>
          <ol className="space-y-8">
            {experience.map((job, i) => (
              <li key={`${job.company}-${job.title}`} data-reveal style={delay(i * 120)}>
                <article className="pixel-card bg-surface p-5 sm:p-6">
                  <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
                    <h3 className="text-lg font-semibold">
                      {job.title}{" "}
                      <span className="text-ink">· {job.company}</span>
                    </h3>
                    <p className="shrink-0 font-pixel-ui text-xs text-muted">
                      {job.period}
                    </p>
                  </div>
                  <p className="mt-1 text-sm text-muted">{job.location}</p>
                  <ul className="mt-4 space-y-2">
                    {job.points.map((point) => (
                      <li
                        key={point}
                        className="relative pl-5 leading-relaxed before:absolute before:left-0 before:top-[0.6em] before:size-2 before:bg-ink"
                      >
                        {point}
                      </li>
                    ))}
                  </ul>
                </article>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="projects" title="Projects" icon={gem}>
          <div className="grid gap-6 sm:grid-cols-2">
            {projects.map((project, i) => (
              <div key={project.name} data-reveal style={delay((i % 2) * 120)}>
                <article className="pixel-card flex h-full flex-col bg-surface p-6">
                  <h3 className="font-pixel text-xs leading-relaxed sm:text-sm">
                    {project.name}
                  </h3>
                  <p className="mt-3 text-muted">{project.summary}</p>
                  <ul className="mt-4 space-y-2 text-sm leading-relaxed">
                    {project.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                  <ul className="mt-auto flex flex-wrap gap-2 pt-5">
                    {project.stack.map((tech) => (
                      <Tag key={tech}>{tech}</Tag>
                    ))}
                  </ul>
                  {(project.repo || project.demo) && (
                    <div className="mt-5 flex gap-3">
                      {project.repo && (
                        <ButtonLink href={project.repo} external>
                          Code
                        </ButtonLink>
                      )}
                      {project.demo && (
                        <ButtonLink href={project.demo} external>
                          Live demo
                        </ButtonLink>
                      )}
                    </div>
                  )}
                </article>
              </div>
            ))}
          </div>
        </Section>

        <Section id="skills" title="Skills" icon={bolt}>
          <dl className="space-y-6">
            {skills.map((s, i) => (
              <div
                key={s.group}
                data-reveal
                style={delay(i * 80)}
                className="sm:grid sm:grid-cols-[9rem_1fr]"
              >
                <dt className="mb-2 font-pixel-ui text-sm text-muted sm:mb-0 sm:pt-0.5">
                  {s.group}
                </dt>
                <dd>
                  <ul className="flex flex-wrap gap-2">
                    {s.items.map((item) => (
                      <Tag key={item}>{item}</Tag>
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>

          <div data-reveal className="mt-12">
            <article className="pixel-card bg-surface p-6">
              <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
                <h3 className="text-lg font-semibold">{education.school}</h3>
                <p className="font-pixel-ui text-xs text-muted">
                  {education.period}
                </p>
              </div>
              <p className="mt-1 text-muted">{education.degree}</p>
              <p className="mt-4 text-sm leading-relaxed">
                <span className="font-medium">Coursework: </span>
                {education.coursework.join(" · ")}
              </p>
            </article>
          </div>
        </Section>

        <Section id="contact" title="Contact" icon={envelope}>
          <div data-reveal className="pixel-box bg-surface p-6 sm:p-8">
            <p className="font-pixel text-sm leading-loose sm:text-lg">
              Have a role, project or idea in mind?
            </p>
            <p className="mt-3 text-lg text-muted">
              My inbox is always open. I&apos;d love to hear about it.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
              <ButtonLink href={`mailto:${profile.email}`} primary>
                ▶ Say hello
              </ButtonLink>
              <a
                href={`mailto:${profile.email}`}
                className="break-all underline decoration-2 underline-offset-4 transition-colors hover:text-ink"
              >
                {profile.email}
              </a>
            </div>
          </div>
        </Section>
      </main>

      <footer className="mt-10">
        <div className="pixel-ground" aria-hidden />
        <div className="bg-[#8b5a3c] text-[#fff3dd]">
          <div className="mx-auto flex max-w-3xl flex-col justify-between gap-3 px-4 py-6 font-pixel-ui text-sm sm:flex-row sm:px-6">
            <p>© 2026 {profile.name}</p>
            <div className="flex gap-6">
              <a
                href={profile.links.github}
                target="_blank"
                rel="noopener noreferrer"
                className="nav-link hover:text-[#ffc93c]"
              >
                GitHub
              </a>
              <a
                href={profile.links.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="nav-link hover:text-[#ffc93c]"
              >
                LinkedIn
              </a>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
