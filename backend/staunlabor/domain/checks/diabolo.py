"""The diabolo stays level, checked: how fast a string off the middle turns it, by the usual formula for precession, against
the stepped motion; which way a stick drawn back or pushed forward tilts it and which way a string nearer the player
turns it, from a textbook on spinning tops of 1909 and a university's lesson for beginners; the one shape that has no axis of its own (all sourced);
the least spin that holds it up (derived)."""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import diabolo_spin as engine

_BOOK = "https://archive.org/details/elementarytreatm00crabiala"
_CITE = "Harold Crabtree, “An Elementary Treatment of the Theory of Spinning Tops and Gyroscopic Motion” (1909)"
_RATE = Source(
    cite="Wikipedia, “Precession”, § Torque-induced, Classical (Newtonian)",
    url="https://en.wikipedia.org/wiki/Precession",
    quote="Under these circumstances the angular velocity of precession is given by: ωp = mgr/(Is·ωs)",
)
_PULL = Source(
    cite=f"{_CITE}, art. 42",
    url=_BOOK,
    quote="Let us suppose that the Diabolo is being spun right-handed … when the end farther away from the performer begins to "
    "dip down, and the nearer end to rise. To get the spool again horizontal it is necessary for the performer to pull back "
    "his right hand",
)
_PUSH = Source(
    cite="University of Oregon, EDST 440 PEDL, “Diabolo”",
    url="https://pedl.uoregon.edu/?p=972",
    quote="If the diabolo’s near cup is tilted down toward you, put your right stick forward.",
)
_ROUND = Source(
    cite=f"{_CITE}, art. 42",
    url=_BOOK,
    quote="Let us now suppose that it is required to make the Diabolo turn round to the right of the performer … this torque can "
    "be applied in the right “sense” by the performer dragging the spool slightly towards him, or (without moving the spool) "
    "by changing the point of support so as to make it slightly nearer to himself.",
)
_SPHERE = Source(
    cite=f"{_CITE}, art. 132",
    url=_BOOK,
    quote="A heavy conical sheet projecting equally on either side of the vertex whose semi-vertical angle is equal to tan⁻¹√2 "
    "(Fig. 71), has the dynamical properties of a sphere",
)
_SIZES = Source(
    cite="F. von Drigalski et al., “An analytical diabolo model for robotic learning and control”, table I",
    url="https://arxiv.org/abs/2011.09068",
    quote="Characteristics of the diabolos in the dataset.",
)
_AXLE = Source(
    cite="D. Jia, “The Aerodynamics of a Diabolo” (2021), figure 1",
    url="https://engrxiv.org/preprint/view/1896",
    quote="narrow section diameter: 0.95cm",
)

_FAST = engine.Play(spin_rpm=2000.0)
_HIGH = engine.Play(off_mm=0.0, back_cm=20.0, tilt_deg=12.0)
_LOW = engine.Play(off_mm=0.0, back_cm=-20.0, tilt_deg=-12.0)
_NEARER = engine.Play()
#: The big spool: half of 127 mm and half of 143 mm, m.
_R, _H = 0.0635, 0.0715


def _turned_deg_s() -> float:
    """The stepped motion's own rate, over ten seconds after the string has found its place."""
    early = engine.step(_FAST, engine.start(_FAST), 2.0)
    late = engine.step(_FAST, early, 10.0)
    return math.degrees(late.turn - early.turn) / 10


def _sign(change: Callable[[engine.Motion], float], play: engine.Play) -> float:
    """Which way ``change`` has gone after a second."""
    begun = engine.start(play)
    return math.copysign(1.0, change(engine.step(play, begun, 1.0)) - change(begun))


def _evenness() -> float:
    about, athwart = engine.inertias(math.sqrt(2) * _H, _H)
    return about / athwart


CASES: tuple[Case, ...] = (
    Case(
        key="turn",
        unit="°/s",
        # The weight 2 mm off the middle over C·ω, at 2000 turns a minute; the mass cancels.
        expected=lambda: math.degrees(9.80665 * 0.002 / (0.5 * _R**2 * 2000 * math.pi / 30)),
        measured=_turned_deg_s,
        # The rate holds for a slow turning; the motion is stepped in full and still nods a little.
        tolerance=0.005,
        sources=(_RATE, _SIZES),
        setting=dict(asdict(_FAST)),
    ),
    Case(
        key="pull",
        unit="",
        expected=lambda: -1.0,
        measured=lambda: _sign(lambda motion: motion.tilt, _HIGH),
        tolerance=1e-9,
        sources=(_PULL,),
        setting=dict(asdict(_HIGH)),
    ),
    Case(
        key="push",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: _sign(lambda motion: motion.tilt, _LOW),
        tolerance=1e-9,
        sources=(_PUSH,),
        setting=dict(asdict(_LOW)),
    ),
    Case(
        key="nearer",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: _sign(lambda motion: motion.turn, _NEARER),
        tolerance=1e-9,
        sources=(_ROUND,),
        setting=dict(asdict(_NEARER)),
    ),
    Case(
        key="sphere",
        unit="",
        expected=lambda: 1.0,
        measured=_evenness,
        tolerance=1e-9,
        sources=(_SPHERE,),
        setting=dict(asdict(engine.Play())),
    ),
    Case(
        key="least",
        unit="1/min",
        # A·(C·ω/A)² = g·a, turned round; for each kilogram.
        expected=lambda: math.sqrt((_R**2 / 4 + _H**2 / 2) * 9.80665 * 0.00475) / (_R**2 / 2) * 30 / math.pi,
        measured=lambda: engine.figures(engine.Play()).least_rpm,
        tolerance=1e-9,
        sources=(_RATE, _SIZES, _AXLE),
        setting=dict(asdict(engine.Play(spin_rpm=70.0, off_mm=0.0))),
        derived=True,
    ),
)
