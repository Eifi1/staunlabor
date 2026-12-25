"""The curling stone and the glass, checked: the speed of a stone that needs 25 s for 28 m, against an even
deceleration (derived); the friction this asks of the ice, against Maeno's "as small as 0.01"; a ring that grips
equally all round, against Murata's "cannot produce any systematic transverse momentum transfer"; how much harder a
glass presses in front, against the balance of its moments (derived); and a slowly turning stone gripped at the back,
over the ring and at one point, against a quarter and half of its rim's way (both derived).

The derived cases take their angle from the friction's torque worked by hand, not from the engine's run: at one point
the torque is ``μ·m·g·r·(rω/v)``, over the ring half of it, so ``ω`` falls as a power of the speed and the whole angle
is ``ω₀·T/(1 + p)``. The inertia is Murata's.

There is no route: the page draws the browser port (``simulate/curling.ts``), held to this engine by
``simulate/cases``; what is measured here is the engine's own run.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import curling_stone as engine

_URL_MURATA = "https://arxiv.org/abs/2203.00347"
_CITE_MURATA = (
    "J. Murata, “Study of curling mechanism by precision kinematic measurements of curling stone's motion”, "
    "arXiv:2203.00347 (2022; Scientific Reports 12, 15047)"
)
_URL_MAENO = "https://doi.org/10.5331/bgr.28.1"
_CITE_MAENO = (
    "N. Maeno, “Curl Mechanism of a Curling Stone on Ice Pebbles”, Bulletin of Glaciological Research 28 (2010)"
)

_WAY = Source(
    cite="S. Keating, “The slippery science of Olympic curling: we still don't know how it works”, UNSW Sydney (2022)",
    url="https://www.unsw.edu.au/newsroom/news/2022/02/"
    "the-slippery-science-of-olympic-curling--we-still-dont-know-how-",
    quote="Athletes take turns sliding circular 20-kilogram granite stones along the ice toward the centre of a "
    "horizontal target 28 metres away.",
)
_LEANS = Source(
    cite=_WAY.cite,
    url=_WAY.url,
    quote="When the spinning glass slides across the table, it leans forward slightly in the direction of travel, "
    "pushing the front lip of the glass down a little harder on the table than the trailing lip. The extra pressure "
    "generates extra friction at the front compared to the back.",
)
_TIME = Source(
    cite="Uppsala University, “The mechanism that puts the curl in curling revealed” (14 May 2013)",
    url="https://www.uu.se/en/news/2013/2013-05-14-the-mechanism-that-puts-the-curl-in-curling-revealed",
    quote="The stone is heavy, almost 20 kg, and the rotation is very slow, typically 2–3 rotations during the roughly "
    "25 seconds it takes to slide to the target.",
)
_SMALL = Source(
    cite=f"{_CITE_MAENO}, §2",
    url=_URL_MAENO,
    quote="At velocities above 1 cm s⁻¹, thin ice layer is melted by friction and acts as lubricant so that the "
    "friction coefficient is as small as 0.01.",
)
_RING = Source(
    cite=f"{_CITE_MAENO}, §3",
    url=_URL_MAENO,
    quote="Its bottom is hollowed at the center, and the running band, about 13 cm in diameter and about 5 mm in "
    "width, touches with ice.",
)
_UNIFORM = Source(
    cite=f"{_CITE_MURATA}, Introduction",
    url=_URL_MURATA,
    quote="Uniform friction over the bottom of curling stones cannot produce any systematic transverse momentum "
    "transfer.",
)
_LAW = Source(
    cite=f"{_CITE_MURATA}, Introduction",
    url=_URL_MURATA,
    quote="If we suppose the Coulomb friction law (the dynamic friction force must be opposite to the velocity "
    "direction), the left-right asymmetry of the continuum friction cannot transfer longitudinal to the transverse "
    "momentum",
)
_INERTIA = Source(
    cite=f"{_CITE_MURATA}, Measurement",
    url=_URL_MURATA,
    quote="The stone's mass and moment of inertia were m = 18.53 ± 0.04 kg and I = 0.15 ± 0.02 kg m² around the center "
    "axis, respectively.",
)

#: The sources' numbers, written out again by hand, not taken from the engine.
_WAY_M = 28.0
_TIME_S = 25.0
_R = 0.065
_K = 0.15 / (18.53 * _R**2)
#: One turn a minute, slow enough for the formulas of slow turning, rad/s.
_SLOW = 2 * math.pi / 60


def _angle(torque: float) -> float:
    """The whole angle, rad: ``r·dω/dt = −(μg/k)·q·rω/v`` with ``q = torque`` makes ``ω`` fall as ``v^(q/k)``."""
    return _SLOW * _TIME_S / (1 + torque / _K)


def _figures(**change: float | str) -> engine.CurlingFigures:
    setup = engine.Setup(**change)  # type: ignore[arg-type]
    return engine.figures(setup, engine.track(setup))


def _setting(**change: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the stone of the start and what the case changes."""
    start: dict[str, float | str] = {"thing": "stone", "way": "cw", "rpm": 7.5, "grip": "ring", "back": 0.5}
    return {**start, "height_mm": 40.0, **change}


CASES: tuple[Case, ...] = (
    Case(
        key="speed",
        unit="m/s",
        # Slowing evenly, the mean speed is half the first: 2 · 28 m / 25 s = 2.24 m/s.
        expected=lambda: 2 * _WAY_M / _TIME_S,
        measured=lambda: _figures().speed_ms,
        # The same quotient by way of the friction: rounding only.
        tolerance=1e-9,
        sources=(_WAY, _TIME),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="ice",
        unit="",
        expected=lambda: 0.01,
        measured=lambda: _figures().friction,
        # A figure read off a chart for smooth ice, to one digit; the page's 0.0091 is 9 % below it.
        tolerance=0.15,
        sources=(_SMALL, _WAY, _TIME),
        setting=_setting(),
    ),
    Case(
        key="even",
        unit="m",
        expected=lambda: 0.0,
        measured=lambda: _figures(back=0.0).right_m,
        # Naught but for rounding, compared absolutely.
        tolerance=1e-9,
        sources=(_UNIFORM, _LAW),
        setting=_setting(back=0.0),
    ),
    Case(
        key="leaning",
        unit="",
        # 2 · 0.2 · 30 mm / 30 mm = 0.4: a glass whose middle is as high as its rim is wide from the centre.
        expected=lambda: 2 * 0.2 * 0.030 / 0.030,
        measured=lambda: _figures(thing="glass", rpm=200.0, height_mm=30.0).lean,
        # The same product by another hand.
        tolerance=1e-9,
        sources=(_LEANS,),
        derived=True,
        setting=_setting(thing="glass", rpm=200.0, height_mm=30.0),
    ),
    Case(
        key="quarter",
        unit="m",
        # r·Θ/4, over the ring the torque is half: 0.065 · 2.0762 / 4 = 0.0337 m.
        expected=lambda: _R * _angle(0.5) / 4,
        measured=lambda: _figures(rpm=1.0, back=1.0).right_m,
        # One turn a minute is slow, not infinitely slow, and the run ends at a thousandth of the speed.
        tolerance=2e-3,
        sources=(_LAW, _RING, _INERTIA, _TIME),
        derived=True,
        setting=_setting(rpm=1.0, back=1.0),
    ),
    Case(
        key="half",
        unit="m",
        # r·Θ/2, at one point the torque is whole: 0.065 · 1.7202 / 2 = 0.0559 m.
        expected=lambda: _R * _angle(1.0) / 2,
        measured=lambda: _figures(rpm=1.0, grip="point").right_m,
        # As above.
        tolerance=2e-3,
        sources=(_LAW, _RING, _INERTIA, _TIME),
        derived=True,
        setting=_setting(rpm=1.0, grip="point"),
    ),
)
