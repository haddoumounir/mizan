"""Forecasts a weekly series, and measures on past weeks how wrong it usually is.

Everything here is a plain function of the numbers it gets. The service keeps nothing.

The band only knows the past. When growth that has gone on for a year stops, or a store closes,
the weeks after it fall outside, and no method here can see that coming.
"""

from collections.abc import Callable, Sequence
from dataclasses import dataclass

import numpy as np

SEASON = 52
#: One point in time to forecast from every two weeks, so that tests overlap less.
STEP = 2
#: The share of past weeks that should fall inside the band.
LEVEL = 0.8
#: Fewer than this cannot be split into a history and enough weeks to test on.
MIN_WEEKS = 26

Method = Callable[[np.ndarray, int], np.ndarray]


def last_year(history: np.ndarray, horizon: int) -> np.ndarray:
    """The same weeks a year earlier: the simple guess that everything else has to beat."""
    return history[-SEASON:][np.arange(horizon) % SEASON]


def recent(history: np.ndarray, horizon: int) -> np.ndarray:
    """The average of the last eight weeks."""
    return np.full(horizon, history[-8:].mean())


def _smoothed_last_year(history: np.ndarray, horizon: int) -> np.ndarray:
    """Last year's weeks averaged with their neighbours, because one week alone is mostly noise."""
    padded = np.concatenate([history[-SEASON - 1 :], history[-1:]])
    around = np.convolve(padded, np.full(3, 1 / 3), mode="valid")
    return around[-SEASON:][np.arange(horizon) % SEASON]


def _growth(history: np.ndarray, weeks: int) -> float:
    """How the last weeks compare with the same ones a year earlier. Never more than double."""
    before = history[-SEASON - weeks : -SEASON].sum()
    now = history[-weeks:].sum()
    return float(np.clip(now / before, 0.5, 2)) if before > 0 and now > 0 else 1.0


def last_year_with_growth(history: np.ndarray, horizon: int) -> np.ndarray:
    return _smoothed_last_year(history, horizon) * _growth(history, 13)


def last_year_with_recent_growth(history: np.ndarray, horizon: int) -> np.ndarray:
    return _smoothed_last_year(history, horizon) * _growth(history, 4)


def combined(history: np.ndarray, horizon: int) -> np.ndarray:
    """Half season, half recent level. Averages of forecasts are often better than either."""
    return (last_year_with_growth(history, horizon) + recent(history, horizon)) / 2


#: Each method with the weeks of history it needs.
METHODS: dict[str, tuple[Method, int]] = {
    "last_year": (last_year, SEASON),
    "last_year_with_growth": (last_year_with_growth, SEASON + 13),
    "last_year_with_recent_growth": (last_year_with_recent_growth, SEASON + 4),
    "recent": (recent, 8),
    "combined": (combined, SEASON + 13),
}


@dataclass(frozen=True)
class Forecast:
    method: str
    values: np.ndarray
    low: np.ndarray
    high: np.ndarray
    baseline: str
    #: Average miss as a share of what was really sold, on weeks not used to choose the method.
    error: float | None
    baseline_error: float | None
    #: The share of those weeks that fell inside the band.
    coverage: float | None
    tested_weeks: int


def _error(misses: np.ndarray, actual: np.ndarray) -> float | None:
    total = np.abs(actual).sum()
    return float(np.abs(misses).sum() / total) if total > 0 else None


def _scale(expected: np.ndarray, history: np.ndarray) -> np.ndarray:
    """What a miss is measured against. Busy weeks miss by more, so it follows the forecast."""
    usual = np.abs(history[-SEASON:]).mean()
    return np.maximum(np.abs(expected), usual / 4)


def _band(misses: np.ndarray, tests: int) -> tuple[float, float]:
    """The misses that hold LEVEL of the past ones.

    A little wider than that, as in conformal prediction: a few tests never show the worst case.
    """
    level = min(1.0, LEVEL * (tests + 1) / tests)
    low, high = np.quantile(misses, [(1 - level) / 2, (1 + level) / 2])
    # A band that does not contain the forecast itself would be hard to explain.
    return min(0.0, float(low)), max(0.0, float(high))


def forecast(series: Sequence[float], horizon: int) -> Forecast:
    values = np.asarray(series, dtype=float)
    if len(values) < MIN_WEEKS:
        raise ValueError(f"At least {MIN_WEEKS} weeks are needed")

    # Test on the second half of what a method can be tested on, but on half a year at most.
    seasonal = len(values) >= SEASON + 13 + horizon + 3 * STEP
    baseline = "last_year" if seasonal else "recent"
    usable = [name for name, (_, needs) in METHODS.items() if seasonal or needs <= 8]
    first = max(SEASON + 13 if seasonal else 8, len(values) - horizon - SEASON // 2)
    origins = np.arange(len(values) - horizon, first - 1, -STEP)[::-1]
    if len(origins) == 0:
        origins = np.array([len(values) - horizon])

    actual = np.array([values[at : at + horizon] for at in origins])
    guesses = {
        name: np.array([METHODS[name][0](values[:at], horizon) for at in origins])
        for name in usable
    }
    misses = {name: actual - guess for name, guess in guesses.items()}
    # Zero over zero, for weeks in which nothing was ever sold, is no miss.
    relative = {
        name: np.divide(
            misses[name],
            scale := np.array(
                [
                    _scale(guess, values[:at])
                    for guess, at in zip(guesses[name], origins, strict=True)
                ]
            ),
            out=np.zeros_like(actual),
            where=scale > 0,
        )
        for name in usable
    }

    def best(tests: np.ndarray) -> str:
        return min(usable, key=lambda name: np.abs(misses[name][tests]).sum())

    # Tests the whole way of working, choosing included: each forecast may only learn from tests
    # that were over by then. The winner's own misses would make it look better than it is.
    reported, missed, inside = [], [], []
    for number, at in enumerate(origins):
        known = np.flatnonzero(origins + horizon <= at)
        if len(known) == 0:
            continue
        name = best(known)
        low, high = _band(relative[name][known], len(known))
        reported.append(number)
        missed.append(misses[name][number])
        inside.append((relative[name][number] >= low) & (relative[name][number] <= high))

    error = _error(np.array(missed), actual[reported]) if reported else None
    baseline_error = _error(misses[baseline][reported], actual[reported]) if reported else None
    coverage = float(np.mean(inside)) if reported else None
    method = best(np.arange(len(origins)))
    if error is None or baseline_error is None or error >= baseline_error:
        # Choosing that does not beat the simple guess on new weeks is not worth explaining.
        method, error = baseline, baseline_error

    expected = METHODS[method][0](values, horizon)
    low, high = _band(relative[method], len(origins))
    scale = _scale(expected, values)
    return Forecast(
        method=method,
        values=expected,
        low=expected + low * scale,
        high=expected + high * scale,
        baseline=baseline,
        error=error,
        baseline_error=baseline_error,
        coverage=coverage,
        tested_weeks=len(reported) * horizon,
    )
