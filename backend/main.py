"""FastAPI service for generating portfolio data from public LinkedIn profiles."""

from __future__ import annotations

from typing import Any, Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field

from agent import ProfileUnavailableError, generate_portfolio
from schemas import PortfolioData


class GeneratePortfolioRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    linkedin_url: Optional[str] = None
    profile_text: Optional[str] = None
    extra_links: Optional[dict[str, Any]] = Field(default_factory=dict)


app = FastAPI(title="AvatarAI Portfolio API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["POST"],
    allow_headers=["*"],
)


@app.post("/api/generate-portfolio", response_model=PortfolioData)
async def generate_portfolio_endpoint(payload: GeneratePortfolioRequest) -> PortfolioData:
    try:
        return await generate_portfolio(
            linkedin_url=payload.linkedin_url,
            profile_text=payload.profile_text,
            extra_links=payload.extra_links,
        )
    except ProfileUnavailableError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
