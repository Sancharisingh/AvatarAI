"use client";

import { motion } from "framer-motion";
import type { Certification } from "@/types/portfolio";

export function CertificationsSection({ certifications }: { certifications: Certification[] }) {
  const entries = certifications.filter((entry) => entry.name || entry.issuer || entry.issue_date || entry.credential_url);
  if (!entries.length) return null;
  return <section className="section"><h2>Certifications</h2><motion.div className="stack" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.1 } } }}>
    {entries.map((entry, index) => <motion.article className="card" key={`${entry.name}-${index}`} variants={{ hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0 } }}>
      {entry.name && (entry.credential_url ? <a className="title-link" href={entry.credential_url} target="_blank" rel="noreferrer"><h3>{entry.name}</h3></a> : <h3>{entry.name}</h3>)}
      {(entry.issuer || entry.issue_date) && <p>{[entry.issuer, entry.issue_date].filter(Boolean).join(" · ")}</p>}
    </motion.article>)}
  </motion.div></section>;
}
