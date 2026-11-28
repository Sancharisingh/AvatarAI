"use client";

import { motion } from "framer-motion";
import type { Project } from "@/types/portfolio";

const list = { hidden: {}, visible: { transition: { staggerChildren: 0.1 } } };
const item = { hidden: { opacity: 0, y: 18 }, visible: { opacity: 1, y: 0 } };

export function ProjectsSection({ projects }: { projects: Project[] }) {
  const entries = projects.filter((project) => project.name || project.description || project.url || project.technologies.length);
  if (!entries.length) return null;
  return <section className="section"><h2>Projects</h2><motion.div variants={list} initial="hidden" whileInView="visible" viewport={{ once: true, amount: 0.2 }} className="grid">
    {entries.map((project, index) => <motion.article variants={item} key={`${project.name}-${index}`} className="card">
      {project.name && (project.url ? <a className="title-link" href={project.url} target="_blank" rel="noreferrer"><h3>{project.name}</h3></a> : <h3>{project.name}</h3>)}
      {project.description && <p>{project.description}</p>}
      {project.technologies.length > 0 && <div className="tags">{project.technologies.filter(Boolean).map((tech) => <span key={tech}>{tech}</span>)}</div>}
    </motion.article>)}
  </motion.div></section>;
}
