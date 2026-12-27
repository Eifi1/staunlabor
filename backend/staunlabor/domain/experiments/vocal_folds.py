"""How the vocal folds flutter (the page ``vocalfolds``): two edges in each fold, a steady breath, and a tone.

The vocal folds are two folds of tissue across the windpipe. No nerve beats them: air pressed through the narrow gap does. The
usual story, that the stream sucks them together as it does two sheets of paper, is not enough. A force that depends only on
where the folds are gives back on the way in what it gave on the way out (I. Titze, Journal of Singing 75, 309, 2019). It takes
a fold whose upper edge lags behind its lower one: then the gap narrows upwards while it opens and widens upwards while it
closes, and the air pushes harder on the way out than on the way back.

**The model** is Steinecke and Herzel's of 1995 in the symmetric case, every fold two masses on springs, one above the other,
joined by a third spring. Equations, values and the start are those of X. Zhang and others, Applied Bionics and Biomechanics
(2018) 3158439; the values also in D. Robertson and others, PLOS ONE 11, e0148309 (2016), Table 1::

    m₁·x₁″ = p₁·L·d − r·x₁′ − k₁·x₁ − k_c·(x₁ − x₂) + contact₁
    m₂·x₂″ =        − r·x₂′ − k₂·x₂ − k_c·(x₂ − x₁) + contact₂
    p₁ = p·(1 − (w_min/w₁)²) while the lower edges are open, else 0

with ``w = gap + 2x`` the width between the two folds' lower or upper edges. The air follows Bernoulli as far as the narrowest
place and leaves it as a jet at the outside's pressure, so only the lower edges are pushed (:func:`push_cm`). Where edges
touch, a further spring of ``3k`` pushes back over the half of the overlap. Zhang smooths the step from shut to open over some
hundredths of a millimetre; here it is sharp, which changes little. Units inside: g, cm, ms.

**Tension** ``Q`` multiplies every spring and divides every mass, as in the sources (after Steinecke and Herzel): a tenser fold is
also a lighter one here. Then everything runs ``Q`` times as fast in a fold that answers to ``p/Q``, and, since only the ratio of widths
enters, to ``p/(Q·gap)`` alone. So the least pressure is ``Q·gap`` times one number, ``ONSET_CM_MM`` (:func:`threshold_cm`),
found by halving over whether small swings grow; the unit test holds it against the small swings' own linear equations.

**Locked edges** (``edges = "locked"``): the two masses move as one. The widths are always equal, ``p₁`` is naught, and what
began as a swing dies away.

**What it leaves out**: the space above and below, whose air helps by its inertia (Titze's second condition; it is why a real fold
could sing without a lag) and whose resonances make vowels (the page ``vowels``); that a fold is a stretched, layered band and
moves up and down as well; the air's friction and the time it needs to get going; that pressure stretches the folds, for which the
pitch rises less with the pressure than in people. Left and right are alike. **Assumed**: the air's density, dry at 37 °C.

The time loop (:func:`advance`) is the classical Runge and Kutta's; it is ported to ``simulate/vocalfolds.ts``. No route.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

#: The lower and the upper mass, g; their springs and the one between them, g/ms²; the friction of each, g/ms.
LOWER_G = 0.125
UPPER_G = 0.025
LOWER_SPRING = 0.08
UPPER_SPRING = 0.008
JOINT_SPRING = 0.025
FRICTION = 0.02
#: Where edges touch, their spring is so many times as stiff again.
CONTACT = 3.0
#: The folds' length and the lower mass's height, cm; the resting area between the folds, cm², gives the gap the page starts with.
LENGTH_CM = 1.4
HEIGHT_CM = 0.25
#: A centimetre of water, Pa; the same in g/(cm·ms²).
WATER_PA = 98.0665
WATER = WATER_PA * 1e-5
#: Dry air at 37 °C and 1013.25 hPa, kg/m³.
AIR_KG_M3 = 1.138
#: The start: both edges so far out of their rest, cm.
START_CM = 0.01
#: The least pressure over tension and gap, cm of water a millimetre.
ONSET_CM_MM = 6.5285
#: A step of the time loop and how long a tone is let settle, ms, both for the tension 1; the parts a beat is measured in.
STEP_MS = 0.025
SETTLE_MS = 500.0
PARTS = 240
#: How many overtones, the ground tone among them, the sound is made of.
OVERTONES = 24
#: What the reader sets.
PRESSURE_CM = (1.0, 16.0)
TENSION = (0.6, 2.5)
GAP_MM = (0.1, 3.0)

#: How far the lower and the upper edge are out of their rest, cm, and how fast they go, cm/ms: x₁, x₁′, x₂, x₂′.
type State = tuple[float, float, float, float]

START: State = (START_CM, 0.0, START_CM, 0.0)


@dataclass(frozen=True)
class Throat:
    """The breath's pressure, cm of water, the folds' tension against the usual, the gap between them at rest, mm, and whether
    the lower and the upper edge move on their own or as one."""

    pressure_cm: float = 8.0
    tension: float = 1.0
    gap_mm: float = 0.36
    edges: Literal["free", "locked"] = "free"

    def __post_init__(self) -> None:
        bounds = (
            ("the breath presses with", self.pressure_cm, PRESSURE_CM, "cm of water"),
            ("the tension is", self.tension, TENSION, "times the usual"),
            ("the gap at rest is", self.gap_mm, GAP_MM, "mm"),
        )
        for name, value, (low, high), unit in bounds:
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} {low:g} to {high:g} {unit}")
        if self.edges not in ("free", "locked"):
            raise ValueError("the edges are free or locked")


@dataclass(frozen=True)
class Beat:
    """One settled swing: how long it takes, ms, and at ``PARTS`` + 1 even times the widths between the lower and between the
    upper edges, mm, negative where they press on one another, and the pressure on the lower ones, cm of water."""

    ms: float
    lower_mm: list[float]
    upper_mm: list[float]
    push_cm: list[float]


@dataclass(frozen=True)
class VocalfoldsFigures:
    """``None`` where the folds do not keep swinging."""

    sings: bool
    #: The least pressure at which this tension and gap sing, cm of water; ``None`` with locked edges, which never do.
    threshold_cm: float | None
    pitch_hz: float | None
    #: The narrowest passage at its widest, mm, and the share of a swing in which it is shut.
    widest_mm: float | None
    shut_share: float | None
    #: The air that goes through on average, l/s.
    flow_l_s: float | None
    #: What the air gives one fold in a swing, µJ.
    work_uj: float | None


def width_mm(throat: Throat, out_cm: float) -> float:
    """The width between two edges that are each so far out of their rest, mm."""
    return throat.gap_mm + 20 * out_cm


def push_cm(pressure_cm: float, lower_mm: float, upper_mm: float) -> float:
    """The pressure on the lower edges, cm of water: all of it with the upper ones shut, none with both equally wide."""
    if lower_mm <= 0:
        return 0.0
    narrowest = max(0.0, min(lower_mm, upper_mm))
    return pressure_cm * (1 - (narrowest / lower_mm) ** 2)


def flow_l_s(pressure_cm: float, narrowest_mm: float) -> float:
    """The air through the narrowest place, l/s: its width times the folds' length times the jet's speed."""
    jet_m_s = math.sqrt(2 * pressure_cm * WATER_PA / AIR_KG_M3)
    return max(0.0, narrowest_mm) * LENGTH_CM / 100 * jet_m_s


def threshold_cm(tension: float, gap_mm: float) -> float:
    """The least pressure that keeps free edges swinging, cm of water."""
    return ONSET_CM_MM * tension * gap_mm


def _rates(throat: Throat, state: State) -> State:
    """How fast the edges' places and speeds change."""
    out1, v1, out2, v2 = state
    q = throat.tension
    lower, upper = width_mm(throat, out1), width_mm(throat, out2)
    joint = q * JOINT_SPRING * (out1 - out2)
    force1 = push_cm(throat.pressure_cm, lower, upper) * WATER * LENGTH_CM * HEIGHT_CM
    force1 -= FRICTION * v1 + q * LOWER_SPRING * out1 + joint
    force2 = joint - FRICTION * v2 - q * UPPER_SPRING * out2
    # An overlap, in mm of width, is half that a side, in cm.
    if lower < 0:
        force1 -= q * CONTACT * LOWER_SPRING * lower / 20
    if upper < 0:
        force2 -= q * CONTACT * UPPER_SPRING * upper / 20
    if throat.edges == "locked":
        both = (force1 + force2) * q / (LOWER_G + UPPER_G)
        return v1, both, v2, both
    return v1, force1 * q / LOWER_G, v2, force2 * q / UPPER_G


def _step(throat: Throat, state: State, ms: float) -> State:
    """One step of Runge and Kutta's."""

    def on(rates: State, share: float) -> State:
        a, b, c, d = state
        return a + share * rates[0], b + share * rates[1], c + share * rates[2], d + share * rates[3]

    k1 = _rates(throat, state)
    k2 = _rates(throat, on(k1, ms / 2))
    k3 = _rates(throat, on(k2, ms / 2))
    k4 = _rates(throat, on(k3, ms))
    mean = tuple((a + 2 * b + 2 * c + d) / 6 for a, b, c, d in zip(k1, k2, k3, k4, strict=True))
    return on((mean[0], mean[1], mean[2], mean[3]), ms)


def advance(throat: Throat, state: State, ms: float) -> State:
    """The folds so much later, in even steps no longer than the loop's."""
    steps = max(1, math.ceil(ms * throat.tension / STEP_MS - 1e-9))
    for _ in range(steps):
        state = _step(throat, state, ms / steps)
    return state


def _to_crossing(throat: Throat, state: State) -> tuple[State, float]:
    """On to where the lower edge next passes its rest outwards, and how long that took, ms."""
    step = STEP_MS / throat.tension
    # One step first: a start at the crossing itself lies on either side of it by rounding.
    state, ms = _step(throat, state, step), step
    while True:
        after = _step(throat, state, step)
        if state[0] < 0 <= after[0]:
            part = step * state[0] / (state[0] - after[0])
            return _step(throat, state, part), ms + part
        state, ms = after, ms + step


def beat(throat: Throat) -> Beat | None:
    """A settled swing, from where the lower edge passes its rest outwards; ``None`` where the folds do not keep swinging."""
    if throat.edges == "locked" or throat.pressure_cm < threshold_cm(throat.tension, throat.gap_mm):
        return None
    # A start of the gap's own size: what comes after depends on p/(Q·gap) alone.
    out = throat.gap_mm / 20
    settled = advance(throat, (out, 0.0, out, 0.0), SETTLE_MS / throat.tension)
    state, _ = _to_crossing(throat, settled)
    _, ms = _to_crossing(throat, state)
    lower, upper = [width_mm(throat, state[0])], [width_mm(throat, state[2])]
    for _ in range(PARTS):
        state = advance(throat, state, ms / PARTS)
        lower.append(width_mm(throat, state[0]))
        upper.append(width_mm(throat, state[2]))
    push = [push_cm(throat.pressure_cm, a, b) for a, b in zip(lower, upper, strict=True)]
    return Beat(ms=ms, lower_mm=lower, upper_mm=upper, push_cm=push)


def _passage(swing: Beat) -> list[float]:
    """The narrowest passage over a swing, mm, its last instant, which is its first, left out."""
    return [max(0.0, min(a, b)) for a, b in zip(swing.lower_mm[:-1], swing.upper_mm[:-1], strict=True)]


def harmonics(throat: Throat, swing: Beat) -> list[float]:
    """The sound straight above the folds: how strong the ground tone and each overtone are in how fast the flow changes, which is
    what is radiated, the strongest 1."""
    flow = [flow_l_s(throat.pressure_cm, mm) for mm in _passage(swing)]
    found = []
    for k in range(1, OVERTONES + 1):
        turn = 2 * math.pi * k / PARTS
        re = sum(u * math.cos(turn * n) for n, u in enumerate(flow))
        im = sum(u * math.sin(turn * n) for n, u in enumerate(flow))
        found.append(k * math.hypot(re, im))
    loudest = max(found)
    return [a / loudest for a in found]


def _work_uj(swing: Beat) -> float:
    """What the air gives one fold in a swing: the area the push draws over the lower edge's way, µJ."""
    total = 0.0
    for n in range(PARTS):
        way_m = (swing.lower_mm[n + 1] - swing.lower_mm[n]) / 2000
        total += (swing.push_cm[n] + swing.push_cm[n + 1]) / 2 * WATER_PA * way_m
    return total * LENGTH_CM * HEIGHT_CM * 1e-4 * 1e6


def figures(throat: Throat, swing: Beat | None) -> VocalfoldsFigures:
    """The page's numbers; ``swing`` is this throat's :func:`beat`, which the page draws too."""
    least = None if throat.edges == "locked" else threshold_cm(throat.tension, throat.gap_mm)
    if swing is None:
        return VocalfoldsFigures(False, least, None, None, None, None, None)
    passage = _passage(swing)
    return VocalfoldsFigures(
        sings=True,
        threshold_cm=least,
        pitch_hz=1000 / swing.ms,
        widest_mm=max(passage),
        shut_share=sum(1 for mm in passage if mm == 0) / PARTS,
        flow_l_s=sum(flow_l_s(throat.pressure_cm, mm) for mm in passage) / PARTS,
        work_uj=_work_uj(swing),
    )
