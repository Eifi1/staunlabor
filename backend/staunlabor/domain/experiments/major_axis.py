"""The satellite that lay down (the page ``explorer``): a slender body spinning about its length loses a little
energy inside, keeps its angular momentum, and ends up turning end over end.

Explorer I, launched on 31 January 1958, was to spin about its long axis. Peter Likins ("Effects of Energy
Dissipation on the Free Body Motions of Spacecraft", JPL Technical Report 32-860, 1966, Appendix A) records what
happened: injected at about eleven turns a second, its axis was seen precessing on a cone of about 60° half angle
within the period of an orbit, about 90 minutes; its flexible whip antennas dissipated energy, and it ended up
"tumbling" about an axis across its length, about which it had about 75 times the moment of inertia. James Van
Allen's laboratory journal of 6 March 1958 has the tumble's period, 7 seconds.

**The body** (:func:`ratio`). A solid cylinder with moments of inertia ``I_a`` about its length and ``I_t`` across it
(English Wikipedia, "List of moments of inertia": ``½mr²`` and ``m(3r² + h²)/12``), so ``λ = I_t/I_a = ½ + ⅔·(h/d)²``.
Only the ratio counts. Explorer I was no solid cylinder: the page takes the cylinder that has its reported ratio.

**The energy** (:func:`energy_share`). With the angular momentum ``L`` kept and the length tilted by ``θ`` from it,
``E = ½L²·(cos²θ/I_a + sin²θ/I_t)``, which is Likins' equation (8) solved for the energy. The least energy for a given
``L`` is the turning about the axis with the greatest moment of inertia.

**The drift** (:func:`tilt_deg`). Bloch, Krishnaprasad, Marsden and Ratiu ("The Euler-Poincaré equations and double
bracket dissipation", *Commun. Math. Phys.* 175, 1, 1996, eq. 2.2) add to Euler's equations the simplest term that
takes energy and leaves the angular momentum's length alone, ``Ṁ = M × Ω + α·M × (M × Ω)``. For a body as stiff to
turn about every axis across its length, that gives ``θ̇ = k·sin θ·cos θ``, so ``tan θ = tan θ₀·e^{kt}`` exactly, with
``k = (ln 2/T)·(1 − 1/λ)``; ``T`` is the time in which a small tilt doubles in a very slender body. The exponential
growth of a small angle is also what Likins reports of the analysis of Explorer I. A body flatter than ``λ = 1`` has ``k < 0`` and
rights itself.

**The turning.** Seen from space the length goes round ``L`` at ``f/λ`` turns a second at every tilt (``L/I_t``), ``f``
being the spin the body has when it turns about its length; lying across, that is its whole turning.

**What is assumed.** The tilt at the start (1°), which no source gives, and the leak ``T`` = 13.4 min, chosen so that the
page's satellite is at 60° after 90 minutes. The leak is taken as constant. It is not: Explorer III, without the
whips, went from less than 10° to twice that in about a day and took a full week to 60°; with a leak fitted to the
first day this model needs 3.3 days.

**What it leaves out.** How the whips bend, and their resonance; torques from outside (air, magnetic field, gravity),
which turned the later Explorers' angular momentum by up to 10° a day; bodies with three different moments, whose way
leads past the middle axis (the page ``racket``); the heat's way out.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Fate = Literal["lies", "stands", "even"]

#: The bounds: length over width, turns a second, degrees, minutes to double, minutes run.
SLENDER = (0.1, 12.0)
SPIN_HZ = (1.0, 20.0)
TILT_DEG = (0.1, 80.0)
DOUBLES_MIN = (2.0, 3000.0)
#: The longest run, thirty days.
MOST_MIN = 43_200.0
#: Moments this close to equal count as equal: the body hardly tips either way.
EVEN = 0.005
#: The cone Explorer I was seen on.
SEEN_DEG = 60.0
#: A run ends where the length has all but lain down, or where the tilt is a tenth of the first.
LAIN_DEG = 89.0
RIGHTED = 0.1


@dataclass(frozen=True)
class Setup:
    #: The solid cylinder's length over its width.
    slender: float = 10.57
    #: f: turns a second about the length, upright.
    spin_hz: float = 11.0
    #: θ₀: the length's tilt from the angular momentum at the start.
    tilt_deg: float = 1.0
    #: T: a small tilt doubles in this time, minutes, in a very slender body.
    doubles_min: float = 13.4
    #: How long after the start, minutes.
    minutes: float = 0.0

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.slender, SLENDER, "the body is 0.1 to 12 times as long as wide"),
            (self.spin_hz, SPIN_HZ, "the body spins 1 to 20 turns a second"),
            (self.tilt_deg, TILT_DEG, "the tilt at the start is 0.1 to 80°"),
            (self.doubles_min, DOUBLES_MIN, "a small tilt doubles in 2 to 3000 minutes"),
            (self.minutes, (0.0, MOST_MIN), "the run lasts 0 to 43200 minutes"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)


@dataclass(frozen=True)
class ExplorerFigures:
    #: λ = I_t/I_a.
    ratio: float
    fate: Fate
    #: θ now.
    tilt_deg: float
    #: The energy now, as a share of the start's.
    energy_left: float
    #: The energy at the end, as a share of the start's.
    energy_end: float
    #: The time of the length's one turn round the angular momentum.
    round_s: float
    #: Minutes to a tilt of 60°; none where the body starts beyond it or does not lie down.
    seen_min: float | None
    #: How long the page's run lasts, minutes.
    span_min: float


def ratio(slender: float) -> float:
    """``λ = ½ + ⅔·(h/d)²``: a solid cylinder's moment across its length over the one about it."""
    return 0.5 + 2 * slender * slender / 3


def energy_share(ratio: float, tilt_deg: float) -> float:
    """``cos²θ + sin²θ/λ``: the energy over the one of turning about the length with the same angular momentum."""
    tilt = math.radians(tilt_deg)
    return math.cos(tilt) ** 2 + math.sin(tilt) ** 2 / ratio


def pace_per_min(s: Setup) -> float:
    """``k = (ln 2/T)·(1 − 1/λ)``: how fast ``ln tan θ`` grows; below naught the body rights itself."""
    return math.log(2) / s.doubles_min * (1 - 1 / ratio(s.slender))


def tilt_deg(s: Setup, minutes: float) -> float:
    """``tan θ = tan θ₀·e^{kt}``, written so that neither end overflows."""
    grown = pace_per_min(s) * minutes
    first = math.radians(s.tilt_deg)
    across = math.sin(first) * math.exp(min(grown, 0.0))
    along = math.cos(first) * math.exp(min(-grown, 0.0))
    return math.degrees(math.atan2(across, along))


def _minutes_to(s: Setup, tilt: float) -> float:
    """The time from the first tilt to ``tilt``, for a body on its way there."""
    return math.log(math.tan(math.radians(tilt)) / math.tan(math.radians(s.tilt_deg))) / pace_per_min(s)


def fate(s: Setup) -> Fate:
    """Whether the body lies down, rights itself, or has moments too alike to do either soon."""
    lam = ratio(s.slender)
    return "even" if abs(lam - 1) < EVEN else "lies" if lam > 1 else "stands"


def figures(s: Setup) -> ExplorerFigures:
    """The page's numbers, ``s.minutes`` after the start."""
    lam, end = ratio(s.slender), fate(s)
    now = tilt_deg(s, s.minutes)
    first = energy_share(lam, s.tilt_deg)
    if end == "even":
        span = MOST_MIN
    else:
        span = min(MOST_MIN, _minutes_to(s, LAIN_DEG if end == "lies" else RIGHTED * s.tilt_deg))
    return ExplorerFigures(
        ratio=lam,
        fate=end,
        tilt_deg=now,
        energy_left=energy_share(lam, now) / first,
        energy_end=min(1.0, 1 / lam) / first,
        round_s=lam / s.spin_hz,
        seen_min=_minutes_to(s, SEEN_DEG) if end == "lies" and s.tilt_deg < SEEN_DEG else None,
        span_min=span,
    )
