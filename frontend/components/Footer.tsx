"use client";

import type { ContactInfo, SocialLinks } from "@/types/portfolio";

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

export function Footer({ links, contactInfo, onReset }: { links: SocialLinks | null; contactInfo: ContactInfo | null | undefined; onReset: () => void }) {
  const known = [
    ["LinkedIn", links?.linkedin], ["GitHub", links?.github], ["Website", links?.website || contactInfo?.website], ["Email", links?.email || contactInfo?.email ? `mailto:${links?.email || contactInfo?.email}` : null], ["Phone", contactInfo?.phone ? `tel:${contactInfo.phone.replace(/[^+\d]/g, "")}` : null],
  ];
  const other = (links?.other ?? []).filter((url) => Boolean(url) && isCleanLink(url));
  return <footer><div className="footer-links">
    {known.filter(([, url]) => url && isCleanLink(url)).map(([label, url]) => <a key={label} href={url!} target={url!.startsWith("mailto:") || url!.startsWith("tel:") ? undefined : "_blank"} rel={url!.startsWith("mailto:") || url!.startsWith("tel:") ? undefined : "noreferrer"}>{label}</a>)}
    {other.map((url) => linkLabel(url) && <a key={url} href={url} target="_blank" rel="noreferrer">{linkLabel(url)}</a>)}
  </div>{contactInfo?.location && <span className="footer-location">{contactInfo.location}</span>}<button className="reset" onClick={onReset}>Reset / Try Another Profile</button></footer>;
}
