"""Strict response models for generated portfolio data."""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class StrictModel(BaseModel):
    """Reject unknown AI fields instead of silently accepting invented structure."""

    model_config = ConfigDict(extra="forbid")


class ContactInfo(StrictModel):
    email: Optional[str] = None
    phone: Optional[str] = None
    website: Optional[str] = None
    location: Optional[str] = None


class UserInfo(StrictModel):
    name: Optional[str] = None
    headline: Optional[str] = None
    location: Optional[str] = None
    profile_image_url: Optional[str] = None
    contact_info: Optional[ContactInfo] = None


class Experience(StrictModel):
    title: Optional[str] = None
    company: Optional[str] = None
    location: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    description: Optional[str] = None
    highlights: list[str] = Field(default_factory=list)


class Project(StrictModel):
    name: Optional[str] = None
    description: Optional[str] = None
    url: Optional[str] = None
    technologies: list[str] = Field(default_factory=list)


class Education(StrictModel):
    institution: Optional[str] = None
    degree: Optional[str] = None
    field_of_study: Optional[str] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None


class Certification(StrictModel):
    name: Optional[str] = None
    issuer: Optional[str] = None
    issue_date: Optional[str] = None
    credential_url: Optional[str] = None


class SocialLinks(StrictModel):
    linkedin: Optional[str] = None
    github: Optional[str] = None
    website: Optional[str] = None
    email: Optional[str] = None
    other: list[str] = Field(default_factory=list)


class UITheme(StrictModel):
    primary_color: Optional[str] = None
    accent_color: Optional[str] = None
    background_color: Optional[str] = None
    style: Optional[str] = None


class PortfolioData(StrictModel):
    user_info: Optional[UserInfo] = None
    ai_summary: str = Field(min_length=1)
    experience: list[Experience] = Field(default_factory=list)
    projects: list[Project] = Field(default_factory=list)
    education: list[Education] = Field(default_factory=list)
    skills: list[str] = Field(default_factory=list)
    certifications: list[Certification] = Field(default_factory=list)
    social_links: Optional[SocialLinks] = None
    ui_theme: Optional[UITheme] = None
