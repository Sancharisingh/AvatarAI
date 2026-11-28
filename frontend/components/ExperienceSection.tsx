"use client";

import { motion } from "framer-motion";
import type { Experience } from "@/types/portfolio";

const list = { hidden: {}, visible: { transition: { staggerChildren: 0.11 } } };
const item = { hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0 } };

export function ExperienceSection({ experience }: { experience: Experience[] }) {
  const entries = experience.filter((job) => job.title || job.company || job.description || job.highlights.length);
  if (!entries.length) return null;
  return <section className="section"><h2>Experience</h2><motion.div variants={list} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} className="stack">
    {entries.map((job, index) => <motion.article variants={item} key={`${job.company}-${job.title}-${index}`} className="card">
      {(job.title || job.company) && <h3>{[job.title, job.company].filter(Boolean).join(" · ")}</h3>}
      {(job.location || job.start_date || job.end_date) && <p className="meta">{[job.location, [job.start_date, job.end_date].filter(Boolean).join(" — ")].filter(Boolean).join(" · ")}</p>}
      {job.description && <p>{job.description}</p>}
      {job.highlights.length > 0 && <ul>{job.highlights.filter(Boolean).map((highlight) => <li key={highlight}>{highlight}</li>)}</ul>}
    </motion.article>)}
  </motion.div></section>;
}
