"""Everything flies away from us, checked: Hubble's own reckoning of how far NGC
7619 is; the line through his 24 nebulae against the constant he found from
them; one over the Hubble constant and the age of the universe against print;
and, worked by hand, the speeds as another galaxy sees them and the time when
all distances were half of today's, by adding up the growth in small steps.

The task's references were written from memory and hold. Hubble's paper of 1929
is open at PubMed Central, but only behind a browser challenge, and pnas.org
answered 403; both were left alone. Its text was read in NASA's transcript and
its table 1, a picture there, in the transcript a course at the University of
Groningen hands out. The Planck paper was read at arXiv, of Riess and others'
paper (2022, arXiv 2112.04510) the abstract. Lemaître's paper of 1927 was not
read; what the page says of him is van den Bergh's (arXiv 1106.1195).

The page draws the browser port (``simulate/hubble.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers, or their
formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import expanding_universe as engine

_HUBBLE = (
    "E. Hubble, “A Relation between Distance and Radial Velocity among Extra-Galactic Nebulae”, Proc. Natl. Acad. "
    "Sci. USA 15, 168 (1929), doi:10.1073/pnas.15.3.168"
)
_URL_HUBBLE = (
    "https://science.nasa.gov/apod/a-relation-between-distance-and-radial-velocity-among-extra-galactic-nebulae/"
)
_URL_TABLE = "https://www.astro.rug.nl/~weygaert/tim1publication/cosmo2007/literature/hubble.1929.pdf"
_URL_LAW = "https://en.wikipedia.org/wiki/Hubble%27s_law"

_FAR = Source(
    cite=f"{_HUBBLE}, NASA's transcript",
    url=_URL_HUBBLE,
    quote="Corrected for the solar motion, this velocity is +3910, which, with K = 500, corresponds to a distance of "
    "7.8 x 10[6] parsecs.",
)
_TABLE = Source(
    cite=f"{_HUBBLE}, table 1 and the two solutions",
    url=_URL_TABLE,
    quote="24 objects 9 groups … K +465 +/- 50 +513 +/- 60 km./sec. per 10[6] parsecs. … Meanwhile round numbers, "
    "intermediate between the two solutions, will represent the probably order of the values. For instance, let … "
    "K = +500 km./sec. per million parsecs.",
)
_TIME = Source(
    cite="Wikipedia, “Hubble's law”, §Hubble time",
    url=_URL_LAW,
    quote="t_H ≡ 1/H₀ = 1/(67.8 (km/s)/Mpc) = 4.55×10¹⁷ s ≈ 14.4 Gyr. This is slightly different from the age of the "
    "universe, which is approximately 13.8 billion years. The Hubble time is the age it would have had if the "
    "expansion had been linear",
)
_PLANCK = Source(
    cite="Planck Collaboration, “Planck 2018 results. VI. Cosmological parameters”, A&A 641, A6 (2020), abstract",
    url="https://arxiv.org/abs/1807.06209",
    quote="Assuming the base-ΛCDM cosmology, the inferred late-Universe parameters are: Hubble constant "
    "H₀ = (67.4±0.5) km/s/Mpc; matter density parameter Ω_m = 0.315±0.007",
)
_AGE = Source(
    cite="Planck Collaboration, “Planck 2018 results. VI. Cosmological parameters”, A&A 641, A6 (2020), table 1",
    url="https://arxiv.org/pdf/1807.06209",
    quote="Age [Gyr] … 13.797 ± 0.023",
)
_ANYONE = Source(
    cite="Wikipedia, “Expansion of the universe”",
    url="https://en.wikipedia.org/wiki/Expansion_of_the_universe",
    quote="To any observer in the universe, it appears that all but the nearest galaxies (which are bound to each other "
    "by gravity) move away at speeds that are proportional to their distance from the observer, on average.",
)
_GROWTH = Source(
    cite="Wikipedia, “Hubble's law”, §Matter-dominated universe (with a cosmological constant)",
    url=_URL_LAW,
    quote="H²(z) = H₀² (Ω_m (1+z)³ + Ω_k (1+z)² + Ω_Λ)",
)

#: The galaxy the page starts from, another home, and a third that both look at.
_US, _OTHER, _THIRD = 264, 218, 288


def _setting(**changed: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: its own start but for what the case names."""
    start: dict[str, float | str] = {
        "home": _US,
        "h0": engine.PLANCK,
        "own_km_s": 0.0,
        "ago_gyr": 0.0,
        "line": 200.0,
    }
    return start | changed


def _speed_from_other() -> float:
    """The third galaxy's speed as the other home sees it, by hand: both speeds
    seen from here, across and up, subtracted; its length."""
    us, other, third = (engine.field()[i] for i in (_US, _OTHER, _THIRD))
    across = 67.4 * (third.x - us.x) - 67.4 * (other.x - us.x)
    up = 67.4 * (third.y - us.y) - 67.4 * (other.y - us.y)
    return math.sqrt(across**2 + up**2)


def _seen_from_other() -> float:
    sky = engine.seen(engine.Look(home=_OTHER))
    return next(s.v_km_s for s in sky if s.index == _THIRD)


def _since_half_gyr() -> float:
    """How long the distances took from half of today's to today's: the growth
    added up in two thousand steps, each with the rate in its middle."""
    steps = 2000
    total = 0.0
    for k in range(steps):
        a = 0.5 + (k + 0.5) / (2 * steps)
        total += 1 / (2 * steps) / (a * 67.4 * math.sqrt(0.315 / a**3 + 0.685))
    return total * 977.79


CASES: tuple[Case, ...] = (
    Case(
        key="far",
        unit="km/s",
        expected=lambda: 3910.0,
        measured=lambda: engine.speed_km_s(7.8, engine.HUBBLE_1929),
        # He prints the distance to two digits.
        tolerance=0.01,
        sources=(_FAR,),
        setting=_setting(line=500.0),
    ),
    Case(
        key="table",
        unit="km/s/Mpc",
        expected=lambda: 465.0,
        measured=lambda: engine.fit(engine.hubbles()),
        # His own error, 50 in 465. He took the sun's motion out first; the page does not.
        tolerance=50 / 465,
        sources=(_TABLE,),
        setting=_setting(line=424.0),
    ),
    Case(
        key="time",
        unit="10⁹ a",
        expected=lambda: 14.4,
        measured=lambda: engine.hubble_gyr(67.8),
        # Printed to a tenth of 14.4.
        tolerance=0.0035,
        sources=(_TIME,),
        setting=_setting(h0=67.8),
    ),
    Case(
        key="age",
        unit="10⁹ a",
        expected=lambda: 13.797,
        measured=lambda: engine.age_gyr(67.4),
        # The collaboration's own error, 0.023 in 13.797.
        tolerance=0.0017,
        sources=(_AGE, _PLANCK),
        setting=_setting(),
    ),
    Case(
        key="other",
        unit="km/s",
        expected=_speed_from_other,
        measured=_seen_from_other,
        tolerance=1e-9,
        sources=(_ANYONE,),
        setting=_setting(home=_OTHER),
        derived=True,
    ),
    Case(
        key="half",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: engine.scale(67.4, _since_half_gyr()),
        # 977.79 for the unit, five digits.
        tolerance=0.0001,
        sources=(_GROWTH, _PLANCK),
        setting=_setting(ago_gyr=7.95),
        derived=True,
    ),
)
