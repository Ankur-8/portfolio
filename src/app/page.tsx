import {
  education,
  experience,
  profile,
  projects,
  skills,
} from "@/data/profile";
import Planet from "@/components/planet/Planet";

const nav = [
  { href: "#about", label: "About" },
  { href: "#experience", label: "Experience" },
  { href: "#projects", label: "Projects" },
  { href: "#skills", label: "Skills" },
  { href: "#contact", label: "Contact" },
];

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 py-14 sm:py-16">
      <h2 className="mb-8 font-mono text-sm uppercase tracking-[0.2em] text-accent">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <li className="rounded-full border border-line px-3 py-1 font-mono text-xs text-muted">
      {children}
    </li>
  );
}

function ExternalLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="underline decoration-line underline-offset-4 transition-colors hover:text-accent hover:decoration-accent"
    >
      {children}
    </a>
  );
}

export default function Home() {
  return (
    <>
      <div className="fixed inset-0 -z-10">
        <Planet />
      </div>
      <header className="sticky top-0 z-10 border-b border-line bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-6">
          <a href="#top" className="font-mono text-sm font-semibold">
            ab<span className="text-accent">.</span>
          </a>
          <nav aria-label="Sections">
            <ul className="flex gap-4 text-sm text-muted sm:gap-6">
              {nav.map((item) => (
                <li
                  key={item.href}
                  className={item.href === "#skills" ? "hidden sm:block" : ""}
                >
                  <a
                    href={item.href}
                    className="transition-colors hover:text-foreground"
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
        <section className="pb-10 pt-20 sm:pt-28">
          <p className="mb-4 font-mono text-sm text-accent">Hi, I&apos;m</p>
          <h1 className="text-4xl font-semibold tracking-tight sm:text-6xl">
            {profile.name}
          </h1>
          <p className="mt-3 text-xl text-muted sm:text-2xl">{profile.role}</p>
          <p className="mt-6 max-w-xl text-lg leading-relaxed">
            {profile.tagline}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={`mailto:${profile.email}`}
              className="rounded-md bg-accent px-5 py-2.5 text-sm font-medium text-accent-contrast transition-opacity hover:opacity-90"
            >
              Get in touch
            </a>
            <a
              href={profile.links.github}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md border border-line px-5 py-2.5 text-sm font-medium transition-colors hover:border-accent hover:text-accent"
            >
              GitHub
            </a>
            <a
              href={profile.links.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md border border-line px-5 py-2.5 text-sm font-medium transition-colors hover:border-accent hover:text-accent"
            >
              LinkedIn
            </a>
          </div>
        </section>

        <Section id="about" title="About">
          <div className="space-y-4 text-lg leading-relaxed">
            {profile.about.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
        </Section>

        <Section id="experience" title="Experience">
          <ol className="space-y-12">
            {experience.map((job) => (
              <li key={`${job.company}-${job.title}`}>
                <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
                  <h3 className="text-lg font-semibold">
                    {job.title}{" "}
                    <span className="text-accent">· {job.company}</span>
                  </h3>
                  <p className="shrink-0 font-mono text-xs text-muted">
                    {job.period}
                  </p>
                </div>
                <p className="mt-1 text-sm text-muted">{job.location}</p>
                <ul className="mt-4 space-y-2">
                  {job.points.map((point) => (
                    <li
                      key={point}
                      className="relative pl-5 leading-relaxed before:absolute before:left-0 before:top-[0.7em] before:h-1.5 before:w-1.5 before:rounded-full before:bg-accent"
                    >
                      {point}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </Section>

        <Section id="projects" title="Projects">
          <div className="grid gap-5 sm:grid-cols-2">
            {projects.map((project) => (
              <article
                key={project.name}
                className="flex flex-col rounded-xl border border-line bg-surface p-6 transition-colors hover:border-accent"
              >
                <h3 className="text-lg font-semibold">{project.name}</h3>
                <p className="mt-2 text-muted">{project.summary}</p>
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
                  <div className="mt-4 flex gap-4 text-sm">
                    {project.repo && (
                      <ExternalLink href={project.repo}>Code</ExternalLink>
                    )}
                    {project.demo && (
                      <ExternalLink href={project.demo}>Live demo</ExternalLink>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        </Section>

        <Section id="skills" title="Skills">
          <dl className="space-y-6">
            {skills.map((s) => (
              <div key={s.group} className="sm:grid sm:grid-cols-[9rem_1fr]">
                <dt className="mb-2 text-sm font-medium text-muted sm:mb-0 sm:pt-1">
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

          <div className="mt-12 rounded-xl border border-line bg-surface p-6">
            <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-baseline">
              <h3 className="text-lg font-semibold">{education.school}</h3>
              <p className="font-mono text-xs text-muted">{education.period}</p>
            </div>
            <p className="mt-1 text-muted">{education.degree}</p>
            <p className="mt-4 text-sm leading-relaxed">
              <span className="font-medium">Coursework: </span>
              {education.coursework.join(" · ")}
            </p>
          </div>
        </Section>

        <Section id="contact" title="Contact">
          <p className="max-w-xl text-2xl font-semibold leading-snug sm:text-3xl">
            Have a role, project or idea in mind? I&apos;d love to hear about it.
          </p>
          <a
            href={`mailto:${profile.email}`}
            className="mt-6 inline-block text-lg underline decoration-accent underline-offset-4 transition-colors hover:text-accent"
          >
            {profile.email}
          </a>
        </Section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-3xl flex-col justify-between gap-3 px-4 py-8 text-sm text-muted sm:flex-row sm:px-6">
          <p>
            © 2026 {profile.name}
          </p>
          <div className="flex gap-5">
            <ExternalLink href={profile.links.github}>GitHub</ExternalLink>
            <ExternalLink href={profile.links.linkedin}>LinkedIn</ExternalLink>
          </div>
        </div>
      </footer>
    </>
  );
}
