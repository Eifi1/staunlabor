"""The floating superconductor: a disc of superconductor, cooled in liquid
nitrogen over a magnet, floats above it, and turned upside down hangs below it,
held at the height where it was cooled; warmed, it drops.

The exhibit is a disc of YBCO, a ceramic that superconducts below about 93 K
(Wikipedia, "Yttrium barium copper oxide"), cooled by liquid nitrogen, which
boils at 77 K (Wikipedia, "Liquid nitrogen"), on a spacer over a magnet. Taken
off the spacer it floats; the whole turned over, it hangs.

**The model** is Kordyuk's frozen images (*J. Appl. Phys.* 83, 610, 1998): a
point dipole over a flat, ideally hard type-II superconductor cooled in its
field. Such a superconductor keeps the flux that passed through it when it was
cooled and screens every change of it. Outside it, that is the field of two
images of the magnet behind its face (his eqs. 1–2): a mirror image that moves
with the magnet, reversed, the "diamagnetic" image a type-I superconductor
(the Meissner effect) would have alone; and a "frozen" image where the mirror
image was at the cooling, the magnet's own way round, which stays there. With
the magnet's moment ``μ`` along the axis, a distance ``z`` from the face and
cooled at ``z₀``, the two coaxial dipole forces (``F = 3μ₀m₁m₂/(2πd⁴)``,
Wikipedia, "Magnetic dipole–dipole interaction") add to his eq. 6, in SI:

    F(z) = 3μ₀μ²/(2π)·[1/(2z)⁴ − 1/(z + z₀)⁴],

positive apart. The mirror image pushes; the frozen one pulls back towards the
place of the cooling, where the two cancel. Nearer than ``z₀`` the disc is
pushed away, farther it is pulled back: a spring about the cooling height that
holds either way up. Which of the two is the magnet and which the disc does not
change the force between them, so the page keeps the magnet still.

**The balance** (:func:`balance_m`). Floating, the disc's weight presses it
towards the magnet, and it rests below the cooling height where ``F(z) = m·g``;
hanging, its weight pulls it away, and it rests where ``F(z) = −m·g``, if it
can: the pull is strongest at ``z* = z₀/(2^{4/5} − 1)``, 1.349 times ``z₀``
(:func:`strongest_pull_m`), and a disc heavier than that pull falls off. Both
balances by halving, floating between the magnet's face and ``z₀``, hanging
between ``z₀`` and ``z*``, where the force only falls. **The bounce**
(:func:`bounce_hz`): the stiffness ``k = −dF/dz = 6μ₀μ²/π·[2/(2z)⁵ − 1/(z +
z₀)⁵]`` at the balance, the frequency ``√(k/m)/2π``; at ``z₀`` it is Kordyuk's
eq. 8 with his ``k₀ = 3/4`` (his Table I).

**The magnet** is a cylinder of neodymium magnet 15 mm across and 10 mm high,
magnetised along its axis with a remanence of 1.3 T: ``μ = B_r·V/μ₀`` =
1.83 A·m², the dipole at its middle, so the gap between the magnet's face and
the disc's is ``z − 5 mm``. Assumed, as the coil's magnet is, and as no
exhibit's build is published.

**In time** (the page's port, closed forms): a push sets the disc bouncing by
:data:`PUSH_M`, the solution of ``m·ẍ = −k·x − c·ẋ`` with a damping ratio of
:data:`DAMPING`, drawn, not computed; warmed past ``T_c`` the disc is no
superconductor and falls freely, onto the magnet or away from it.

**What it leaves out.** The disc's finite width (Kordyuk's superconductor is an
infinite plane) and the magnet's size (a point dipole: near the magnet the
field of a real cylinder differs); the sideways hold, which the frozen image
gives as well (his Table I, mode ``x = y``); the depth the screening currents
reach and the losses that damp a real bounce (his eqs. 10–12), which need the
critical current; flux creep, the slow sag of a real disc; that a real disc's
pinning weakens as it warms towards ``T_c`` (here it holds the same until
93 K); the larger bounce's lower frequency (his γ, eq. 8).
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Literal

from staunlabor.domain.experiments.constants import G

#: The magnetic constant, N/A² (CODATA 2022).
MU0 = 1.25663706127e-6

#: YBCO's critical temperature, K ("about 93 K"), and liquid nitrogen's
#: boiling point, K ("about −196 °C … 77 K"): Wikipedia.
CRITICAL_K = 93.0
NITROGEN_K = 77.0

#: The magnet: remanence T, diameter and height m (assumed, see the module's text).
REMANENCE_T = 1.3
MAGNET_DIAMETER_M = 0.015
MAGNET_HEIGHT_M = 0.010

Side = Literal["above", "below"]
#: Floating above the magnet, or hanging below it.
SIDES: tuple[Side, ...] = ("above", "below")

#: The page's ranges: the gap at the cooling, m; the disc's mass, kg; its
#: temperature, K (from the bath up).
COOLING_MIN_M, COOLING_MAX_M = 0.002, 0.020
MASS_MIN_KG, MASS_MAX_KG = 0.005, 0.100
WARMEST_K = 100.0

#: ``2^{4/5} − 1``: the strongest pull stands at ``z₀`` over this.
STRONGEST = 2**0.8 - 1

#: Halvings of a bracket: past a double's last bit from any the page asks.
HALVINGS = 64

#: How far a push moves the disc at first, m; the bounce's damping ratio,
#: drawn, not computed (a real disc's losses need its critical current).
PUSH_M = 0.001
DAMPING = 0.02
#: How far a disc that falls off below the magnet is followed, m: out of the drawing.
DROP_M = 0.08


@dataclass(frozen=True)
class Setup:
    """The page's exhibit: the gap between magnet and disc at the cooling, m;
    the disc's mass, kg; floating above or hanging below; its temperature, K."""

    cooling_gap_m: float = 0.010
    mass_kg: float = 0.020
    side: str = "above"
    temperature_k: float = NITROGEN_K

    def __post_init__(self) -> None:
        if not COOLING_MIN_M <= self.cooling_gap_m <= COOLING_MAX_M:
            raise ValueError("cooled 2 to 20 mm from the magnet")
        if not MASS_MIN_KG <= self.mass_kg <= MASS_MAX_KG:
            raise ValueError("a disc of 5 to 100 g")
        if self.side not in SIDES:
            raise ValueError("the disc floats above or hangs below")
        if not NITROGEN_K <= self.temperature_k <= WARMEST_K:
            raise ValueError("a temperature of 77 to 100 K")


def moment_a_m2(remanence_t: float, diameter_m: float, height_m: float) -> float:
    """``μ = B_r·V/μ₀``: a cylinder magnetised along its axis, A·m²."""
    if min(remanence_t, diameter_m, height_m) <= 0:
        raise ValueError("a magnet of some remanence and size")
    return remanence_t * math.pi * diameter_m * diameter_m / 4 * height_m / MU0


#: The page's magnet, A·m².
MOMENT_A_M2 = moment_a_m2(REMANENCE_T, MAGNET_DIAMETER_M, MAGNET_HEIGHT_M)
#: From the magnet's middle, its dipole, to its face, m.
HALF_HEIGHT_M = MAGNET_HEIGHT_M / 2


def _strength(moment: float) -> float:
    """``3μ₀μ²/(2π)``, N·m⁴: two coaxial dipoles ``μ`` a distance ``d`` apart
    pull or push with this over ``d⁴``."""
    if moment <= 0:
        raise ValueError("a magnet of some moment")
    return 3 * MU0 * moment * moment / (2 * math.pi)


def _fourth(x: float) -> float:
    y = x * x
    return y * y


def _checked(distance_m: float, cooled_m: float) -> None:
    if distance_m <= 0 or cooled_m <= 0:
        raise ValueError("the disc some way from the magnet's middle, then and now")


def mirror_push_n(moment: float, distance_m: float) -> float:
    """The mirror image's push, N: the magnet's reversed image ``2z`` away."""
    _checked(distance_m, distance_m)
    return _strength(moment) / _fourth(2 * distance_m)


def frozen_pull_n(moment: float, distance_m: float, cooled_m: float) -> float:
    """The frozen image's pull, N: the magnet's image as it was cooled, ``z + z₀`` away."""
    _checked(distance_m, cooled_m)
    return _strength(moment) / _fourth(distance_m + cooled_m)


def force_n(moment: float, distance_m: float, cooled_m: float) -> float:
    """Kordyuk's eq. 6: the push of the mirror image less the pull of the
    frozen one, N, positive apart."""
    return mirror_push_n(moment, distance_m) - frozen_pull_n(moment, distance_m, cooled_m)


def stiffness_n_m(moment: float, distance_m: float, cooled_m: float) -> float:
    """``k = −dF/dz = 4·3μ₀μ²/(2π)·[2/(2z)⁵ − 1/(z + z₀)⁵]``, N/m."""
    _checked(distance_m, cooled_m)
    near, far = 2 * distance_m, distance_m + cooled_m
    return 4 * _strength(moment) * (2 / (_fourth(near) * near) - 1 / (_fourth(far) * far))


def strongest_pull_m(cooled_m: float) -> float:
    """Where the pull is strongest, ``z* = z₀/(2^{4/5} − 1)``, m: ``dF/dz = 0``
    there, ``(z + z₀)⁵ = (2z)⁵/2``."""
    _checked(cooled_m, cooled_m)
    return cooled_m / STRONGEST


def strongest_pull_n(moment: float, cooled_m: float) -> float:
    """The strongest pull back, N: the heaviest weight that hangs."""
    return -force_n(moment, strongest_pull_m(cooled_m), cooled_m)


def balance_m(moment: float, cooled_m: float, weight_n: float, side: str) -> float | None:
    """Where the disc rests, m from the magnet's middle: ``F = m·g`` floating
    (none if even resting on the magnet it would be pressed down), ``F = −m·g``
    hanging (none if heavier than the strongest pull). Halved on a bracket
    where the force only falls with the distance."""
    if side not in SIDES:
        raise ValueError("the disc floats above or hangs below")
    if weight_n <= 0:
        raise ValueError("a disc of some weight")
    if side == "above":
        low, high, target = HALF_HEIGHT_M, cooled_m, weight_n
    else:
        low, high, target = cooled_m, strongest_pull_m(cooled_m), -weight_n
    if force_n(moment, low, cooled_m) < target or force_n(moment, high, cooled_m) > target:
        return None
    for _ in range(HALVINGS):
        mid = (low + high) / 2
        if force_n(moment, mid, cooled_m) > target:
            low = mid
        else:
            high = mid
    return (low + high) / 2


def bounce_hz(stiffness: float, mass_kg: float) -> float:
    """``√(k/m)/2π``, Hz."""
    if stiffness <= 0 or mass_kg <= 0:
        raise ValueError("a spring of some stiffness and a disc of some mass")
    return math.sqrt(stiffness / mass_kg) / (2 * math.pi)


def bounce_m(frequency_hz: float, t_s: float) -> float:
    """How far a push has moved the disc towards the magnet after ``t_s``, m:
    ``x = A·e^{−ζωt}·sin(ω√(1 − ζ²)·t)``, the damped oscillator's answer to a
    push from rest, ``A`` = :data:`PUSH_M`, ``ζ`` = :data:`DAMPING`."""
    if frequency_hz <= 0 or t_s < 0:
        raise ValueError("a bounce of some frequency, from naught on")
    omega = 2 * math.pi * frequency_hz
    return PUSH_M * math.exp(-DAMPING * omega * t_s) * math.sin(omega * math.sqrt(1 - DAMPING * DAMPING) * t_s)


def fallen_gap_m(start_gap_m: float, side: str, t_s: float) -> float:
    """The gap ``t_s`` after the disc lets go, m: falling freely onto the
    magnet (floating) or away from it (hanging), ``g·t²/2``."""
    if side not in SIDES:
        raise ValueError("the disc floats above or hangs below")
    if start_gap_m < 0 or t_s < 0:
        raise ValueError("a gap and a time from naught on")
    fallen = G * t_s * t_s / 2
    if side == "above":
        return max(0.0, start_gap_m - fallen)
    return min(DROP_M, start_gap_m + fallen)


def heaviest_kg(cooled_gap_m: float) -> float:
    """The heaviest disc the page's magnet holds hanging when cooled
    ``cooled_gap_m`` from it, kg."""
    return strongest_pull_n(MOMENT_A_M2, cooled_gap_m + HALF_HEIGHT_M) / G


@dataclass(frozen=True)
class SuperconductorFigures:
    """What the page states of a setup: whether it superconducts and holds;
    at rest the gap and how far below the cooling height, the mirror image's
    push, the frozen image's pull and their sum, the stiffness and the bounce;
    the weight, the heaviest disc that hangs, the warming left until ``T_c``."""

    superconducting: bool
    holds: bool
    gap_m: float | None
    sag_m: float | None
    push_n: float | None
    pull_n: float | None
    net_n: float | None
    stiffness_n_m: float | None
    frequency_hz: float | None
    weight_n: float
    heaviest_kg: float
    margin_k: float


def figures(setup: Setup) -> SuperconductorFigures:
    cooled = setup.cooling_gap_m + HALF_HEIGHT_M
    weight = setup.mass_kg * G
    superconducting = setup.temperature_k < CRITICAL_K
    at = balance_m(MOMENT_A_M2, cooled, weight, setup.side) if superconducting else None
    k = None if at is None else stiffness_n_m(MOMENT_A_M2, at, cooled)
    return SuperconductorFigures(
        superconducting=superconducting,
        holds=at is not None,
        gap_m=None if at is None else at - HALF_HEIGHT_M,
        sag_m=None if at is None else abs(at - cooled),
        push_n=None if at is None else mirror_push_n(MOMENT_A_M2, at),
        pull_n=None if at is None else frozen_pull_n(MOMENT_A_M2, at, cooled),
        net_n=None if at is None else force_n(MOMENT_A_M2, at, cooled),
        stiffness_n_m=k,
        frequency_hz=None if k is None else bounce_hz(k, setup.mass_kg),
        weight_n=weight,
        heaviest_kg=heaviest_kg(setup.cooling_gap_m),
        margin_k=CRITICAL_K - setup.temperature_k,
    )
