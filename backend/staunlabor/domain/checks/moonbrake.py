"""The Moon that brakes the day, checked: the day and month at their outer
meeting against Wikipedia's 47 days; the 400 days a year that rocks of 620
million years ago hold, with the Moon where the same rocks' months put it; the
close approach 1.5 billion years ago at today's friction, against G. E.
Williams's formula; the power the Moon gets and the tidal lengthening of the day
against published values; and the month by Kepler's law.

Read for this: Wikipedia's "Tidal acceleration", "Lunar distance", "Moment of
inertia factor" and "Moon"; G. E. Williams 2000 in full; Stephenson, Morrison and
Hohenkerk 2016 and Farhat et al. 2022 in full. J. G. Williams and Boggs 2016 is
behind a sign-in: its 38.30 ± 0.08 mm a year is quoted from the last of these.

The page draws the browser port (``simulate/moonbrake.ts``), held to this engine
by ``engine-cases.json``. The expected values are the sources' numbers, or their
formula worked by hand.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import lunar_recession as engine

_TIDAL = "https://en.wikipedia.org/wiki/Tidal_acceleration"

_FAR = Source(
    cite="Wikipedia, “Lunar distance”, §Tidal dissipation",
    url="https://en.wikipedia.org/wiki/Lunar_distance",
    quote="Theoretically, the lunar distance will continue to increase until the Earth and Moon become tidally "
    "locked, as are Pluto and Charon. This would occur when the duration of the lunar orbital period equals the "
    "rotational period of Earth, which is estimated to be 47 Earth days.",
)
_INERTIA = Source(
    cite="Wikipedia, “Moment of inertia factor”, the table, after J. G. Williams (1994)",
    url="https://en.wikipedia.org/wiki/Moment_of_inertia_factor",
    quote="Earth 0.3307",
)
_ROCKS = Source(
    cite="G. E. Williams, “Geological constraints on the Precambrian history of Earth’s rotation and the Moon’s "
    "orbit”, Reviews of Geophysics 38 (2000), abstract",
    url="https://doi.org/10.1029/1999RG900016",
    quote="Paleotidal and paleorotational values provided by late Neoproterozoic (∼620 Ma) tidal rhythmites in South "
    "Australia are validated by these tests and indicate 13.1 ± 0.1 synodic (lunar) months/yr, 400 ± 7 solar days/yr, "
    "a length of day of 21.9 ± 0.4 h, and a relative Earth-Moon distance a/a0 of 0.965 ± 0.005.",
)
_CLOSE = Source(
    cite="G. E. Williams, the same, §5.2 “Evolution of the Lunar Distance”, with equation (7)",
    url="https://doi.org/10.1029/1999RG900016",
    quote="Projecting into the past a rate of tidal energy dissipation consistent with the present rate of lunar "
    "recession of 3.82 cm/yr indicates a close approach of the Moon at ∼1.5 Ga",
)
_LASER = Source(
    cite="M. Farhat, P. Auclair-Desrotour, G. Boué, J. Laskar, “The resonant tidal evolution of the Earth-Moon "
    "distance”, Astronomy & Astrophysics 665 (2022), L1, introduction",
    url="https://arxiv.org/abs/2207.00438",
    quote="the spin of the Earth brakes with time and the Earth-Moon distance increases (Darwin 1879) at a present "
    "rate of 3.830 ± 0.008 cm/year that is measured using Lunar Laser Ranging (LLR) (Williams & Boggs 2016).",
)
_POWER = Source(
    cite="Wikipedia, “Tidal acceleration”, §Angular momentum and energy",
    url=_TIDAL,
    quote="most of the energy lost by Earth (−3.78 TW) is converted to heat by frictional losses in the oceans and "
    "their interaction with the solid Earth, and only about 1/30th (+0.121 TW) is transferred to the Moon",
)
_LONGER = Source(
    cite="F. R. Stephenson, L. V. Morrison, C. Y. Hohenkerk, “Measurement of the Earth’s rotation: 720 BC to AD "
    "2015”, Proceedings of the Royal Society A 472 (2016), 20160404, §5",
    url="https://doi.org/10.1098/rspa.2016.0404",
    quote="On the basis of tidal friction, the calculated change is +2.3±0.1 ms cy−1.",
)
_BOTH = Source(
    cite="The same, §1(b)",
    url="https://doi.org/10.1098/rspa.2016.0404",
    quote="The current value of the tidal acceleration of the Earth’s spin has been measured reliably from the "
    "perturbations by lunar and solar tides on near-Earth satellites, together with the requirement that angular "
    "momentum be conserved in the Earth–Moon system.",
)
_MONTH = Source(
    cite="Wikipedia, “Moon”, the table",
    url="https://en.wikipedia.org/wiki/Moon",
    quote="Orbital period (sidereal) 27.321661 d (27 d 7 h 43 min 11.5 s)",
)


def _setting(at_ga: float = 0.0, friction: float = 1.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the time and the friction."""
    return {"at_ga": at_ga, "friction": friction}


def _page(at_ga: float = 0.0, friction: float = 1.0) -> engine.Figures:
    return engine.figures(engine.Setup(at_ga, friction))


def _now(value: float | None) -> float:
    """A rate of today's: it stands at every time but the inner meeting's."""
    assert value is not None
    return value


CASES: tuple[Case, ...] = (
    Case(
        key="meeting",
        unit="d",
        expected=lambda: 47.0,
        measured=lambda: _page(15.1).turn_h / 24,
        # The source gives whole days: half of one is 1.1 %.
        tolerance=0.011,
        sources=(_FAR, _INERTIA),
        setting=_setting(15.1),
    ),
    Case(
        key="rocks",
        unit="",
        expected=lambda: 400.0,
        measured=lambda: _page(-engine.ROCKS_GA, engine.ROCKS_FRICTION).days_a_year,
        # The source's ± 7 days.
        tolerance=7 / 400,
        sources=(_ROCKS,),
        setting=_setting(-engine.ROCKS_GA, engine.ROCKS_FRICTION),
    ),
    Case(
        key="close",
        unit="Ga",
        # The source's, from 3.82 cm a year.
        expected=lambda: 1.5,
        measured=lambda: -_page(-1.55).contact_ga,
        # The source gives two digits: half of the last is 3.3 %. Equation (7) is naught at
        # (2/13)·a₀/ȧ₀, 1.548 for its 3.82 cm and 1.544 for the page's 3.83.
        tolerance=0.034,
        sources=(_CLOSE, _LASER),
        setting=_setting(-1.55),
    ),
    Case(
        key="to_moon",
        unit="TW",
        expected=lambda: 0.121,
        measured=lambda: _now(_page().to_moon_tw),
        # The source's three digits, and its mean distance not named: 1 %.
        tolerance=0.01,
        sources=(_POWER, _LASER),
        setting=_setting(),
    ),
    Case(
        key="longer",
        unit="ms",
        expected=lambda: 2.3,
        measured=lambda: _now(_page().longer_ms_cy),
        # The source reckons the sun's tide in and the page does not: 9 % less here.
        tolerance=0.1,
        sources=(_LONGER, _BOTH),
        setting=_setting(),
    ),
    Case(
        key="month",
        unit="d",
        expected=lambda: 27.321661,
        measured=lambda: _page().month_d,
        # Kepler's law for two bodies alone; the sun disturbs the real path: 0.14 %.
        tolerance=0.002,
        sources=(_MONTH,),
        setting=_setting(),
    ),
)
