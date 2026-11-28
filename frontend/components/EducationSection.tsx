"use client";

import { motion } from "framer-motion";
import type { Education } from "@/types/portfolio";

export function EducationSection({ education }: { education: Education[] }) {
  const entries = education.filter((entry) => entry.institution || entry.degree || entry.field_of_study);
  if (!entries.length) return null;
  return <section className="section"><h2>Education</h2><motion.div className="stack" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.1 } } }}>
    {entries.map((entry, index) => <motion.article className="card" key={`${entry.institution}-${index}`} variants={{ hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0 } }}>
      {entry.institution && <h3>{entry.institution}</h3>}
      {(entry.degree || entry.field_of_study) && <p>{[entry.degree, entry.field_of_study].filter(Boolean).join(", ")}</p>}
      {(entry.start_date || entry.end_date) && <p className="meta">{[entry.start_date, entry.end_date].filter(Boolean).join(" — ")}</p>}
    </motion.article>)}
  </motion.div></section>;
}
