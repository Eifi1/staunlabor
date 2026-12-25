"""The mass that stays put (the page ``seismometer``): a weight on a soft spring in a frame that shakes with the floor,
and a pen on the weight that writes on the frame's paper.

**The instrument.** Erhard Wielandt's "simplest physical model for an inertial seismometer", "a mass-and-spring system
with viscous damping" (*New Manual of Seismological Observatory Practice* 2, chapter 5, 2011,
https://doi.org/10.2312/GFZ.NMSOP-2_ch5, § 5.2.7). With ``x`` the floor's way and ``y`` the mass's, both seen from
outside, the paper gets their difference, here ``z = x − y`` (Wielandt has ``y − x``, the same line turned over), and his
equation 5.17 without an outer force is ``z'' + 2hω₀·z' + ω₀²·z = x''``, with ``ω₀ = 2π/T₀`` and ``h`` the damping as a
share of the critical one.

**A steady shaking** (:func:`response`). His equation 5.21 for a floor that swings with ``ω``: ``Z = −ω²X/(ω₀² − ω² +
2jhωω₀)`` up to the sign; its size over the floor's is what the paper shows. The mass's own way, ``Y = X − Z``, and
``ω₀²Z/(ω²X)``, how true the paper is when it is read as the floor's acceleration, follow from it (derived).

**Any shaking** (:func:`advance`). The floor's way is taken as straight lines between samples :data:`STEP_S` apart. On a
straight line the floor does not accelerate, so the mass swings freely against it and the step is exact; at a sample only
the floor's speed jumps, never the mass's. So the state is ``z`` and the mass's own speed ``y'``. The floor either swings
by itself (``wave``) or goes to where a hand wants it (``hand``), no faster than :data:`HAND_MM_S`.

Left out: the paper's edge (:data:`PAPER_MM`: the drawing stops there, the numbers run on), the pen's friction, a real
suspension's turning, tilting and its other five ways to move, the spring's own weight, and electronics: modern
instruments hold the mass with a force and read the force.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Standard gravity, m/s².
G0 = 9.80665
#: The step of the floor's samples, s.
STEP_S = 0.002
#: The fastest a hand or a jerk moves the floor, mm/s.
HAND_MM_S = 100.0
#: The paper's half height, mm: further the pen does not write.
PAPER_MM = 18.0
#: The page's ends: the floor's period and its way to either side, the mass's own period, the damping.
GROUND_S = (0.2, 10.0)
AMPLITUDE_MM = (1.0, 10.0)
OWN_S = (0.5, 10.0)
DAMPING = (0.05, 1.5)
#: The most steps one call takes: ten minutes.
MOST_STEPS = 300_000


@dataclass(frozen=True)
class Setup:
    """A floor and the instrument on it."""

    #: ``wave``: the floor swings by itself; ``hand``: it goes where it is put.
    shake: str = "wave"
    #: T: how long one swing of the floor takes, and how far it goes to either side.
    ground_s: float = 0.5
    amplitude_mm: float = 5.0
    #: T₀ and h: the mass's own period on its spring, and its damping as a share of the critical one.
    own_s: float = 5.0
    damping: float = 0.7

    def __post_init__(self) -> None:
        if self.shake not in ("wave", "hand"):
            raise ValueError("the floor swings by itself or follows a hand")
        for value, (low, high), words in (
            (self.ground_s, GROUND_S, "the floor's period is 0.2 to 10 s"),
            (self.amplitude_mm, AMPLITUDE_MM, "the floor goes 1 to 10 mm to either side"),
            (self.own_s, OWN_S, "the mass's own period is 0.5 to 10 s"),
            (self.damping, DAMPING, "the damping is 0.05 to 1.5"),
        ):
            if not low <= value <= high:
                raise ValueError(words)


@dataclass(frozen=True)
class Moment:
    """Where everything is after ``steps`` steps from rest."""

    steps: int = 0
    #: x and z: the floor's height, and how far it stands above the mass (what the pen writes, turned over).
    floor_mm: float = 0.0
    written_mm: float = 0.0
    #: y': the mass's own speed.
    speed_mm_s: float = 0.0


@dataclass(frozen=True)
class Response:
    """What a steady shaking leaves, each as a share: on the paper, of the mass's own way, both over the floor's way; and
    of the paper read as acceleration, over the floor's acceleration."""

    paper: float
    mass: float
    push: float


@dataclass(frozen=True)
class SeismoFigures:
    #: Once settled: the furthest the pen writes and the mass moves, and the first over the floor's way.
    paper: float
    written_mm: float
    mass_mm: float
    #: The floor's greatest acceleration.
    floor_m_s2: float
    #: How long a string pendulum with the mass's own period would be.
    string_m: float
    #: After a push, each swing over the one before it; naught where the mass creeps back without swinging.
    next_swing: float


def response(ground_s: float, own_s: float, damping: float) -> Response:
    """The settled answer to a floor that swings once in ``ground_s``."""
    r = own_s / ground_s
    below = math.hypot(1 - r * r, 2 * damping * r)
    return Response(paper=r * r / below, mass=math.hypot(1, 2 * damping * r) / below, push=1 / below)


def figures(setup: Setup) -> SeismoFigures:
    """The page's numbers for the floor's steady swing."""
    settled = response(setup.ground_s, setup.own_s, setup.damping)
    omega, h = 2 * math.pi / setup.ground_s, setup.damping
    return SeismoFigures(
        paper=settled.paper,
        written_mm=setup.amplitude_mm * settled.paper,
        mass_mm=setup.amplitude_mm * settled.mass,
        floor_m_s2=omega * omega * setup.amplitude_mm / 1000,
        string_m=G0 * (setup.own_s / (2 * math.pi)) ** 2,
        next_swing=math.exp(-math.pi * h / math.sqrt(1 - h * h)) if h < 1 else 0.0,
    )


def _free(setup: Setup) -> tuple[float, float, float, float]:
    """One step of the mass swinging freely against the floor: the new way and speed from the old."""
    omega, h = 2 * math.pi / setup.own_s, setup.damping
    decay = math.exp(-h * omega * STEP_S)
    root = omega * math.sqrt(abs(1 - h * h))
    turn = root * STEP_S
    if turn < 1e-9:
        even, odd = 1.0, STEP_S
    elif h < 1:
        even, odd = math.cos(turn), math.sin(turn) / root
    else:
        even, odd = math.cosh(turn), math.sinh(turn) / root
    pull = h * omega * odd
    return decay * (even + pull), decay * odd, -decay * omega * omega * odd, decay * (even - pull)


def advance(setup: Setup, now: Moment, steps: int, target_mm: float = 0.0) -> Moment:
    """``steps`` steps on: the floor in its swing, or on its way to ``target_mm`` where a hand holds it."""
    if isinstance(steps, bool) or not isinstance(steps, int) or not 0 <= steps <= MOST_STEPS:
        raise ValueError("the clock goes on by naught to 300000 whole steps")
    if not abs(target_mm) <= AMPLITUDE_MM[1]:
        raise ValueError("a hand moves the floor by at most 10 mm")
    way_way, way_speed, speed_way, speed_speed = _free(setup)
    most = HAND_MM_S * STEP_S
    x, z, u = now.floor_mm, now.written_mm, now.speed_mm_s
    for k in range(now.steps + 1, now.steps + steps + 1):
        if setup.shake == "wave":
            further = setup.amplitude_mm * math.sin(2 * math.pi * k * STEP_S / setup.ground_s)
        else:
            further = x + min(most, max(-most, target_mm - x))
        speed = (further - x) / STEP_S
        apart = speed - u
        z, apart = way_way * z + way_speed * apart, speed_way * z + speed_speed * apart
        x, u = further, speed - apart
    return Moment(now.steps + steps, x, z, u)
