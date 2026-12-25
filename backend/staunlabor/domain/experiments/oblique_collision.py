"""Two pucks on an air table, one of them at rest, and the angle at which they
part: a right angle if they are equally heavy and lose nothing (the page
``rightangle``).

A smooth round puck slides without friction and strikes another at rest, off
centre by a share ``b`` of the two radii together. ``µ = m₂/m₁`` is the struck
puck's mass over the pushed one's, ``e`` the restitution.

**The hit** (:func:`figures`). Smooth pucks push each other only along the line
of their centres, which stands at ``θ``, ``sin θ = b``, to the way in; across it
nothing changes ("the velocities that are tangent to the point of collision do
not change", Wikipedia, "Elastic collision"). Along it momentum is kept and the
speed of parting is ``e`` times that of meeting (Newton's law of restitution,
Wikipedia, "Coefficient of restitution"). So the struck puck leaves along the
line of centres with ``v₂' = (1 + e)/(1 + µ)·v·cos θ``, and the pushed one keeps
``v·sin θ`` across it and ``(1 − e·µ)/(1 + µ)·v·cos θ`` along it. The angle
between the two ways is then ``tan ψ = (1 + µ)·tan θ/(1 − e·µ)`` (derived): 90°
for every offset if ``e·µ = 1``, so for equal pucks without loss.

**Why** (D. G. Alciatore's technical proof TP 3.1, "90° rule"). For equal masses
momentum says ``v = v₁' + v₂'`` as arrows, energy ``v² = v₁'² + v₂'²``; three
arrows for which Pythagoras holds make a right-angled triangle. Its corner lies
on the circle over ``v`` (Thales). For other masses and with loss the corner
lies on another circle, ``D = (1 + e)·µ/(1 + µ)`` of the way in across
(:attr:`RightangleFigures.circle`, derived).

**Weighing by angles** (:func:`weighed`). P. M. S. Blackett (Nobel lecture, 1948)
took the angles of forked tracks from cloud chamber photographs: with ``φ`` the
alpha particle's deflection and ``θ`` the nucleus' angle, ``M/m = sin(2θ + φ)/
sin φ`` if nothing is lost. For nuclei the offset is only a way to set ``θ``: they
repel each other from afar and do not touch, but before and after the balance is
the same.

**What it leaves out.** Friction between the pucks and any spin (``billiards``
and ``cueball`` have it), the air's drag, an edge of the table, and relativity:
near the speed of light equal particles part at less than 90°.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: A puck's radius, and how far the pushed one runs before the hit and would run after it, m. The page's choice.
RADIUS_M = 0.04
RUN_M = 0.4
#: The sliders' ends: the offset over both radii, the masses' ratio, the restitution, the speed.
OFFSETS = (0.0, 0.95)
RATIOS = (0.2, 5.0)
RESTITUTIONS = (0.5, 1.0)
SPEEDS_M_S = (0.2, 1.0)
#: Below this share of its speed the pushed puck counts as standing still: the last bits of the doubles.
STILL = 1e-12
#: How near 90° still is a right angle, degrees: what the page's one decimal shows.
SQUARE_DEG = 0.05


@dataclass(frozen=True)
class Hit:
    """The page's setting: the offset as a share of both radii, ``m₂/m₁``, the restitution and the speed, m/s."""

    offset: float = 0.5
    ratio: float = 1.0
    restitution: float = 1.0
    speed_m_s: float = 0.5

    def __post_init__(self) -> None:
        _within(self.offset, OFFSETS, "the offset, over both radii,")
        _within(self.ratio, RATIOS, "the masses' ratio")
        _within(self.restitution, RESTITUTIONS, "the restitution")
        _within(self.speed_m_s, SPEEDS_M_S, "the speed, m/s,")


@dataclass(frozen=True)
class RightangleFigures:
    """What the page shows of a hit. Angles from the way in, degrees; ``None`` where there is none."""

    #: ``stops``, ``ahead`` and ``back`` for a full hit; else ``right``, ``narrow`` or ``wide``.
    outcome: str
    pushed_deg: float | None
    struck_deg: float
    between_deg: float | None
    pushed_m_s: float
    struck_m_s: float
    #: The energy before, shared out: the pushed puck's, the struck one's, and what the hit has taken.
    pushed_energy: float
    struck_energy: float
    lost_energy: float
    #: The circle on which the triangle of momenta has its corner, over the momentum before.
    circle: float
    #: ``m₂/m₁`` as the angles alone give it, if nothing were lost.
    weighed: float | None


def _within(value: float, ends: tuple[float, float], what: str) -> None:
    if not ends[0] <= value <= ends[1]:
        raise ValueError(f"{what} is {ends[0]:g} to {ends[1]:g}")


def _velocities(hit: Hit) -> tuple[float, float, float, float]:
    """Both velocities after the hit over the speed before: forwards and towards the struck puck's side, in turn."""
    across = hit.offset
    along = math.sqrt(1 - across**2)
    push = (1 + hit.restitution) * along / (1 + hit.ratio)
    return 1 - hit.ratio * push * along, -hit.ratio * push * across, push * along, push * across


def weighed(pushed_deg: float, struck_deg: float) -> float:
    """Blackett's relation: the struck body's mass over the pushed one's, from the two angles of an elastic hit."""
    phi, theta = math.radians(pushed_deg), math.radians(struck_deg)
    return math.sin(phi) / math.sin(2 * theta + phi)


def _outcome(offset: float, forwards: float, between: float | None) -> str:
    if between is None:
        return "stops"
    if offset == 0:
        return "ahead" if forwards > 0 else "back"
    if abs(between - 90) < SQUARE_DEG:
        return "right"
    return "narrow" if between < 90 else "wide"


def figures(hit: Hit) -> RightangleFigures:
    x1, y1, x2, y2 = _velocities(hit)
    first, second = math.hypot(x1, y1), math.hypot(x2, y2)
    pushed = None if first < STILL else abs(math.degrees(math.atan2(y1, x1)))
    struck = math.degrees(math.asin(hit.offset))
    between = None if pushed is None else pushed + struck
    return RightangleFigures(
        outcome=_outcome(hit.offset, x1, between),
        pushed_deg=pushed,
        struck_deg=struck,
        between_deg=between,
        pushed_m_s=first * hit.speed_m_s,
        struck_m_s=second * hit.speed_m_s,
        pushed_energy=first**2,
        struck_energy=hit.ratio * second**2,
        lost_energy=(1 - hit.restitution**2) * hit.ratio / (1 + hit.ratio) * (1 - hit.offset**2),
        circle=(1 + hit.restitution) * hit.ratio / (1 + hit.ratio),
        weighed=None if pushed is None or hit.offset == 0 else weighed(pushed, struck),
    )


def place(hit: Hit, t: float) -> tuple[float, float, float, float]:
    """Where both middles are ``t`` seconds after the hit (before it, ``t < 0``), m from the struck puck's place at
    rest: the pushed one's ``x`` and ``y``, the struck one's; ``x`` along the way in, ``y`` to the struck one's side."""
    x1 = -2 * RADIUS_M * math.sqrt(1 - hit.offset**2)
    y1 = -2 * RADIUS_M * hit.offset
    way = hit.speed_m_s * t
    if t < 0:
        return x1 + way, y1, 0.0, 0.0
    a, b, c, d = _velocities(hit)
    return x1 + a * way, y1 + b * way, c * way, d * way
