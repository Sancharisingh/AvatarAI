/** Matches backend/schemas.py's PortfolioData response exactly. */
export type Nullable<T> = T | null;

export interface UserInfo {
  name: Nullable<string>;
  headline: Nullable<string>;
  location: Nullable<string>;
  profile_image_url: Nullable<string>;
  contact_info: Nullable<ContactInfo>;
}

export interface ContactInfo {
  email: Nullable<string>;
  phone: Nullable<string>;
  website: Nullable<string>;
  location: Nullable<string>;
}

export interface Experience {
  title: Nullable<string>;
  company: Nullable<string>;
  location: Nullable<string>;
  start_date: Nullable<string>;
  end_date: Nullable<string>;
  description: Nullable<string>;
  highlights: string[];
}

export interface Project {
  name: Nullable<string>;
  description: Nullable<string>;
  url: Nullable<string>;
  technologies: string[];
}

export interface Education {
  institution: Nullable<string>;
  degree: Nullable<string>;
  field_of_study: Nullable<string>;
  start_date: Nullable<string>;
  end_date: Nullable<string>;
}

export interface Certification {
  name: Nullable<string>;
  issuer: Nullable<string>;
  issue_date: Nullable<string>;
  credential_url: Nullable<string>;
}

export interface SocialLinks {
  linkedin: Nullable<string>;
  github: Nullable<string>;
  website: Nullable<string>;
  email: Nullable<string>;
  other: string[];
}

export interface UITheme {
  primary_color: Nullable<string>;
  accent_color: Nullable<string>;
  background_color: Nullable<string>;
  style: Nullable<string>;
}

export interface PortfolioData {
  user_info: Nullable<UserInfo>;
  ai_summary: string;
  experience: Experience[];
  projects: Project[];
  education: Education[];
  skills: string[];
  certifications: Certification[];
  social_links: Nullable<SocialLinks>;
  ui_theme: Nullable<UITheme>;
}

export interface GeneratePortfolioRequest {
  linkedin_url?: string;
  profile_text?: string;
  extra_links?: Record<string, string>;
}
