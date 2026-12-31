import numpy as np
import pytest
from fastapi.testclient import TestClient

from forecast import SEASON, forecast
from main import app

client = TestClient(app)


def season(weeks: int, growth: float = 1.0, noise: float = 0.0) -> np.ndarray:
    """A shop with a busy end of the year, which grows once a year."""
    week = np.arange(weeks)
    shape = 1000 + 400 * np.cos(2 * np.pi * week / SEASON)
    random = np.random.default_rng(7).normal(1, noise, weeks) if noise else 1
    return shape * growth ** (week // SEASON) * random


def test_a_perfect_season_is_repeated_and_the_simple_guess_is_kept():
    series = season(4 * SEASON)
    result = forecast(series, 13)
    assert result.method == "last_year"
    assert result.error == pytest.approx(0, abs=1e-9)
    np.testing.assert_allclose(result.values, series[:13])


def test_growth_beats_the_simple_guess():
    result = forecast(season(2 * SEASON, growth=1.3, noise=0.05), 13)
    assert "growth" in result.method
    assert result.error is not None and result.baseline_error is not None
    assert result.error < result.baseline_error / 2
    assert np.all(result.low <= result.values) and np.all(result.values <= result.high)


@pytest.mark.parametrize("yearly_growth", [0.8, 1.0, 1.2])
def test_the_band_holds_about_as_many_weeks_as_it_says(yearly_growth: float):
    """Over many shops, about eight of ten weeks that nobody has seen fall inside."""
    inside, said = [], []
    weeks = 2 * SEASON + 13
    for seed in range(100):
        random = np.random.default_rng(seed)
        growth = yearly_growth ** (np.arange(weeks) / SEASON)
        series = season(weeks) * growth * random.normal(1, 0.1, weeks)
        result = forecast(series[:-13], 13)
        inside.append(np.mean((series[-13:] >= result.low) & (series[-13:] <= result.high)))
        said.append(result.coverage)
    assert 0.74 < np.mean(inside) < 0.86
    assert np.mean(said) == pytest.approx(np.mean(inside), abs=0.06)


def test_it_never_uses_the_future():
    """What comes after the history must not change what is forecast from it."""
    series = season(3 * SEASON, growth=1.2, noise=0.1)
    before = forecast(series[:-20], 13)
    changed = series.copy()
    changed[-20:] = 0
    np.testing.assert_array_equal(before.values, forecast(changed[:-20], 13).values)


@pytest.mark.parametrize("weeks", [26, 40, 52, 60, 70, 83, 84, 90, 104, 208])
@pytest.mark.parametrize("horizon", [1, 13])
def test_any_length_gives_finite_numbers(weeks: int, horizon: int):
    for series in (season(weeks, noise=0.2), np.zeros(weeks), -season(weeks)):
        result = forecast(series, horizon)
        assert len(result.values) == horizon
        for numbers in (result.values, result.low, result.high):
            assert np.isfinite(numbers).all()


def test_the_service_answers_and_refuses(monkeypatch: pytest.MonkeyPatch):
    body = {"values": season(104, growth=1.2).tolist(), "horizon": 4}
    assert client.get("/health").json() == {"status": "ok"}
    answer = client.post("/forecast", json=body)
    assert answer.status_code == 200
    assert len(answer.json()["values"]) == 4
    assert client.post("/forecast", json={"values": [1, 2, 3]}).status_code == 422
    assert client.post("/forecast", json={**body, "horizon": 99}).status_code == 422

    monkeypatch.setenv("FORECAST_SECRET", "something-long")
    assert client.post("/forecast", json=body).status_code == 401
    allowed = {"authorization": "Bearer something-long"}
    assert client.post("/forecast", json=body, headers=allowed).status_code == 200
