"""The stem that finds its way up (the page ``upwardstem``): a potted plant laid on its side bends until its tip points up again.

A stem is a line that bends; ``A(s, t)`` is its angle to the vertical, ``s`` along it from the pot, and its bend is ``C = ∂A/∂s``. Every
piece feels its own angle and grows faster on the lower side, by the sine of the angle (Sachs' sine law), and feels its own bend and
grows straight again: ``∂C/∂t = −β·sin A − γ·C``. That is the model of Bastien, Bohr, Moulia and Douady ("Unifying model of shoot
gravitropism reveals proprioception as a central feature of posture control in plants", PNAS 110, 755, 2013), who write the sine
law (their eq. 2) and then calculate with ``sin A ≈ A``; the sine is kept here, as Chauvet and others found it from 0° to 180°
(Scientific Reports 6, 35431, 2016). The pot holds the lower end at the angle it was laid at.

**What decides** is one number, their bending number ``B = β·L/γ``: under about 2.8 the tip never gets to the vertical, above it the
tip goes past, from about 3.9 on the stem is an S for a while. Without straightening (``γ = 0``) it never comes to rest. At rest
``dA/ds = −(β/γ)·sin A``, so ``tan(A/2) = tan(A₀/2)·e^(−B)`` at the tip (:func:`figures`), which for small angles is their
``A₀·e^(−B)``.

**The disc** is a clinostat: turned once a minute, down is on every side in turn. Averaged over a turn the sine is naught, and only the
straightening is left. The turning itself is not stepped; what it leaves out, a trembling of at most ``2·β·L/ω``, is a figure.

**Stepped** by Runge and Kutta, :data:`STEP_H` at a time, on :data:`PIECES` pieces. **Assumed**: how strongly the stem feels gravity
(:data:`FEEL_CM_H`, so that a stem of 5 cm turns within hours), the page's start. **Left out**: that the stem grows longer
meanwhile, the half hour or so before a real stem begins to bend, light, the stem's weight, and how the plant feels its own bend.
"""

from __future__ import annotations

import itertools
import math
from dataclasses import dataclass
from typing import Literal

Pot = Literal["still", "disc"]

POTS: tuple[Pot, ...] = ("still", "disc")
#: How strongly a piece of the stem answers its angle: bend, radians a cm, gained in an hour lying level.
FEEL_CM_H = 0.2
#: What the sliders reach: the pot's angle to the upright, degrees, the length that can bend, cm, the straightening, 1/h.
TILT_DEG = (5.0, 175.0)
LENGTH_CM = (2.0, 10.0)
STRAIGHTEN_H = (0.0, 2.0)
#: After how many hours the pot can be put on the disc.
DISC_H = (0.0, 12.0)
#: How long the stem is watched, h, and the step.
DAY_H = 24.0
STEP_H = 0.05
STEPS = 480
PIECES = 100
#: From here on the page calls the tip upright, degrees.
NEAR_DEG = 5.0
#: How often the disc turns in an hour.
TURNS_H = 60.0


@dataclass(frozen=True)
class Setup:
    """The angle the pot is laid at, degrees from upright, the length that can bend, cm, how fast a bend straightens, 1/h, and whether
    the pot stays or is put on the turning disc, after how many hours."""

    tilt_deg: float = 90.0
    length_cm: float = 5.0
    straighten_h: float = 0.3
    pot: Pot = "still"
    disc_h: float = 2.0

    def __post_init__(self) -> None:
        if self.pot not in POTS:
            raise ValueError("the pot is one of " + ", ".join(POTS))
        ranges = {"tilt_deg": TILT_DEG, "length_cm": LENGTH_CM, "straighten_h": STRAIGHTEN_H, "disc_h": DISC_H}
        for name, (low, high) in ranges.items():
            # Written so that not-a-number is refused too.
            if not low <= getattr(self, name) <= high:
                raise ValueError(f"{name} must be {low:g} to {high:g}")
        if (2 * self.disc_h) % 1:
            raise ValueError("disc_h must be whole or half hours")


@dataclass(frozen=True)
class Figures:
    #: The bending number; none without straightening, where it has no end.
    bending: float | None
    #: How fast the tip turns at first, degrees an hour.
    start_deg_h: float
    #: When the tip is first within ``NEAR_DEG`` of the vertical, and when it first is vertical, h; none if not within the day.
    near_h: float | None
    vertical_h: float | None
    #: The furthest the tip goes past the vertical, degrees.
    over_deg: float
    #: At most so many places below the tip stand vertical at once: 1 for a C, 2 for an S.
    places: int
    #: The tip's angle once the stem has come to rest with the pot left lying, degrees; none without straightening.
    rest_deg: float | None
    #: The bend from the pot to the tip when the pot is put on the disc, and at the end of the day, degrees.
    put_deg: float
    day_deg: float
    #: The most the disc's turning can make the tip tremble, degrees.
    tremble_deg: float


def _angles(tilt: float, bends: list[float]) -> list[float]:
    """The angles along the stem, radians, from the bend at each place (a stem length's worth), summed from the pot by trapezia."""
    out = [tilt]
    for before, after in itertools.pairwise(bends):
        out.append(out[-1] + (before + after) / (2 * PIECES))
    return out


def run(setup: Setup) -> list[list[float]]:
    """The day in steps: the stem's angle to the vertical, radians, from the pot to the tip. On the disc: to the direction that was up
    when the pot was put on it."""
    tilt = math.radians(setup.tilt_deg)
    straighten = setup.straighten_h
    pull = FEEL_CM_H * setup.length_cm
    bends = [0.0] * (PIECES + 1)
    rows = [_angles(tilt, bends)]

    def change(now: list[float], feels: float) -> list[float]:
        if feels == 0:
            return [-straighten * bend for bend in now]
        return [
            -feels * math.sin(angle) - straighten * bend for angle, bend in zip(_angles(tilt, now), now, strict=True)
        ]

    def ahead(slope: list[float], by: float) -> list[float]:
        return [bend + by * s for bend, s in zip(bends, slope, strict=True)]

    # The step at which the pot goes on the disc.
    put = round(setup.disc_h / STEP_H) if setup.pot == "disc" else STEPS
    for step in range(STEPS):
        feels = pull if step < put else 0.0
        a = change(bends, feels)
        b = change(ahead(a, STEP_H / 2), feels)
        c = change(ahead(b, STEP_H / 2), feels)
        d = change(ahead(c, STEP_H), feels)
        bends = [
            bend + STEP_H / 6 * (p + 2 * q + 2 * r + s) for bend, p, q, r, s in zip(bends, a, b, c, d, strict=True)
        ]
        rows.append(_angles(tilt, bends))
    return rows


def stem_at(rows: list[list[float]], hour: float) -> list[float]:
    """The stem's angles at any moment of the day, radians, straight between two steps."""
    if not 0 <= hour <= DAY_H:
        raise ValueError(f"the hour must be 0 to {DAY_H:g}")
    at = hour / STEP_H
    k = min(STEPS - 1, math.floor(at))
    return [before + (at - k) * (after - before) for before, after in zip(rows[k], rows[k + 1], strict=True)]


def _first_down(tips: list[float], to: float) -> float | None:
    """When the tip first comes down to the angle ``to``, h."""
    if tips[0] <= to:
        return 0.0
    for k in range(STEPS):
        if tips[k + 1] <= to:
            return STEP_H * (k + (tips[k] - to) / (tips[k] - tips[k + 1]))
    return None


def _places(row: list[float]) -> int:
    """At how many places below the tip the stem stands vertical."""
    return sum(1 for before, after in itertools.pairwise(row) if (before > 0) != (after > 0))


def figures(setup: Setup, rows: list[list[float]]) -> Figures:
    """The page's numbers, from the day's :func:`run`."""
    tilt = math.radians(setup.tilt_deg)
    pull = FEEL_CM_H * setup.length_cm
    bending = pull / setup.straighten_h if setup.straighten_h > 0 else None
    tips = [row[-1] for row in rows]
    put = stem_at(rows, setup.disc_h)[-1]
    return Figures(
        bending=bending,
        start_deg_h=math.degrees(pull * math.sin(tilt)),
        near_h=_first_down(tips, math.radians(NEAR_DEG)),
        vertical_h=_first_down(tips, 0.0),
        over_deg=math.degrees(max(0.0, -min(tips))),
        places=max(_places(row) for row in rows),
        rest_deg=None if bending is None else math.degrees(2 * math.atan(math.tan(tilt / 2) * math.exp(-bending))),
        put_deg=math.degrees(tilt - put),
        day_deg=math.degrees(tilt - tips[-1]),
        tremble_deg=math.degrees(2 * pull / (2 * math.pi * TURNS_H)),
    )
