"""The wire that remembers (the page ``memorywire``): a wire of nickel and titanium is bent, let go and warmed, and is straight again.

**What it models.** The wire's crystal has two forms: an upright one when warm (austenite) and a leaning one when cold (martensite). Cooling makes
layers that lean to and fro in turn, so the wire keeps its shape; bending makes them all lean one way, and the bend stays; warming sets every
layer upright, and with it the wire. This is Brinson's model of 1993 (*J. Intell. Mater. Syst. Struct.* 4, 229; not read, behind a paywall), as
W. Li and I. Stachiv write it out (*Sensors* 23, 1344, 2023, equations 1 to 3 and appendix A), with the constants of their table 1:

* the stress ``σ = E(ξ)·(ε − ε_L·ξ_S)`` with ``E(ξ) = E_A + ξ·(E_M − E_A)``; ``ξ_S`` is the share that leans one way, ``ξ_T`` the share that leans
  to and fro, ``ξ = ξ_S + ξ_T``. This is their equation 1 from an unbent, unloaded start, without its small thermal term;
* bending: ``ξ_S`` goes from 0 to 1 along a cosine between the stresses ``σ_s`` and ``σ_f``, both higher by ``C_M`` for every kelvin above ``M_s``;
  ``ξ_T = ξ_T0·(1 − ξ_S)``;
* warming: ``ξ`` goes to 0 along a cosine between ``A_s`` and ``A_f``, both higher by ``σ/C_A`` under a stress; ``ξ_S`` and ``ξ_T`` shrink alike;
* cooling without a load: ``ξ_T0`` along a cosine between ``M_s`` and ``M_f`` (Liang and Rogers, as M. Islam and others print it, *Materials* 12,
  1687, 2019, equations 11 and 13).

Two slips in Li and Stachiv's appendix are not copied: the stress at which the turning ends has ``T − M_f`` in its condition but ``T − M_s`` in the
cosine, which alone closes the curve, and the cosine of the cooling carries ``C_M`` where its angle needs ``π/(M_s − M_f)``.

**Ours.** The model is for a wire that is pulled. Here it stands for the outermost fibre of a bent one, whose strain is ``d/(2R)``; the inner
fibres, which are strained less, are taken to follow. Another alloy is this one with all four temperatures moved by the same amount (:class:`Setup`,
``shift_k``); the moving is ours, that alloys differ so is not.

**Left out.** What stays bent for good after too strong a bend or many rounds, the difference between pull and push, the heat the change itself takes
and gives, the time it takes, and the thermal expansion.
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: Young's modulus of the upright and of the leaning form, MPa (Li and Stachiv 2023, table 1, as all down to ``STRAIN_MOST``).
UPRIGHT_MPA = 67_000.0
LEANING_MPA = 26_300.0
#: Cooling: the leaning form begins and is complete, °C. Warming: the upright form begins and is complete, °C.
COOL_START_C = 18.4
COOL_END_C = 9.0
WARM_START_C = 34.5
WARM_END_C = 49.0
#: The stresses at which the layers begin to turn one way and have all turned, MPa, and what a kelvin adds, MPa/K: for bending, and for warming.
TURN_START_MPA = 100.0
TURN_END_MPA = 170.0
BEND_MPA_K = 8.0
WARM_MPA_K = 13.8
#: The strain of a wire whose layers all lean one way.
STRAIN_MOST = 0.067

#: The drawn wire: the length that is bent and the thickness, mm (ours).
LENGTH_MM = 40.0
THICK_MM = 1.0

#: What the visitor may set: the bend, degrees; the wire's temperature while bent and the water's, °C; the alloy's shift, K.
ANGLE_DEG = (5.0, 270.0)
BEND_C = (0.0, 40.0)
BATH_C = (20.0, 80.0)
SHIFT_K = (-32.0, 0.0)
#: The steps: straight, bent, let go, in the water.
STEPS = 3.0
_HALVINGS = 60


@dataclass(frozen=True)
class Setup:
    """What the visitor sets: how far the wire is bent, degrees between its ends, how warm it is then and how warm the water is, °C, and by how much
    the alloy's four temperatures are moved, K."""

    angle_deg: float = 180.0
    bend_c: float = 20.0
    bath_c: float = 60.0
    shift_k: float = 0.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the bend, degrees,", self.angle_deg, ANGLE_DEG),
            ("the wire's temperature, °C,", self.bend_c, BEND_C),
            ("the water's temperature, °C,", self.bath_c, BATH_C),
            ("the alloy's shift, K,", self.shift_k, SHIFT_K),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"{name} is from {least:g} to {most:g}")


@dataclass(frozen=True)
class Moment:
    """The wire at a moment: its bend, degrees; the outermost fibre's strain and stress, MPa; its temperature, °C; and the shares of its layers that
    lean one way and to and fro."""

    angle_deg: float
    strain: float
    stress_mpa: float
    celsius: float
    turned: float
    twinned: float


@dataclass(frozen=True)
class WireFigures:
    """The wire's figures: the outermost fibre's strain when bent and the bend's radius, mm; the stress at which its layers begin to turn and the
    highest, MPa; the share turned when bent; the bend left once let go and once in the water, degrees; and between which temperatures warming
    sets this alloy upright, °C."""

    strain: float
    radius_mm: float
    start_mpa: float
    stress_mpa: float
    turned: float
    freed_deg: float
    left_deg: float
    warm_start_c: float
    warm_end_c: float


def _fall(value: float, start: float, end: float) -> float:
    """From 1 at ``start`` to 0 at ``end`` along half a cosine, and level outside."""
    along = min(1.0, max(0.0, (value - start) / (end - start)))
    return (1 + math.cos(math.pi * along)) / 2


def _twinned(celsius: float) -> float:
    """The share of the layers that leans to and fro once the upright wire has cooled to ``celsius`` without a load."""
    return _fall(celsius, COOL_END_C, COOL_START_C)


def _start_mpa(celsius: float) -> float:
    """The stress at which the layers begin to turn one way."""
    return TURN_START_MPA + BEND_MPA_K * max(0.0, celsius - COOL_START_C)


def _modulus(leaning: float) -> float:
    return UPRIGHT_MPA + leaning * (LEANING_MPA - UPRIGHT_MPA)


def _strain(stress: float, turned: float, twinned: float) -> float:
    return stress / _modulus(turned + twinned) + STRAIN_MOST * turned


def _bend(strain: float, celsius: float) -> tuple[float, float, float]:
    """The stress that bends the outermost fibre by ``strain``, MPa, and the shares then turned one way and still leaning to and fro."""
    start = _start_mpa(celsius)
    before = _twinned(celsius)

    def shares(stress: float) -> tuple[float, float]:
        turned = 1 - _fall(stress, start, start + TURN_END_MPA - TURN_START_MPA)
        return turned, before * (1 - turned)

    stress = _rising(lambda mpa: _strain(mpa, *shares(mpa)), strain, start + TURN_END_MPA - TURN_START_MPA)
    return stress, *shares(stress)


def _rising(of: Callable[[float], float], wanted: float, most: float) -> float:
    """Where a rising ``of`` reaches ``wanted``, between 0 and ``most``, by halving."""
    low, high = 0.0, most
    for _ in range(_HALVINGS):
        middle = (low + high) / 2
        if of(middle) < wanted:
            low = middle
        else:
            high = middle
    return (low + high) / 2


def _strain_of(angle_deg: float) -> float:
    """The outermost fibre's strain in a wire bent to ``angle_deg``: ``d/(2R)`` with ``R = L/φ``."""
    return math.radians(angle_deg) * THICK_MM / (2 * LENGTH_MM)


def moment(s: Setup, step: float) -> Moment:
    """The wire at ``step``: bent from 0 to 1, let go from 1 to 2, warmed from 2 to 3."""
    if not 0 <= step <= STEPS:
        raise ValueError(f"the step is from 0 to {STEPS:g}")
    whole = _strain_of(s.angle_deg)
    own = s.bend_c - s.shift_k
    stress, turned, twinned = _bend(whole * min(1.0, step), own)
    celsius = s.bend_c + (s.bath_c - s.bend_c) * max(0.0, step - 2)
    if step > 1:
        stress *= max(0.0, 2 - step)
        # A stress keeps the leaning form alive, as if the wire were colder; cooler water changes nothing any more.
        kept = _fall(max(own, celsius - s.shift_k) - stress / WARM_MPA_K, WARM_START_C, WARM_END_C)
        turned, twinned = turned * kept, twinned * kept
    strain = _strain(stress, turned, twinned)
    return Moment(s.angle_deg * strain / whole, strain, stress, celsius, turned, twinned)


def figures(s: Setup) -> WireFigures:
    """What the page states about the wire the visitor has set."""
    bent = moment(s, 1)
    return WireFigures(
        strain=_strain_of(s.angle_deg),
        radius_mm=LENGTH_MM / math.radians(s.angle_deg),
        start_mpa=_start_mpa(s.bend_c - s.shift_k),
        stress_mpa=bent.stress_mpa,
        turned=bent.turned,
        freed_deg=moment(s, 2).angle_deg,
        left_deg=moment(s, STEPS).angle_deg,
        warm_start_c=WARM_START_C + s.shift_k,
        warm_end_c=WARM_END_C + s.shift_k,
    )
