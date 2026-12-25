"""How fast the molecules of a gas are, checked against a table of mean speeds, the worked example of the most probable one, the
free path of air, and the mean speed the kinetic theory gives a settled gas, which the picture's balls must reach by themselves;
and derived, how few are faster than three times the mean.

Read on 2026-12-25: five articles of Wikipedia from their wikitext, and the table of Pfeiffer Vacuum that the first one gives, in
the Internet Archive.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import molecular_speeds as engine

_SPEEDS = "https://en.wikipedia.org/wiki/Maxwell%E2%80%93Boltzmann_distribution"

_TABLE = "At 20 °C (293.15 kelvins), the mean thermal velocity of common gasses in three dimensions is: "


def _table(row: str) -> Source:
    return Source(
        cite="Wikipedia, “Thermal velocity”, § Thermal velocity at room temperature (table)",
        url="https://en.wikipedia.org/wiki/Thermal_velocity",
        quote=f"{_TABLE}{row}",
    )


_PROBABLE = Source(
    cite="Wikipedia, “Maxwell–Boltzmann distribution”, § Typical speeds",
    url=_SPEEDS,
    quote="For diatomic nitrogen (N2, the primary component of air) at room temperature (300 K), this gives "
    "v_p ≈ √(2 · 8.31 J·mol⁻¹K⁻¹ · 300 K / 0.028 kg·mol⁻¹) ≈ 422 m/s.",
)
_PATH = Source(
    cite="Wikipedia, “Mean free path”, § Kinetic theory of gases (table)",
    url="https://en.wikipedia.org/wiki/Mean_free_path",
    quote="The following table lists some typical values for air at different pressures at room temperature. […] "
    "Ambient pressure | 1013 | 759.8 | 2.7 × 10¹⁹ | 2.7 × 10²⁵ | 64 – 68 nm",
)
_RATIO = Source(
    cite="Wikipedia, “Kinetic theory of gases”, on the speeds of the molecules",
    url="https://en.wikipedia.org/wiki/Kinetic_theory_of_gases",
    quote="the mean (arithmetic mean, or average) speed v̄ is 92.1% of the rms speed (isotropic distribution of speeds).",
)
_BELOW = Source(
    cite="Wikipedia, “Maxwell–Boltzmann distribution”, table: cdf",
    url=_SPEEDS,
    quote="cdf = erf(x / (√2 a)) − √(2/π) (x/a) exp(−x² / (2a²))",
)
_MEAN = Source(
    cite="Wikipedia, “Maxwell–Boltzmann distribution”, table: mean",
    url=_SPEEDS,
    quote="mean = μ = 2a √(2/π)",
)


def _setting(
    gas: str = "nitrogen", temperature_c: float = 20.0, limit: float = 2.0, settled: float = 0
) -> dict[str, float | str]:
    """The page's start; with ``settled`` 1 the balls have mixed."""
    return {"gas": gas, "temperature_c": temperature_c, "limit": limit, "start": "equal", "seed": 1, "settled": settled}


def _above_thrice_the_mean() -> float:
    """In millionths: one less the source's cdf, at three times its mean, with a = 1."""
    x = 3 * 2 * math.sqrt(2 / math.pi)
    return 1e6 * (math.erfc(x / math.sqrt(2)) + math.sqrt(2 / math.pi) * x * math.exp(-x * x / 2))


CASES: tuple[Case, ...] = (
    Case(
        key="nitrogen",
        unit="m/s",
        expected=lambda: 470.0,
        measured=lambda: engine.figures(engine.Setup()).mean_ms,
        # The table gives whole metres a second, from a rounded molar mass.
        tolerance=0.003,
        sources=(_table("Nitrogen | 470 m/s"),),
        setting=_setting(),
    ),
    Case(
        key="hydrogen",
        unit="m/s",
        expected=lambda: 1754.0,
        measured=lambda: engine.figures(engine.Setup("hydrogen")).mean_ms,
        tolerance=0.003,
        sources=(_table("Hydrogen | 1,754 m/s"),),
        setting=_setting("hydrogen"),
    ),
    Case(
        key="probable",
        unit="m/s",
        expected=lambda: 422.0,
        measured=lambda: engine.figures(engine.Setup(temperature_c=26.85)).probable_ms,
        tolerance=0.003,
        sources=(_PROBABLE,),
        setting=_setting(temperature_c=26.85),
    ),
    Case(
        key="path",
        unit="nm",
        # The middle of the source's range.
        expected=lambda: 66.0,
        measured=lambda: engine.figures(engine.Setup()).path_nm,
        # Half the range.
        tolerance=2 / 66,
        sources=(_PATH,),
        setting=_setting(),
    ),
    Case(
        key="box",
        unit="%",
        expected=lambda: 92.1,
        measured=lambda: 100 * engine.settle(engine.fresh(engine.Setup())).mean,
        # Two hundred balls, looked at over the last few collisions.
        tolerance=0.02,
        sources=(_RATIO,),
        setting=_setting(settled=1),
    ),
    Case(
        key="thrice",
        unit="10⁻⁶",
        expected=_above_thrice_the_mean,
        measured=lambda: 1e6 * engine.figures(engine.Setup(limit=3.0)).faster,
        tolerance=1e-6,
        sources=(_BELOW, _MEAN),
        derived=True,
        setting=_setting(limit=3.0),
    ),
)
