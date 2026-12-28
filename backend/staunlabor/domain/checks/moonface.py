"""The Moon's one face, checked: the locked Moon and Titan turn once in the month their sources give, Iapetus takes as long as Levison
et al. have it, twice as far is sixty-four times as long, and Himalia still turns as it did (all sourced); the Moon's time by
Wikipedia's formula, doubled (derived).

Wikipedia's formula has 3 where Hastings et al. and Levison et al. have 3/2, and counts the spin down to naught, not to one turn a
round: the case's step says both.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tidal_locking as engine
from staunlabor.domain.experiments.tidal_locking import Setup

_LOCKING = "https://en.wikipedia.org/wiki/Tidal_locking"
_MONTH = Source(
    cite="Wikipedia, “Moon”, infobox and “Appearance from Earth”",
    url="https://en.wikipedia.org/wiki/Moon",
    quote="27.321661 d (spin-orbit locked) … This means the Moon's orbital period around Earth is equal to its rotation period",
)
_TITAN = Source(
    cite="Wikipedia, “Titan (moon)”, infobox",
    url="https://en.wikipedia.org/wiki/Titan_(moon)",
    quote="Semi-major axis 1221870 km … Orbital period (sidereal) 15.945448 days … Synodic rotation period Synchronous",
)
_LEVISON = Source(
    cite="H. F. Levison, K. J. Walsh, A. C. Barr, L. Dones, “Ridge Formation and De-Spinning of Iapetus via an Impact-Generated "
    "Satellite”, Icarus 214 (2011), section 3",
    url="https://arxiv.org/abs/1105.1685",
    quote="for nominal Q/|k₂| (∼ 10⁵), Iapetus should not have de-spun over the age of the solar system … For these simple assumptions, the de-spinning from 16 h to a rate synchronous with the orbital period, 79.3 days, takes "
    "3.6 × 10⁵ (Q/|k₂|) years, nominally 36 Gyr, for a density ρ = 1 g cm⁻³.",
)
_HASTINGS = Source(
    cite="D. M. Hastings et al., “The Short Rotation Period of Hi’iaka, Haumea’s Largest Satellite”, Astronomical Journal 152 (2016), "
    "section 4.1.2",
    url="https://arxiv.org/abs/1610.04305",
    quote="As the despinning tides are strongly dependent on a (τω ∝ a⁶), τω is certain to be an overestimate of the time required to "
    "despin a satellite.",
)
_HIMALIA = Source(
    cite="Wikipedia, “Himalia (moon)”, “Physical characteristics”",
    url="https://en.wikipedia.org/wiki/Himalia_(moon)",
    quote="Himalia's rotation period is 7 h 46 m 55±2 s. This is in a range typical for asteroids.",
)
_TIME = Source(
    cite="Wikipedia, “Tidal locking”, “Timescale”",
    url=_LOCKING,
    quote="t_lock ≈ ω a⁶ I Q/(3 G m_p² k₂ R⁵) … I ≈ 0.4 m_s R² is the moment of inertia of the satellite … k₂/Q = 0.0011",
)
_RATE = Source(
    cite="D. M. Hastings et al. (2016), equation (5)",
    url="https://arxiv.org/abs/1610.04305",
    quote="ω̇ = sign(ω − n) (3/2) (k₂s/Q_s) (1/C_s) (M_p/m_s) (r_s/a)³ (GM_p/a³)",
)

_LOCKED = Setup(gone=1.0)
_TITAN_LOCKED = Setup(moon="titan", gone=1.0)
_IAPETUS = Setup(moon="iapetus", turn_h=16.0)
_FAR = Setup(moon="himalia", distance=2.0)
_STILL = Setup(moon="himalia", turn_h=7.7819, gone=1.0)


def _by_hand_ma() -> float:
    """Twice Wikipedia's time for the Moon from 12 h, less the one turn a month that stays, in millions of years."""
    spin, month = 2 * math.pi / 43200, 2 * math.pi * math.sqrt(3.84399e8**3 / (6.6743e-11 * 6.04563e24))
    inertia = 0.4 * 7.346e22 * 1.7371513e6**2
    time_s = spin * 3.84399e8**6 * inertia / (3 * 6.6743e-11 * 5.97217e24**2 * 0.0011 * 1.7371513e6**5)
    return 2 * time_s * (1 - 43200 / month) / 3.15576e13


CASES: tuple[Case, ...] = (
    Case(
        key="month",
        unit="d",
        expected=lambda: 27.321661,
        measured=lambda: engine.figures(_LOCKED).turn_h / 24,
        # Kepler's third law with the earth and the Moon alone; the sun stretches the month a little.
        tolerance=2e-3,
        sources=(_MONTH,),
        setting=dict(asdict(_LOCKED)),
    ),
    Case(
        key="titan",
        unit="d",
        expected=lambda: 15.945448,
        measured=lambda: engine.figures(_TITAN_LOCKED).turn_h / 24,
        tolerance=1e-3,
        sources=(_TITAN,),
        setting=dict(asdict(_TITAN_LOCKED)),
    ),
    Case(
        key="iapetus",
        unit="a",
        expected=lambda: 3.6e5,
        measured=lambda: engine.figures(_IAPETUS).lock_a * engine.figures(_IAPETUS).give,
        # They round the density to 1 g/cm³; the page has the measured mass and radius, 1.09.
        tolerance=0.12,
        sources=(_LEVISON,),
        setting=dict(asdict(_IAPETUS)),
    ),
    Case(
        key="sixth",
        unit="",
        expected=lambda: 64.0,
        measured=lambda: engine.figures(_FAR).lock_a / engine.figures(Setup(moon="himalia")).lock_a,
        # The turn a round that stays is another at another distance: a five-hundredth of the spin here.
        tolerance=2e-3,
        sources=(_HASTINGS,),
        setting=dict(asdict(_FAR)),
    ),
    Case(
        key="himalia",
        unit="h",
        expected=lambda: 7.7819,
        measured=lambda: engine.figures(_STILL).turn_h,
        tolerance=1e-4,
        sources=(_HIMALIA,),
        setting=dict(asdict(_STILL)),
    ),
    Case(
        key="time",
        unit="Ma",
        expected=_by_hand_ma,
        measured=lambda: engine.figures(Setup()).lock_a / 1e6,
        tolerance=1e-6,
        sources=(_TIME, _RATE),
        setting=dict(asdict(Setup())),
        derived=True,
    ),
)
