"""The hand through the board (the page ``karate``): how fast a hand must be to break a pine board, and what a push from behind
adds to it.

A board lies on two supports, its grain along them, and the edge of a hand comes down on its middle. The board bends like a
spring until it cracks underneath. The question of the page is where the energy for that comes from: from the speed the hand
has as it arrives, hardly from the arm that goes on pushing, for the board gives way by five millimetres only.

**The board** (:func:`figures`). A beam on two supports, pressed in its middle: the stress at its underside is
``σ = 3·F·L/(2·b·d²)`` (Wikipedia, "Flexural strength"), its bend ``δ = F·L³/(48·E·I)`` with ``I = b·d³/12`` (Wikipedia,
"Deflection (engineering)"). It breaks at ``F = 2·σ·b·d²/(3·L)``, bent by ``D = σ·L²/(6·E·d)``, and has then stored
``U = F·D/2``. Strength and stiffness are taken from T. Ackland and C. Paterson, "Destruction properties of grading materials
used in the martial arts" (XXIV ISBS Symposium 2006): radiata pine boards of 290 × 290 × 19 mm on supports 15 mm in from the
edges, pressed slowly until they broke. **Read off their figure 3** by eye: a board of wide grain broke at 1.0 kN and 4.9 mm, one
of narrow grain at 2.0 kN and 7.5 mm, both on a straight line up to the break. **That figure's title and labels say that both
were pressed at the edge.** The wide board's curve fits only the one trial at the centre in table 1 (0.977 kN): three at the edge
with a mean of 1.319 and a range of 0.342 kN cannot have one below 1.09 kN. So it is taken as pressed in the middle; the narrow
board was pressed at the edge by its label, and the model treats it as the middle too. The board turned the wrong way, its grain from
support to support, broke at 10.403 kN (table 1, one trial); for that one no bend is given, so its stiffness is the *Wood
Handbook*'s 10.2 GPa for dry radiata pine (table 5-5a), as is the density of 480 kg/m³ (chapter 2).

**The hand's 0.58 kg** is assumed. It comes from a homework problem quoted in a Physics Forums thread ("Why use 0.028 m instead of
0.050 m for board chop distance", 931264: "his hand, whose mass may be taken as 580 g"), not from a measurement.

**The blow.** The hand, ``m``, takes the board's middle along: a perfectly inelastic knock with the mass the bending board has
there, 17/35 of the piece between the supports (the kinetic energy of a beam that moves in its slow bent shape, Rayleigh's
way; derived). The momentum stays, the energy falls to the share ``m/(m + M)``. From then on both swing on the board's spring
while a steady push ``P`` goes on: ``(m + M)·x″ = P − k·x``, solved exactly. The board breaks if the furthest point reaches
``D``, which is ``½·m·v²·m/(m + M) + P·D ≥ U``.

**What it leaves out.** The hand is one stiff lump: a real one gives way and takes energy up, so a real blow needs more. Feld,
McNair and Wilk ("The physics of karate", Scientific American, April 1979; read only as JSTOR Daily quotes it, the article and
the authors' paper of 1983 were not) got 6.1 m/s for their wood. The knock itself is instant here; how hard it is on the skin and
bones is not worked out. The board's overhang, its weight, its shear, a grip that gives way, wood that is stronger
against a quick blow. The scatter of real boards: the two trios of the study spread by a quarter and a third. After the break
the hand simply coasts.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

Grain = Literal["wide", "narrow", "along"]

#: The boards of the study: width (along the grain), the span between the supports, the thickness, m.
WIDTH_M = 0.29
TEST_SPAN_M = 0.26
TEST_THICK_M = 0.019
#: Dry radiata pine, kg/m³ (Wood Handbook, chapter 2).
DENSITY_KG_M3 = 480.0
#: The share of a beam's mass that moves with its middle, in the bent shape of a load there.
MOVING = 17 / 35

#: The sliders' ends: the span, cm, the thickness, mm, the hand's mass, kg, its speed, m/s, the push, N.
SPAN_CM = (15.0, 40.0)
THICK_MM = (10.0, 30.0)
HAND_KG = (0.3, 1.5)
SPEED_M_S = (0.0, 14.0)
PUSH_N = (0.0, 1000.0)

#: The drawing's time: the hand is shown from this far above the board and to this far beyond the break, for at most so long.
LEAD_MM = 10.0
LEAD_MS = 4.0


@dataclass(frozen=True)
class Wood:
    #: The stress at the underside at which it breaks, and how stiff it is, Pa.
    strength_pa: float
    modulus_pa: float


def _strength_pa(force_n: float) -> float:
    """``σ = 3·F·L/(2·b·d²)`` of the study's board broken by ``force_n``."""
    return 3 * force_n * TEST_SPAN_M / (2 * WIDTH_M * TEST_THICK_M**2)


def _modulus_pa(force_n: float, bend_m: float) -> float:
    """``E = F·L³/(4·b·d³·δ)`` of the study's board bent by ``bend_m`` at ``force_n``."""
    return force_n * TEST_SPAN_M**3 / (4 * WIDTH_M * TEST_THICK_M**3 * bend_m)


#: The boards: across the grain with wide and with narrow year rings, and turned the wrong way.
WOODS: dict[Grain, Wood] = {
    "wide": Wood(_strength_pa(1000.0), _modulus_pa(1000.0, 0.0049)),
    "narrow": Wood(_strength_pa(2000.0), _modulus_pa(2000.0, 0.0075)),
    "along": Wood(_strength_pa(10_403.0), 10.2e9),
}


def _within(value: float, ends: tuple[float, float]) -> bool:
    return math.isfinite(value) and ends[0] <= value <= ends[1]


@dataclass(frozen=True)
class Blow:
    """A board and the hand that comes down on it."""

    grain: Grain = "wide"
    #: L: between the supports; d: the board's thickness.
    span_cm: float = 26.0
    thick_mm: float = 19.0
    #: m and v: the hand as it arrives; P: how hard the arm goes on pushing.
    hand_kg: float = 0.58
    speed_m_s: float = 3.0
    push_n: float = 0.0

    def __post_init__(self) -> None:
        if self.grain not in WOODS:
            raise ValueError("the board is wide, narrow or along")
        if not _within(self.span_cm, SPAN_CM):
            raise ValueError("the supports stand 15 to 40 cm apart")
        if not _within(self.thick_mm, THICK_MM):
            raise ValueError("the board is 10 to 30 mm thick")
        if not _within(self.hand_kg, HAND_KG):
            raise ValueError("the hand has 0.3 to 1.5 kg")
        if not _within(self.speed_m_s, SPEED_M_S):
            raise ValueError("the hand arrives with 0 to 14 m/s")
        if not _within(self.push_n, PUSH_N):
            raise ValueError("the arm pushes with 0 to 1000 N")


@dataclass(frozen=True)
class KarateFigures:
    #: F, D and U: the force, the bend and the stored energy at which the board breaks; k: its stiffness.
    force_n: float
    break_mm: float
    stored_j: float
    stiffness_n_mm: float
    #: M: what of the board moves with the hand.
    board_kg: float
    #: The hand's energy, what is left of it after the knock, its share, what the knock takes, what the push can add.
    carried_j: float
    kept_j: float
    kept: float
    lost_j: float
    push_j: float
    #: How far the board bends, or would if it could not break; whether it breaks.
    peak_mm: float
    breaks: bool
    #: The slowest hand that breaks it with this push, and with none; the least push with this speed.
    least_m_s: float
    alone_m_s: float
    least_push_n: float
    #: When it breaks, or is bent furthest; how fast the hand goes on after the break.
    bend_ms: float
    after_m_s: float
    #: The drawing's first and last moment, 0 being the touch.
    start_ms: float
    end_ms: float


@dataclass(frozen=True)
class _Swing:
    """The hand and the board's middle on the board's spring: ``x = rest + reach·sin(ω·t − lag)``."""

    omega: float
    rest_m: float
    reach_m: float
    lag: float


def _board(blow: Blow) -> tuple[float, float, float]:
    """The force in N and the bend in m at which the board breaks, and its moving mass in kg."""
    wood, span, thick = WOODS[blow.grain], blow.span_cm / 100, blow.thick_mm / 1000
    force = 2 * wood.strength_pa * WIDTH_M * thick**2 / (3 * span)
    bend = wood.strength_pa * span**2 / (6 * wood.modulus_pa * thick)
    return force, bend, MOVING * DENSITY_KG_M3 * WIDTH_M * span * thick


def _swing(blow: Blow) -> _Swing:
    force, bend, board = _board(blow)
    stiff, both = force / bend, blow.hand_kg + board
    omega = math.sqrt(stiff / both)
    rest, swung = blow.push_n / stiff, blow.hand_kg * blow.speed_m_s / both / omega
    return _Swing(omega, rest, math.hypot(rest, swung), math.atan2(rest, swung))


def _lead_ms(speed_m_s: float) -> float:
    """How long the hand is shown on its way at ``speed_m_s``: ``LEAD_MM``, but at most ``LEAD_MS``."""
    return LEAD_MS if speed_m_s * LEAD_MS <= LEAD_MM else LEAD_MM / speed_m_s


def figures(blow: Blow) -> KarateFigures:
    """The page's numbers for ``blow``."""
    force, bend, board = _board(blow)
    swing = _swing(blow)
    stored, carried = force * bend / 2, blow.hand_kg * blow.speed_m_s**2 / 2
    kept = blow.hand_kg / (blow.hand_kg + board)
    pushed = blow.push_n * bend
    alone = math.sqrt(2 * stored / (blow.hand_kg * kept))
    peak = swing.rest_m + swing.reach_m
    # A blow at the least speed itself breaks the board, however the last bit falls.
    breaks = peak >= bend * (1 - 1e-12)
    if breaks:
        turned = math.asin(min(1.0, (bend - swing.rest_m) / swing.reach_m))
        after = math.sqrt(max(0.0, 2 * (carried * kept + pushed - stored) / (blow.hand_kg + board)))
        bend_s = (swing.lag + turned) / swing.omega
        end_ms = 1000 * bend_s + _lead_ms(after)
    else:
        after = 0.0
        bend_s = (swing.lag + math.pi / 2) / swing.omega if peak > 0 else 0.0
        end_ms = 2000 * bend_s
    return KarateFigures(
        force_n=force,
        break_mm=1000 * bend,
        stored_j=stored,
        stiffness_n_mm=force / (1000 * bend),
        board_kg=board,
        carried_j=carried,
        kept_j=carried * kept,
        kept=kept,
        lost_j=carried * (1 - kept),
        push_j=pushed,
        peak_mm=1000 * peak,
        breaks=breaks,
        least_m_s=alone * math.sqrt(max(0.0, 1 - 2 * blow.push_n / force)),
        alone_m_s=alone,
        least_push_n=force / 2 * max(0.0, 1 - (blow.speed_m_s / alone) ** 2),
        bend_ms=1000 * bend_s,
        after_m_s=after,
        start_ms=-_lead_ms(blow.speed_m_s),
        end_ms=end_ms,
    )


@dataclass(frozen=True)
class Moment:
    #: The hand's edge and the board's middle, mm below the unbent board; whether the board is in two.
    hand_mm: float
    bend_mm: float
    broken: bool


def motion(blow: Blow, at_ms: float) -> Moment:
    """The hand and the board ``at_ms`` after the touch, up to the end of what is shown."""
    shown = figures(blow)
    if not (math.isfinite(at_ms) and shown.start_ms <= at_ms <= shown.end_ms):
        raise ValueError("a moment from the hand's coming to the end of what is shown")
    if at_ms <= 0:
        return Moment(blow.speed_m_s * at_ms, 0.0, False)
    if shown.breaks and at_ms >= shown.bend_ms:
        down = shown.break_mm + shown.after_m_s * (at_ms - shown.bend_ms)
        return Moment(down, down, True)
    swing = _swing(blow)
    bend = 1000 * (swing.rest_m + swing.reach_m * math.sin(swing.omega * at_ms / 1000 - swing.lag))
    return Moment(bend, bend, False)
