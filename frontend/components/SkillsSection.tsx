"use client";

import { motion } from "framer-motion";

export function SkillsSection({ skills }: { skills: string[] }) {
  const values = skills.filter(Boolean);
  if (!values.length) return null;
  return <section className="section"><h2>Skills</h2><motion.div className="tags large-tags" initial="hidden" whileInView="visible" viewport={{ once: true }} variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.06 } } }}>
    {values.map((skill) => <motion.span key={skill} variants={{ hidden: { opacity: 0, y: 10 }, visible: { opacity: 1, y: 0 } }}>{skill}</motion.span>)}
  </motion.div></section>;
}
