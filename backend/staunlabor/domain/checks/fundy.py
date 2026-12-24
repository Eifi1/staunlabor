"""The bay that swings with the tide, checked: a quarter of the tide's wave over a
shelf 100 m deep, against Wikipedia's speed; the slosh of a bay as long and as deep
as Pelling and Green take the Bay of Fundy, against Merian's formula as Rao quotes
it (the arithmetic only: Rao gets 9 h for the bay with its real widths and depths);
Lake Geneva, against Merian's formula for a lake; the Bay of Fundy alone,
without the gulf before it, against Rao's factor 2.5; the page's bay, against the
sum of a wave's echoes (derived); and the tide that comes once a day, against the
equations integrated from the head (derived).

Read on 2026-12-24. The page's own bay, 100 m deep and 375 km long, is chosen so
that its slosh takes Garrett's 13.3 h, so that figure is no check and is not one
here. Not read: Garrett's paper of 1972 in Nature itself (the publisher's page did
not answer) and McMillan and Haynes (2008), whose server did not either; Garrett's
13.3 h and Q of 5 are quoted from his own lecture of 2004. Rao's review is a scan
whose text has stray gaps inside its words; they are closed in the quotes.

There is no time loop; the expected values are worked by hand, never by the
engine's closed form.
"""

from __future__ import annotations

import cmath
import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tidal_bay as engine

_URL_RAO = "https://journals.lib.unb.ca/index.php/ihr/article/download/23952/27737"
_CITE_RAO = (
    "D. B. Rao, “Natural Oscillations of the Bay of Fundy”, International Hydrographic Review, "
    "his own summary of J. Fish. Res. Board Canada 25 (1968) 1097–1114"
)
_URL_SEICHE = "https://en.wikipedia.org/wiki/Seiche"
_URL_COOSC = "https://incois.gov.in/Tutor/Utilities/cooscillation/cotidemod.html"

_SPEED = Source(
    cite="Wikipedia, “Tidal resonance”, §Scale of the resonances",
    url="https://en.wikipedia.org/wiki/Tidal_resonance",
    quote="The speed of long waves in the ocean is given, to a good approximation, by √(gh), where g is the "
    "acceleration of gravity and h is the depth of the ocean. For a typical continental shelf with a depth of 100 m, "
    "the speed is approximately 30 m/s. So if the tidal period is 12 hours, a quarter wavelength shelf will have a "
    "width of about 300 km.",
)
_MERIAN_BAY = Source(
    cite=_CITE_RAO,
    url=_URL_RAO,
    quote="The past estimates of the free period were all made using the simple Merian formula for a bay 4L/√gh and all "
    "of these estimates place the period around 11.6 hours, which is close enough to the 12.42 hour period of M2 for "
    "the resonance hypothesis to become credible.",
)
_PELLING = Source(
    cite="H. E. Pelling, J. A. M. Green, “Sea level rise and tidal power plants in the Gulf of Maine”, Journal of "
    "Geophysical Research: Oceans 118 (2013) 2863–2873, §4.1",
    url="https://doi.org/10.1002/jgrc.20221",
    quote="The present-day resonant period of the Bay of Fundy lies between 12.5 and 13.4 h depending on investigation "
    "… Using the average depth of the Bay of Fundy to be 53 m and its length to be 260 km (these values are based on "
    "the bathymetery data for the control simulation), we see that the basin will approach resonance as sea level "
    "increases assuming a no-flooding scenario",
)
_MERIAN_LAKE = Source(
    cite="Wikipedia, “Seiche”, §Causes and nature",
    url=_URL_SEICHE,
    quote="For a surface seiche in an enclosed rectangular body of water this can be estimated using Merian's formula: "
    "T = 2L/√(gh), where T is the longest natural period, L and h are the length and average depth of the body of "
    "water, and g the acceleration of gravity.",
)
_FOREL = Source(
    cite="Wikipedia, “Seiche”, §Lake seiches",
    url=_URL_SEICHE,
    quote="The original studies in Lake Geneva by François-Alphonse Forel found the longitudinal period to have a "
    "73-minute cycle, and the transversal seiche to have a period of around 10 minutes.",
)
_GENEVA = Source(
    cite="Wikipedia, “Lake Geneva”, the article's table",
    url="https://en.wikipedia.org/wiki/Lake_Geneva",
    quote="length 73 km; depth 153.4 m; max depth 310 m",
)
_ALONE = Source(
    cite=_CITE_RAO,
    url=_URL_RAO,
    quote="Hence, the net result is that the period of the lowest mode is not significantly changed from its value of "
    "9.047 hours. This period estimate is too far removed from the M2 period of 12.42 hours to produce any significant "
    "resonance effects. A calculation of M2 co-oscillation in the bay showed that the tide is only amplified by a "
    "factor of 2.5, a value that is realized in several other basins also.",
)
_GARRETT = Source(
    cite="M. Hendershott, C. Garrett, “Lecture 4: Resonance and Solutions to the LTE”, WHOI Geophysical Fluid Dynamics "
    "Program (2004), §12 Friction and Resonance",
    url="https://gfd.whoi.edu/wp-content/uploads/sites/18/2018/03/lecture04_21354.pdf",
    quote="The response of the Bay of Fundy and the Gulf of Maine implies a resonant period of about 13.3 hours and a "
    "Q, for M2, of about 5.",
)
_TOMCZAK = Source(
    cite="M. Tomczak, “Utility to calculate and graph co-oscillation tides” (2000), after A. K. Easton (1978)",
    url=_URL_COOSC,
    quote="A co-oscillation tide is a standing wave generated by tidal movement at the open end of the basin or gulf. … "
    "The computation begins at the head of the gulf with Q0 = 0 and Z1 = 1, and Q and Z are evaluated at alternate "
    "sections. The effect of bottom friction on the tidal wave can be incorporated through a linear damping term.",
)
_PERIODS = Source(
    cite="Wikipedia, “Theory of tides”, §Tidal constituents",
    url="https://en.wikipedia.org/wiki/Theory_of_tides",
    quote="Principal lunar semidiurnal M2 12.4206012 [h] … Lunisolar diurnal K1 23.93447213 [h]",
)

#: The sources' numbers and the page's bay, written out again by hand.
_G = 9.80665
_M2_H = 12.4206012
_K1_H = 23.93447213
_PAGE = engine.Setup()
#: The bay alone: as long as an even channel 100 m deep must be to slosh in Rao's 9.047 h.
_ALONE_KM = 255.0


def _merian_h(times: float, length_km: float, depth_m: float) -> float:
    """``times·L/√(gh)``, hours."""
    return times * length_km * 1000 / math.sqrt(_G * depth_m) / 3600


def _wave_number(period_h: float) -> complex:
    """``κ = (ω/c)·√(1 − iλ/ω)`` of the page's bay, per metre."""
    omega = 2 * math.pi / (period_h * 3600)
    damping = 2 / (_PAGE.fade_h * 3600)
    return omega / math.sqrt(_G * _PAGE.depth_m) * cmath.sqrt(1 - 1j * damping / omega)


def _echoes() -> float:
    """The head's range as the wave and its echoes add up there: each trip down the
    bay turns and fades it by ``e^(−iκL)``, the head doubles it, the mouth turns it over."""
    trip = cmath.exp(-1j * _wave_number(_M2_H) * _PAGE.length_km * 1000)
    return abs(sum(2 * trip * (-trip * trip) ** n for n in range(200)))


def _from_the_head(period_h: float, steps: int = 4000) -> float:
    """The two equations of the forced tide stepped from the head, level 1 and no
    current, to the mouth by the classical Runge-Kutta scheme; one over the level there."""
    omega = 2 * math.pi / (period_h * 3600)
    damping = 2 / (_PAGE.fade_h * 3600)
    dx = _PAGE.length_km * 1000 / steps

    def slope(level: complex, flow: complex) -> tuple[complex, complex]:
        # Towards the mouth: g·dη/dy = (iω + λ)·u and h·du/dy = iω·η, y counted from the head.
        return (1j * omega + damping) * flow / _G, 1j * omega * level / _PAGE.depth_m

    level, flow = 1 + 0j, 0j
    for _ in range(steps):
        a = slope(level, flow)
        b = slope(level + dx / 2 * a[0], flow + dx / 2 * a[1])
        c = slope(level + dx / 2 * b[0], flow + dx / 2 * b[1])
        d = slope(level + dx * c[0], flow + dx * c[1])
        level += dx / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0])
        flow += dx / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])
    return 1 / abs(level)


def _setting(length_km: float, depth_m: float = 100.0, fade_h: float = 21.0, tide: str = "twice") -> dict:
    """What the page's "Set it up" sets."""
    return {"length_km": length_km, "depth_m": depth_m, "fade_h": fade_h, "tide": tide}


CASES: tuple[Case, ...] = (
    Case(
        key="shelf",
        unit="km",
        # √(9.80665 · 100) = 31.3 m/s, for a quarter of 12.42 h: 350 km.
        expected=lambda: math.sqrt(_G * 100) * _M2_H * 3600 / 4 / 1000,
        measured=lambda: engine.figures(engine.Setup(length_km=350.0)).quarter_km,
        tolerance=1e-9,
        sources=(_SPEED, _PERIODS),
        setting=_setting(350.0),
    ),
    Case(
        key="own",
        unit="h",
        # 4 · 260 km over √(9.80665 · 53) = 22.8 m/s: 12.67 h. Inside the source's 12.5 to 13.4 h, which proves
        # nothing about the bay: with its real widths and depths Rao gets 9.047 h.
        expected=lambda: _merian_h(4, 260, 53),
        measured=lambda: engine.figures(engine.Setup(length_km=260.0, depth_m=53.0)).own_h,
        tolerance=1e-9,
        sources=(_MERIAN_BAY, _PELLING),
        setting=_setting(260.0, 53.0),
    ),
    Case(
        key="geneva",
        unit="h",
        # 2 · 73 km over √(9.80665 · 153.4) = 38.8 m/s: 1.05 h, 63 minutes; Forel measured 73.
        expected=lambda: _merian_h(2, 73, 153.4),
        measured=lambda: engine.figures(engine.Setup(length_km=73.0, depth_m=153.4)).lake_h,
        tolerance=1e-9,
        sources=(_MERIAN_LAKE, _GENEVA, _FOREL),
        setting=_setting(73.0, 153.4),
    ),
    Case(
        key="alone",
        unit="",
        # Rao's 2.5, from the bay's real widths and depths and without friction.
        expected=lambda: 2.5,
        measured=lambda: engine.figures(engine.Setup(length_km=_ALONE_KM, fade_h=60.0)).head_m / engine.OUTSIDE_M,
        # An even channel with the least friction the page has gives 2.41, 4 % less.
        tolerance=0.05,
        sources=(_ALONE,),
        setting=_setting(_ALONE_KM, fade_h=60.0),
    ),
    Case(
        key="echoes",
        unit="m",
        # |2q·(1 − q² + q⁴ − …)|, q = e^(−iκL): 5.05 for a range of 1 m at the mouth.
        expected=_echoes,
        measured=lambda: engine.figures(_PAGE).head_m,
        # 200 echoes against the closed form: rounding only.
        tolerance=1e-9,
        sources=(_GARRETT, _SPEED, _PERIODS),
        derived=True,
        setting=_setting(375.0),
    ),
    Case(
        key="once",
        unit="m",
        # The equations stepped from the head to the mouth: 1.54.
        expected=lambda: _from_the_head(_K1_H),
        measured=lambda: engine.figures(engine.Setup(tide="once")).head_m,
        # 4000 steps of the fourth order against the closed form.
        tolerance=1e-9,
        sources=(_TOMCZAK, _PERIODS),
        derived=True,
        setting=_setting(375.0, tide="once"),
    ),
)
