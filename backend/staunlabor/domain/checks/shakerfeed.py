"""Shaken uphill, checked against the point-mass theory of Sloot and Kruyt: three speeds of their table, one of them downhill; a flight that
fills half the shake; and a track shaken only along itself, down which everything creeps (all sourced); and the smallest swing that
moves the part forwards at all (derived)."""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import vibratory_feeder as engine

_PAPER = "https://doi.org/10.1016/0032-5910(96)03091-9"
_CITE = (
    "E.M. Sloot, N.P. Kruyt, “Theoretical and experimental study of the transport of granular materials by inclined vibratory conveyors”, "
    "Powder Technology 87, 203–210 (1996)"
)
_TABLE = Source(
    cite=f"{_CITE}, table 1, rows e = 0",
    url=_PAPER,
    quote="Influence of the restitution coefficient on the velocity efficiency (tan β=0.25; μ=0.23)",
)
_BLOCK = Source(
    cite=f"{_CITE}, section 4.3",
    url=_PAPER,
    quote="Overall, the velocity efficiencies of this single mass agrees within 20% with the theoretical predictions for Γ < 1.",
)
_FLIGHT = Source(
    cite=f"{_CITE}, section 3.2, eq. (15)",
    url=_PAPER,
    quote="The end of the flight can be expressed in the number of periods per flight, n",
)
_SIDEWAYS = Source(
    cite=f"{_CITE}, section 3.5, eq. (21)",
    url=_PAPER,
    quote="this hypothetical case results in a very simple equation that demonstrates the influence of the inclination of the trough on the "
    "velocity efficiency for small vibration angles",
)
_START = Source(
    cite=f"{_CITE}, section 3.1, eqs. (7) and (8)",
    url=_PAPER,
    quote="Sliding may start when the accelerations of the mass and the trough are equal.",
)


def _from_the_table(throw: float, slope: float) -> engine.Setup:
    """The paper's setting: the throw number ``throw``, the slope's tangent, ``tan β`` = 0.25 and ``μ`` = 0.23, here at 100 Hz."""
    swing = 1000 * throw * 9.80665 * math.cos(math.atan(slope)) / (math.sin(math.atan(0.25)) * (2 * math.pi * 100) ** 2)
    return engine.Setup(math.degrees(math.atan(slope)), math.degrees(math.atan(0.25)), swing, 100.0, 0.23)


_CLIMBS = _from_the_table(2.0, 0.05)
_SLIPS = _from_the_table(1.5, 0.05)
_LEVEL = _from_the_table(1.5, 0.0)

#: Half a shake in the air, by the paper's eq. (15) with n = 1/2.
_HALF_THROW = math.sqrt(((math.cos(math.pi) + math.pi**2 / 2 - 1) / (math.pi - math.sin(math.pi))) ** 2 + 1)
_HALF = engine.Setup(0.0, 30.0, 1000 * _HALF_THROW * 9.80665 / (0.5 * (2 * math.pi * 50) ** 2), 50.0, 0.4)
_ALONG = engine.Setup(3.0, 0.0, 0.5, 100.0, 0.3)
_PAGE = engine.Setup()


def _least_mm() -> float:
    slope, shake, mu = math.radians(3), math.radians(30), 0.4
    return (
        9806.65
        / (100 * math.pi) ** 2
        * (mu * math.cos(slope) + math.sin(slope))
        / (math.cos(shake) + mu * math.sin(shake))
    )


CASES: tuple[Case, ...] = (
    Case(
        key="climbs",
        unit="",
        expected=lambda: 0.498,
        measured=lambda: engine.figures(_CLIMBS).efficiency,
        # Three digits in the source.
        tolerance=0.002,
        sources=(_TABLE,),
        setting=dict(asdict(_CLIMBS)),
    ),
    Case(
        key="slips",
        unit="",
        expected=lambda: -0.065,
        measured=lambda: engine.figures(_SLIPS).efficiency,
        # Two digits in the source.
        tolerance=0.01,
        sources=(_TABLE,),
        setting=dict(asdict(_SLIPS)),
    ),
    Case(
        key="level",
        unit="",
        expected=lambda: 0.210,
        measured=lambda: engine.figures(_LEVEL).efficiency,
        # The page has 0.2088: the paper's third digit is off by one.
        tolerance=0.01,
        sources=(_TABLE, _BLOCK),
        setting=dict(asdict(_LEVEL)),
    ),
    Case(
        key="half",
        unit="",
        expected=lambda: 0.5,
        measured=lambda: engine.figures(_HALF).flight,
        tolerance=1e-9,
        sources=(_FLIGHT,),
        setting=dict(asdict(_HALF)),
    ),
    Case(
        key="sideways",
        unit="",
        expected=lambda: -math.sin(math.pi * math.tan(math.radians(3)) / 0.6),
        measured=lambda: engine.figures(_ALONG).efficiency,
        # The formula is for an endlessly strong shake; this one has 20 g.
        tolerance=1e-3,
        sources=(_SIDEWAYS,),
        setting=dict(asdict(_ALONG)),
    ),
    Case(
        key="least",
        unit="mm",
        expected=_least_mm,
        measured=lambda: engine.figures(_PAGE).least_mm,
        tolerance=1e-9,
        sources=(_START,),
        setting=dict(asdict(_PAGE)),
        derived=True,
    ),
)
