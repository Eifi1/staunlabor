"""A nudge, years ahead, checked: DART's push and the shorter lap it gave Dimorphos; how far past the earth
a body has to aim, and how long the earth takes for its own width; then two worked out here: ten years on
Kepler's laws without the page's rule, and the push that is enough for ten years.

The first is a test of the momentum's balance only: the density and β were themselves found from DART's hit,
though from the pair's way round the sun and not from the lap.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import asteroid_deflection as engine

_CHENG = Source(
    cite="A. F. Cheng et al., “Momentum transfer from the DART mission kinetic impact on asteroid Dimorphos”, Nature "
    "616, 457–460 (2023), abstract; arXiv:2303.03464",
    url="https://arxiv.org/abs/2303.03464",
    quote="Based on the change in the binary orbit period, we find an instantaneous reduction in Dimorphos’s "
    "along-track orbital velocity component of 2.70 ± 0.10 mm s–1, indicating enhanced momentum transfer due to recoil "
    "from ejecta streams produced by the impact.",
)
_MAKADIA = Source(
    cite="R. Makadia et al., “Direct detection of an asteroid’s heliocentric deflection: The Didymos system after "
    "DART”, Science Advances 12, eaea4259 (2026), Table 1",
    url="https://doi.org/10.1126/sciadv.aea4259",
    quote="β p,dim 2.1 ± 0.3; m dim [10⁹ kg] 2.7 ± 0.4; ρ dim [kg m−3] 1540 ± 220",
)
_THOMAS = Source(
    cite="C. A. Thomas et al., “Orbital period change of Dimorphos due to the DART kinetic impact”, Nature 616, "
    "448–451 (2023); arXiv:2303.02077",
    url="https://arxiv.org/abs/2303.02077",
    quote="We determine a post-impact period of 11.372 ± 0.017 (3-σ) hours with a period change of -33.0 ± 1.0 (3-σ) "
    "minutes.",
)
_RATHKE = Source(
    cite="A. Rathke, D. Izzo, “Keplerian consequences of an impact on an asteroid and their relevance for a "
    "deflection demonstration mission”, Proc. IAU Symposium 236 (2006), eq. 2.11",
    url="https://www.esa.int/gsp/ACT/doc/MAD/pub/ACT-RPR-MAD-2006-KeplerianConsequences.pdf",
    quote="Most notably the first term proportional to the time after impact, t − t0, is the only secular "
    "perturbation of the orbit.",
)
_AIM = Source(
    cite="Wikipedia, “Hyperbolic trajectory”",
    url="https://en.wikipedia.org/wiki/Hyperbolic_trajectory",
    quote="So if a comet approaching Earth (effective radius ~6400 km) with a velocity of 12.5 km/s (the approximate "
    "minimum approach speed of a body coming from the outer Solar System) is to avoid a collision with Earth, the "
    "impact parameter will need to be at least 8600 km, or 34% more than the Earth's radius.",
)
_PARK = Source(
    cite="S.-Y. Park, D. D. Mazanek, “Mission Functionality for Deflecting Earth-Crossing Asteroids/Comets”, NASA, "
    "eq. 10",
    url="https://ntrs.nasa.gov/citations/20050186572",
    quote="The impact parameter, b_i, yields the expression b_i = R_m √(1 + V_esc² / V_∞²)",
)
_MINUTES = Source(
    cite="Wikipedia, “Asteroid impact avoidance”",
    url="https://en.wikipedia.org/wiki/Asteroid_impact_avoidance",
    quote="it travels a distance of one planetary diameter in about 425 seconds, or slightly over seven minutes.",
)
_EARTH = Source(
    cite="Wikipedia, “Earth”",
    url="https://en.wikipedia.org/wiki/Earth",
    quote="mean radius 6371.0 km; average orbital speed 29.7827 km/s; escape velocity 11.186 km/s",
)

_DART = engine.Nudge()


def _setting(n: engine.Nudge) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the whole nudge."""
    return {"years": n.years, "probe_kg": n.probe_kg, "size_m": n.size_m, "beta": n.beta}


def _ten_years_by_kepler() -> float:
    """How far a body on a circular orbit falls behind in ten laps if it is pushed as DART pushed: the new
    orbit's width from its energy, its lap from Kepler's third law."""
    v = 29_782.7
    pushed = v + 2.1 * 579.4 * 6144.8 / (1540 * math.pi / 6 * 150**3)
    wider = 1 / (2 - (pushed / v) ** 2)
    return v * 10 * 31_557_600 * (wider**1.5 - 1) / 1000


def _enough_in_ten_years() -> float:
    """The grazing aim at 15.417 km/s, turned back into a lag, over three times ten years."""
    approach = 2 * 29.7827 * math.sin(math.pi / 12)
    aim = 6371 * math.sqrt(1 + (11.186 / approach) ** 2)
    return aim / math.cos(math.pi / 12) / (3 * 10 * 31_557_600) * 1e6


CASES: tuple[Case, ...] = (
    Case(
        key="push",
        unit="mm/s",
        expected=lambda: 2.70,
        measured=lambda: engine.figures(_DART).push_mm_s,
        # Cheng's own ± 0.10; the page has 2.75, for it takes the hit as straight along the way.
        tolerance=0.037,
        sources=(_CHENG, _MAKADIA),
        setting=_setting(_DART),
    ),
    Case(
        key="lap",
        unit="min",
        expected=lambda: 33.0,
        measured=lambda: engine.shorter_min(engine.MEASURED_MM_S),
        # The measurement's own ± 1.0 minutes.
        tolerance=0.03,
        sources=(_THOMAS, _CHENG, _RATHKE),
        setting=_setting(_DART),
    ),
    Case(
        key="aim",
        unit="km",
        expected=lambda: 8600.0,
        measured=lambda: engine.aim_km(12.5),
        # The source takes 6400 km for the earth and rounds to hundreds.
        tolerance=0.01,
        sources=(_AIM, _PARK),
        setting=_setting(_DART),
    ),
    Case(
        key="minutes",
        unit="s",
        expected=lambda: 425.0,
        measured=lambda: 2 * engine.EARTH_KM / engine.EARTH_KM_S,
        # "about 425": the source rounds the speed up to 30 km/s.
        tolerance=0.01,
        sources=(_MINUTES, _EARTH),
        setting=_setting(_DART),
    ),
    Case(
        key="kepler",
        unit="km",
        expected=_ten_years_by_kepler,
        measured=lambda: engine.figures(_DART).behind_km,
        # The page's rule is the first term of a series; the next is smaller by Δv/v, a ten-millionth.
        tolerance=1e-6,
        sources=(_RATHKE, _EARTH),
        setting=_setting(_DART),
        derived=True,
    ),
    Case(
        key="enough",
        unit="mm/s",
        expected=_enough_in_ten_years,
        measured=lambda: engine.figures(_DART).enough_mm_s,
        tolerance=1e-6,
        sources=(_PARK, _RATHKE, _EARTH),
        setting=_setting(_DART),
        derived=True,
    ),
)
