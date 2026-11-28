"""Public LinkedIn discovery and Gemini-backed portfolio generation."""

from __future__ import annotations

import asyncio
import os
import re
from typing import Any, Optional
from urllib.parse import quote, unquote, urlparse

import httpx
from dotenv import load_dotenv
from duckduckgo_search import DDGS
from langchain_google_genai import ChatGoogleGenerativeAI

from schemas import ContactInfo, PortfolioData, SocialLinks, UserInfo

load_dotenv()


class ProfileUnavailableError(Exception):
    """Raised when no usable public profile evidence is available."""


class PortfolioDraft(PortfolioData):
    """Permissive LLM parse target; the final API response is always PortfolioData."""

    ai_summary: Optional[str] = None


AUTH_WALL_MARKERS = (
    "sign in to linkedin",
    "join linkedin",
    "linkedin login",
    "log in to linkedin",
    "authwall",
    "security verification",
    "access denied",
    "create account",
)

BLOCKED_URL_PARTS = (
    "licdn.com",
    "linkedin.com/uas",
    "linkedin.com/authwall",
    "linkedin.com/signup",
    "linkedin.com/legal",
    "linkedin.com/help",
    "linkedin.com/psettings",
)
ASSET_EXTENSIONS = (".svg", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".css", ".js")
APPROVED_SOCIAL_DOMAINS = ("github.com", "x.com", "twitter.com", "medium.com", "youtube.com", "behance.net", "dribbble.com")
PERSONAL_LINK_CONTEXT = ("about", "volunteering", "contact", "website", "portfolio", "personal site", "my site")


def _linkedin_slug(linkedin_url: str) -> str:
    """Validate a public LinkedIn `/in/<slug>` URL and return its unique slug."""
    parsed = urlparse(linkedin_url.strip())
    hostname = (parsed.hostname or "").lower()
    path_parts = [unquote(part).strip() for part in parsed.path.split("/") if part.strip()]
    if (
        parsed.scheme not in {"http", "https"}
        or hostname not in {"linkedin.com", "www.linkedin.com"}
        or len(path_parts) < 2
        or path_parts[0].lower() != "in"
    ):
        raise ValueError("linkedin_url must be a valid LinkedIn profile URL such as https://www.linkedin.com/in/your-slug/.")

    slug = path_parts[1]
    if not re.fullmatch(r"[A-Za-z0-9-]+", slug):
        raise ValueError("linkedin_url must contain a valid LinkedIn profile slug.")
    return slug.lower()


def _is_auth_wall(text: str) -> bool:
    lowered = text.lower()
    return any(marker in lowered for marker in AUTH_WALL_MARKERS)


def _is_exact_profile_result(result: dict[str, Any], slug: str) -> bool:
    """Keep only sources explicitly tied to the requested LinkedIn profile slug."""
    href = str(result.get("href") or result.get("url") or "")
    canonical_path = f"linkedin.com/in/{slug}".lower()
    content = " ".join(str(result.get(key) or "") for key in ("title", "body", "snippet", "href", "url"))
    return canonical_path in href.lower() and not _is_auth_wall(content)


def _duckduckgo_text(slug: str) -> str:
    """Find exact-profile indexed snippets with several slug-specific free searches."""
    queries = (
        f"site:linkedin.com/in/{slug}",
        f'"linkedin.com/in/{slug}"',
        f'"{slug}" linkedin',
    )
    results_by_url: dict[str, dict[str, Any]] = {}
    try:
        with DDGS() as search:
            for query in queries:
                for result in search.text(query, max_results=8):
                    if not _is_exact_profile_result(result, slug):
                        continue
                    href = str(result.get("href") or result.get("url") or "")
                    results_by_url.setdefault(href, result)
    except Exception:
        # Search may be rate-limited; Jina Reader remains a useful independent fallback.
        pass

    indexed_evidence = []
    for result in results_by_url.values():
        title = str(result.get("title") or "").strip()
        snippet = str(result.get("body") or result.get("snippet") or "").strip()
        href = str(result.get("href") or result.get("url") or "").strip()
        if title or snippet:
            indexed_evidence.append(
                f"INDEXED PROFILE RESULT\nTitle: {title}\nURL: {href}\nSnippet: {snippet}".strip()
            )
    return "\n\n".join(indexed_evidence)


async def _jina_reader_text(linkedin_url: str) -> str:
    """Read the requested public page via Jina, dropping LinkedIn auth-wall boilerplate."""
    reader_url = f"https://r.jina.ai/{quote(linkedin_url, safe=':/?&=#')}"
    try:
        async with httpx.AsyncClient(timeout=15, follow_redirects=True) as client:
            response = await client.get(reader_url, headers={"Accept": "text/plain"})
            response.raise_for_status()
    except (httpx.HTTPError, httpx.TimeoutException):
        return ""

    useful_lines = [line.strip() for line in response.text.splitlines() if line.strip() and not _is_auth_wall(line)]
    return "\n".join(useful_lines).strip()


async def fetch_public_profile_text(linkedin_url: str) -> tuple[str, str]:
    """Collect only usable, slug-targeted public content and return it with the slug."""
    slug = _linkedin_slug(linkedin_url)
    search_task = asyncio.to_thread(_duckduckgo_text, slug)
    reader_task = _jina_reader_text(linkedin_url)
    search_text, reader_text = await asyncio.gather(search_task, reader_task)

    sources = []
    if reader_text:
        sources.append(f"JINA READER — TARGET URL: {linkedin_url}\n{reader_text}")
    if search_text:
        sources.append(search_text)
    profile_text = "\n\n".join(sources).strip()
    if len(profile_text) < 40:
        raise ProfileUnavailableError(
            "This LinkedIn profile appears private or is not publicly indexed. Please paste your profile text instead."
        )
    return profile_text, slug


def _clean_linkedin_url(linkedin_url: Optional[str]) -> Optional[str]:
    """Use the submitted profile identity—not a scraped redirect—as the LinkedIn destination."""
    if not linkedin_url:
        return None
    try:
        return f"https://www.linkedin.com/in/{_linkedin_slug(linkedin_url)}/"
    except ValueError:
        return None


def _is_blocked_url(url: str) -> bool:
    lowered = url.lower()
    path = urlparse(url).path.lower()
    return any(part in lowered for part in BLOCKED_URL_PARTS) or path.endswith(ASSET_EXTENSIONS)


def _is_approved_social_url(url: str) -> bool:
    hostname = (urlparse(url).hostname or "").lower().removeprefix("www.")
    return any(hostname == domain or hostname.endswith(f".{domain}") for domain in APPROVED_SOCIAL_DOMAINS)


def _clean_external_urls(text: str) -> list[str]:
    """Keep only approved social URLs or personal sites explicitly identified as profile links."""
    clean_urls: list[str] = []
    for match in re.finditer(r"https?://[^\s<>\]\[\"']+", text):
        url = match.group(0).rstrip(".,;:!?)")
        if _is_blocked_url(url):
            continue
        context = text[max(0, match.start() - 140):match.end() + 40].lower()
        if _is_approved_social_url(url) or any(marker in context for marker in PERSONAL_LINK_CONTEXT):
            clean_urls.append(url)
    return list(dict.fromkeys(clean_urls))


def _clean_extra_url(value: Any) -> Optional[str]:
    """Form links are explicitly supplied by the user, but still reject assets and LinkedIn internals."""
    url = str(value or "").strip()
    if not url or _is_blocked_url(url) or urlparse(url).scheme not in {"http", "https"}:
        return None
    return url


def _contact_info_from_evidence(evidence: str, user_info: Optional[UserInfo]) -> ContactInfo:
    """Preserve explicit contact facts even when structured extraction omits one."""
    existing = user_info.contact_info if user_info else None
    urls = _clean_external_urls(evidence)
    emails = re.findall(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b", evidence)
    phone_match = re.search(r"(?<!\w)(?:\+?\d[\d().\-\s]{7,}\d)(?!\w)", evidence)
    website = next((url for url in urls if not _is_approved_social_url(url)), None)
    return ContactInfo(
        email=(existing.email if existing else None) or (emails[0] if emails else None),
        phone=(existing.phone if existing else None) or (phone_match.group(0).strip() if phone_match else None),
        website=(_clean_extra_url(existing.website) if existing else None) or website,
        location=(existing.location if existing else None) or (user_info.location if user_info else None),
    )


def _social_links(
    linkedin_url: Optional[str], extra_links: Optional[dict[str, Any]], evidence: str, contact_info: ContactInfo
) -> SocialLinks:
    """Preserve submitted, extracted, and form-supplied links without dropping unknown providers."""
    links = extra_links or {}
    discovered_urls = _clean_external_urls(evidence)
    submitted_linkedin = _clean_linkedin_url(linkedin_url)
    extra_github = _clean_extra_url(links.get("github"))
    extra_website = _clean_extra_url(links.get("website"))
    github = extra_github or next((url for url in discovered_urls if "github.com" in (urlparse(url).hostname or "").lower()), None)
    website = extra_website or _clean_extra_url(contact_info.website)
    email = str(links.get("email") or contact_info.email or "").strip() or None
    known_values = {value for value in (submitted_linkedin, github, website) if value}
    extra_urls = [_clean_extra_url(value) for key, value in links.items() if key not in {"github", "website", "email"}]
    other_candidates = [url for url in extra_urls + discovered_urls if url and url not in known_values]
    other = list(dict.fromkeys(other_candidates))
    used_slots = sum(bool(value) for value in (submitted_linkedin, github, website, email))
    return SocialLinks(linkedin=submitted_linkedin, github=github, website=website, email=email, other=other[:max(0, 6 - used_slots)])


def _fallback_avatar_intro(portfolio: PortfolioDraft) -> str:
    """Guarantee a warm, speakable introduction when Gemini returns blank text."""
    name = (portfolio.user_info.name if portfolio.user_info else None)
    headline = (portfolio.user_info.headline if portfolio.user_info else None)
    location = (portfolio.user_info.location if portfolio.user_info else None)
    skills = [skill.strip() for skill in portfolio.skills if skill and skill.strip()][:3]
    experience = next((item for item in portfolio.experience if item.title or item.company), None)
    project = next((item for item in portfolio.projects if item.name), None)

    opening = (
        f"Hi! I'm {name}'s AI avatar, and I'm here to walk you through their work and background."
        if name
        else "Hi! I'm your AI avatar, and I'm here to walk you through this portfolio's work and background."
    )
    subject = name or "They"
    location_prefix = f"Based in {location}, " if location else ""
    if skills:
        overview = f"{location_prefix}{subject} bring{'s' if name else ''} expertise in {', '.join(skills)}, and more."
    elif headline:
        overview = f"{location_prefix}{subject} bring{'s' if name else ''} experience as {headline}."
    elif location:
        overview = f"Based in {location}, {subject.lower() if not name else subject} share{'s' if name else ''} a portfolio of their work and background."
    elif experience:
        overview = f"Their background includes {experience.title or 'professional'} work{f' at {experience.company}' if experience.company else ''}."
    elif project:
        overview = f"Their portfolio features work including {project.name}."
    else:
        overview = "This portfolio brings together the experience, skills, and projects shared in their profile."
    details = []
    if experience and (experience.title or experience.company):
        details.append(f"Their experience includes {experience.title or 'a role'}{f' at {experience.company}' if experience.company else ''}")
    if project and project.name:
        details.append(f"projects such as {project.name}")
    closing = f"You'll also find {' and '.join(details)}." if details else "Let's explore the highlights of their journey."
    return f"{opening} {overview} {closing}"


async def generate_portfolio(
    linkedin_url: Optional[str] = None,
    profile_text: Optional[str] = None,
    extra_links: Optional[dict[str, Any]] = None,
) -> PortfolioData:
    """Generate a strictly evidenced portfolio from pasted text or a public LinkedIn profile."""
    pasted_text = (profile_text or "").strip()
    if pasted_text:
        evidence = pasted_text
        source_description = (
            "The user pasted this profile text directly. Extract its name, headline, education, certifications, "
            "skills, experience, projects, contact details, and speaking introduction when they are explicitly present."
        )
    else:
        if not linkedin_url:
            raise ValueError("Provide either linkedin_url or profile_text.")
        evidence, slug = await fetch_public_profile_text(linkedin_url)
        source_description = (
            f"The requested LinkedIn profile slug is `{slug}`. Only use facts from sources explicitly tied "
            f"to linkedin.com/in/{slug}; ignore facts about every other person."
        )

    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        raise RuntimeError("GOOGLE_API_KEY is not configured.")

    prompt = f"""Create a PortfolioData object strictly from the evidence below.
{source_description}
Never infer, embellish, combine people, or invent missing facts. Set unknown scalar fields to null and
unknown lists to []. ai_summary is REQUIRED and must never be null or empty. It MUST begin with this
warm, conversational spoken opening: "Hi! I'm [Name]'s AI avatar, and I'm here to walk you through their
work and background." Replace [Name] with the profile name from the evidence (or use "your" in the
opening if the name is absent), then add two or three concise sentences summarizing only their role, skills,
location, experience, and projects when present. Never use generic negative phrasing such as "Unfortunately,
I don't have specific details" or generic labels such as "this professional". Do not make up facts when data
is absent; instead, warmly describe the available portfolio material. Do not describe yourself beyond being their AI avatar and do not mention that the source was LinkedIn. For web search evidence,
titles, URLs, and snippets that do not match the requested profile slug are not evidence and must be ignored.

PROFILE EVIDENCE:
{evidence}
"""
    model = ChatGoogleGenerativeAI(model="gemini-2.5-flash", google_api_key=api_key)
    draft = await model.with_structured_output(PortfolioDraft).ainvoke(prompt)
    forbidden_summary_phrases = ("this professional", "don't have specific details", "do not have specific details")
    candidate_summary = (draft.ai_summary or "").strip()
    summary = _fallback_avatar_intro(draft) if not candidate_summary or any(
        phrase in candidate_summary.lower() for phrase in forbidden_summary_phrases
    ) else candidate_summary
    user_info = draft.user_info or UserInfo()
    contact_info = _contact_info_from_evidence(evidence, user_info)
    user_info = user_info.model_copy(update={"contact_info": contact_info})
    return PortfolioData.model_validate(
        draft.model_dump() | {
            "user_info": user_info,
            "ai_summary": summary,
            "social_links": _social_links(linkedin_url, extra_links, evidence, contact_info),
        }
    )
