"use client";

import { FormEvent, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CertificationsSection } from "@/components/CertificationsSection";
import { EducationSection } from "@/components/EducationSection";
import { ExperienceSection } from "@/components/ExperienceSection";
import { Footer } from "@/components/Footer";
import { ProjectsSection } from "@/components/ProjectsSection";
import { SkillsSection } from "@/components/SkillsSection";
import { SpeakingAvatar } from "@/components/SpeakingAvatar";
import type { ContactInfo, GeneratePortfolioRequest, PortfolioData, SocialLinks } from "@/types/portfolio";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/generate-portfolio";

type ProfileLink = { label: string; href: string };
const JUNK_URL = /licdn\.com|linkedin\.com\/(uas|authwall|signup|legal|help|psettings)|\.(svg|png|jpe?g|gif|webp|css|js)(?:[?#]|$)/i;

function isCleanLink(href: string): boolean {
  if (JUNK_URL.test(href) || /^(mailto:|tel:)/i.test(href)) return !JUNK_URL.test(href);
  try {
    return /^https?:$/i.test(new URL(href).protocol);
  } catch {
    return false;
  }
}

function linkLabel(href: string): string {
  let host = "";
  try { host = new URL(href).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; }
  if (host.includes("github.com")) return "GitHub";
  if (host === "x.com" || host.endsWith(".x.com")) return "X";
  if (host.includes("twitter.com")) return "Twitter";
  if (host.includes("medium.com")) return "Medium";
  if (host.includes("youtube.com")) return "YouTube";
  if (host.includes("behance.net")) return "Behance";
  if (host.includes("dribbble.com")) return "Dribbble";
  return host;
}

function clientSummaryFallback(data: PortfolioData): string {
  const name = data.user_info?.name?.trim();
  const headline = data.user_info?.headline?.trim();
  const location = data.user_info?.location?.trim() || data.user_info?.contact_info?.location?.trim();
  const skills = data.skills.filter(Boolean).slice(0, 3);
  const opening = name
    ? `Hi! I'm ${name}'s AI avatar, and I'm here to walk you through their work and background.`
    : "Hi! I'm your AI avatar, and I'm here to walk you through this portfolio's work and background.";
  const subject = name || "They";
  const locationPrefix = location ? `Based in ${location}, ` : "";
  const overview = skills.length
    ? `${locationPrefix}${subject} bring${name ? "s" : ""} expertise in ${skills.join(", ")}, and more.`
    : headline
      ? `${locationPrefix}${subject} bring${name ? "s" : ""} experience as ${headline}.`
      : "Let's explore the experience, skills, and projects shared in this portfolio.";
  return `${opening} ${overview}`;
}

function safeSummary(data: PortfolioData): string {
  return /this professional|don't have specific details|do not have specific details/i.test(data.ai_summary)
    ? clientSummaryFallback(data)
    : data.ai_summary;
}

function profileLinks(links: SocialLinks | null, contact: ContactInfo | null | undefined): ProfileLink[] {
  const candidates: Array<[string, string | null | undefined]> = [
    ["LinkedIn", links?.linkedin], ["GitHub", links?.github], ["Website", links?.website || contact?.website],
    ["Email", links?.email || contact?.email ? `mailto:${links?.email || contact?.email}` : undefined],
    ["Phone", contact?.phone ? `tel:${contact.phone.replace(/[^+\d]/g, "")}` : undefined],
    ...((links?.other ?? []).map((url) => [linkLabel(url), url] as [string, string])),
  ];
  const seen = new Set<string>();
  return candidates.flatMap(([label, href]) => !href || !label || label === "Link" || !isCleanLink(href) || seen.has(href) ? [] : (seen.add(href), [{ label, href }]));
}

export default function Home() {
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [extraOpen, setExtraOpen] = useState(false);
  const [extraLinks, setExtraLinks] = useState({ github: "", twitter: "", website: "" });
  const [portfolio, setPortfolio] = useState<PortfolioData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showPasteFallback, setShowPasteFallback] = useState(false);
  const [pastedText, setPastedText] = useState("");

  const theme = useMemo(() => ({
    "--primary": portfolio?.ui_theme?.primary_color ?? "#7768f8",
    "--accent": portfolio?.ui_theme?.accent_color ?? "#30d5c8",
    "--surface": portfolio?.ui_theme?.background_color ?? "#0f1220",
  }) as React.CSSProperties, [portfolio]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsLoading(true);
    const extra_links = Object.fromEntries(Object.entries(extraLinks).filter(([, value]) => value.trim()));
    const profile_text = showPasteFallback ? pastedText.trim() : "";
    const payload: GeneratePortfolioRequest = {
      ...(linkedinUrl.trim() ? { linkedin_url: linkedinUrl.trim() } : {}),
      ...(profile_text ? { profile_text } : {}),
      extra_links,
    };
    try {
      const response = await fetch(API_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (response.status === 422) {
        const body = await response.json().catch(() => null);
        setError(body?.detail ?? "This profile is private or not publicly indexed.");
        setShowPasteFallback(true);
        return;
      }
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.detail ?? "We could not generate a portfolio right now.");
      }
      setPortfolio(await response.json() as PortfolioData);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "We could not generate a portfolio right now.");
    } finally {
      setIsLoading(false);
    }
  }

  function reset() {
    setPortfolio(null);
    setError(null);
    setShowPasteFallback(false);
    setPastedText("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const experienceNarration = portfolio?.experience.map((job) => [job.title, job.company, job.description, ...job.highlights].filter(Boolean).join(". ")).filter(Boolean).join(". ");
  const projectsNarration = portfolio?.projects.map((project) => [project.name, project.description, project.technologies.length ? `Technologies: ${project.technologies.join(", ")}` : null].filter(Boolean).join(". ")).filter(Boolean).join(". ");
  const introduction = portfolio ? safeSummary(portfolio) : "";
  const contactInfo = portfolio?.user_info?.contact_info;
  const headerLinks = portfolio ? profileLinks(portfolio.social_links, contactInfo) : [];
  const locations = Array.from(new Set([portfolio?.user_info?.location, contactInfo?.location].filter((value): value is string => Boolean(value))));

  if (portfolio) return <main className="portfolio-shell" style={theme}>
    <motion.div className="portfolio" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.45 }}>
      <SpeakingAvatar intro={introduction} experienceText={experienceNarration} projectsText={projectsNarration} />
      <header className="hero">
        {portfolio.user_info?.profile_image_url && <img className="avatar-placeholder" src={portfolio.user_info.profile_image_url} alt="" />}
        {portfolio.user_info?.name && <h1>{portfolio.user_info.name}</h1>}
        {portfolio.user_info?.headline && <p className="headline">{portfolio.user_info.headline}</p>}
        {locations.map((location) => <p className="meta" key={location}>{location}</p>)}
        {headerLinks.length > 0 && <div className="profile-badges">{headerLinks.map(({ label, href }) => <a key={href} href={href} target={href.startsWith("mailto:") || href.startsWith("tel:") ? undefined : "_blank"} rel={href.startsWith("mailto:") || href.startsWith("tel:") ? undefined : "noreferrer"}>{label}</a>)}</div>}
        <motion.aside className="avatar-introduction" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
          <span>Avatar introduction</span>
          <p>{introduction}</p>
        </motion.aside>
      </header>
      <ExperienceSection experience={portfolio.experience} />
      <ProjectsSection projects={portfolio.projects} />
      <SkillsSection skills={portfolio.skills} />
      <EducationSection education={portfolio.education} />
      <CertificationsSection certifications={portfolio.certifications} />
      <Footer links={portfolio.social_links} contactInfo={contactInfo} onReset={reset} />
    </motion.div>
  </main>;

  return <main className="input-shell"><SpeakingAvatar intro={null} isThinking={isLoading} /><motion.section className="input-card" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
    <p className="eyebrow">AVATARAI</p><h1>Your profile, brought to life.</h1><p className="subhead">Enter a public LinkedIn URL and we’ll shape its public details into a portfolio.</p>
    <form onSubmit={submit}>
      <label htmlFor="linkedin">LinkedIn Profile URL</label>
      <input id="linkedin" type="url" value={linkedinUrl} onChange={(event) => setLinkedinUrl(event.target.value)} placeholder="https://www.linkedin.com/in/your-name" required={!showPasteFallback} />
      <button type="button" className="disclosure" onClick={() => setExtraOpen(!extraOpen)} aria-expanded={extraOpen}>Optional links <span>{extraOpen ? "−" : "+"}</span></button>
      <AnimatePresence initial={false}>{extraOpen && <motion.div className="extra-links" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
        {([ ["github", "GitHub URL"], ["twitter", "X / Twitter URL"], ["website", "Personal website"] ] as const).map(([key, label]) => <label key={key}>{label}<input type="url" value={extraLinks[key]} onChange={(event) => setExtraLinks({ ...extraLinks, [key]: event.target.value })} placeholder="https://..." /></label>)}
      </motion.div>}</AnimatePresence>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="submit" disabled={isLoading || (showPasteFallback && !pastedText.trim())}>{isLoading ? "Creating your portfolio…" : showPasteFallback ? "Generate from pasted text" : "Generate portfolio"}</button>
    </form>
    <AnimatePresence>{showPasteFallback && <motion.div className="fallback" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
      <label htmlFor="profile-text">Paste your LinkedIn profile text</label><textarea id="profile-text" value={pastedText} onChange={(event) => setPastedText(event.target.value)} placeholder="Paste your About, experience, education, and skills here…" required />
      <p>Paste your About, experience, education, and skills, then generate your portfolio directly from that text.</p>
    </motion.div>}</AnimatePresence>
  </motion.section></main>;
}
