"""Speeding up or climbing? (the page ``falseclimb``): what the inner ear makes of an
aircraft that speeds up in the dark, and why its nose then seems to rise.

The otoliths, small stones on hairs in the inner ear, are dragged by gravity as the head
tilts and left behind as it speeds up. They feel one pull, gravity and inertia together,
and the brain, with nothing to see, takes its direction for "down".

**The pull** (:func:`vector_deg`, :func:`figures`). With ``a`` along the nose and the nose
``θ`` over the horizon, the pull has ``a + g·sin θ`` along the cabin, to the rear, and
``g·cos θ`` across it, to the floor. The nose seems to stand at
``ψ = atan2(a + g·sin θ, g·cos θ)``, which is ``θ + atan2(a·cos θ, g + a·sin θ)``: the
sum "leans back by atan(a/g)" in level flight (K. K. H. Ng, "Speeding up feels like
climbing", Hong Kong Polytechnic University, a teaching module). Its strength is
``√(g² + a² + 2·a·g·sin θ)``. The brain's side, "about equal to the tilt of the GIA vector"
on average with a spread of about 8 degrees, is from the centrifuge study Groen and others
report ("Objective Evaluation of the Somatogravic Illusion from Flight Data of an Airplane
Accident", Safety 2022, 8, 85); other studies found less than the whole tilt.

**The delay** (:func:`lean_at_deg`). The lean ``λ`` felt on top of the true pitch follows
the pull's ``λ∞ = ψ − θ`` as ``dλ/dt = (λ∞ − λ)/τ``, the module's equation, with ``τ`` "on
the order of two seconds" (Correia Grácio and others, "The time constant of the somatogravic
illusion", Exp. Brain Res. 2013; measured sideways). Solved in closed form: it builds up while
the push lasts and fades after it.

**The same push** (derived here). ``a + g·sin θ`` is what thrust less drag gives per
kilogram, whether it climbs or speeds up. So a steady climb at ``sin θ = f/g``, level flight
speeding up with ``f`` and a dive speeding up with ``f + g·sin|θ|`` feel nearly alike.

**What it leaves out.** The semicircular canals, which feel the nose turn; the pressure of
the seat and what the pilot knows; a curved path, whose push up or down changes the weight
(as a pilot noses over, weight falls and the pull tips back further still); the angle between
the nose and the way flown; the spread between people. With the horizon in sight the page
lets the eyes decide outright.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

from staunlabor.domain.experiments.constants import G

#: A flight study with blindfolded subjects (Clark and Graybiel 1949, as Groen and others report
#: it): tilt was reported above 0.2 m/s², by all from 1.1 m/s² speeding up and 1.7 slowing down.
NOTICED_MS2 = 0.2
ALL_FASTER_MS2 = 1.1
ALL_SLOWER_MS2 = -1.7
#: The false lean counts as faded once it is under one degree: the page's own line.
FADED_DEG = 1.0


@dataclass(frozen=True)
class Flight:
    #: a: along the nose, negative as the aircraft slows down.
    accel_ms2: float = 2.0
    #: θ: the nose over the horizon.
    pitch_deg: float = 0.0
    #: How long the push lasts.
    push_s: float = 10.0
    #: τ: the feeling's delay.
    tau_s: float = 2.0
    #: What there is to see: "none" or "horizon".
    view: str = "none"

    def __post_init__(self) -> None:
        if not (math.isfinite(self.accel_ms2) and -20 <= self.accel_ms2 <= 45):
            raise ValueError("the aircraft speeds up by -20 to 45 m/s²")
        if not (math.isfinite(self.pitch_deg) and -45 <= self.pitch_deg <= 45):
            raise ValueError("the nose stands within 45 degrees of the horizon")
        if not (math.isfinite(self.push_s) and 0.5 <= self.push_s <= 60):
            raise ValueError("the push lasts 0.5 to 60 s")
        if not (math.isfinite(self.tau_s) and 0.1 <= self.tau_s <= 30):
            raise ValueError("the feeling's delay is 0.1 to 30 s")
        if self.view not in ("none", "horizon"):
            raise ValueError("there is the horizon to see, or none")


def surplus_ms2(flight: Flight) -> float:
    """``a + g·sin θ``: what thrust less drag gives each kilogram, to climb or to speed up."""
    return flight.accel_ms2 + G * math.sin(math.radians(flight.pitch_deg))


def vector_deg(surplus: float, pitch_deg: float) -> float:
    """``ψ``: where the nose seems to stand by the pull alone, the push ``surplus`` along the
    cabin and the nose really at ``pitch_deg``, the path straight."""
    return math.degrees(math.atan2(surplus, G * math.cos(math.radians(pitch_deg))))


def lean_at_deg(flight: Flight, t: float) -> float:
    """``λ``: the lean felt on top of the true pitch, ``t`` seconds after the push set in."""
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("the time runs from the start of the push")
    if flight.view == "horizon":
        return 0.0
    whole = vector_deg(surplus_ms2(flight), flight.pitch_deg) - flight.pitch_deg
    built = whole * -math.expm1(-min(t, flight.push_s) / flight.tau_s)
    return built * math.exp(-max(0.0, t - flight.push_s) / flight.tau_s)


@dataclass(frozen=True)
class FalseclimbFigures:
    #: Where the pull points, as a pitch of the nose, and its strength in g.
    vector_deg: float
    strength_g: float
    #: What thrust less drag gives, and the steady climb it would keep up; none past upright.
    surplus_ms2: float
    climb_deg: float | None
    #: The nose as it feels when the push ends.
    felt_end_deg: float
    #: How long after the push the false lean is under one degree.
    fades_s: float
    gained_ms: float
    #: Who reported a tilt at such a push in the flight study: "none", "some" or "all".
    noticed: str


def figures(flight: Flight) -> FalseclimbFigures:
    """The page's numbers for one flight."""
    a, surplus = flight.accel_ms2, surplus_ms2(flight)
    lean = lean_at_deg(flight, flight.push_s)
    across = G * math.cos(math.radians(flight.pitch_deg))
    everyone = a >= ALL_FASTER_MS2 or a <= ALL_SLOWER_MS2
    return FalseclimbFigures(
        vector_deg=vector_deg(surplus, flight.pitch_deg),
        strength_g=math.hypot(surplus, across) / G,
        surplus_ms2=surplus,
        climb_deg=math.degrees(math.asin(surplus / G)) if abs(surplus) <= G else None,
        felt_end_deg=flight.pitch_deg + lean,
        fades_s=flight.tau_s * math.log(max(1.0, abs(lean) / FADED_DEG)),
        gained_ms=a * flight.push_s,
        noticed="all" if everyone else "some" if abs(a) > NOTICED_MS2 else "none",
    )
