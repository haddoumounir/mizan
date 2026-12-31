"""The forecast service. It gets numbers without any names, answers, and keeps nothing."""

import os
import secrets
from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field, FiniteFloat

from forecast import MIN_WEEKS, forecast

app = FastAPI(title="Mizan forecast", docs_url=None, redoc_url=None, openapi_url=None)


def only_mizan(authorization: Annotated[str, Header()] = "") -> None:
    """On the open internet, only the API may use this service. Locally there is no secret."""
    secret = os.environ.get("FORECAST_SECRET")
    if secret and not secrets.compare_digest(authorization.encode(), f"Bearer {secret}".encode()):
        raise HTTPException(status_code=401, detail="Wrong secret")


class Series(BaseModel):
    #: One total for each week, oldest first. Four years are more than any method here uses.
    values: Annotated[list[FiniteFloat], Field(min_length=MIN_WEEKS, max_length=208)]
    horizon: Annotated[int, Field(ge=1, le=13)] = 13


class Answer(BaseModel):
    method: str
    values: list[float]
    low: list[float]
    high: list[float]
    baseline: str
    error: float | None
    baseline_error: float | None
    coverage: float | None
    tested_weeks: int


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/forecast", dependencies=[Depends(only_mizan)])
def create(series: Series) -> Answer:
    return Answer.model_validate(forecast(series.values, series.horizon), from_attributes=True)
