"""Two coils and no wire between: a small transformer, the page ``transformer``.

Two coils sit on one ring of iron. The left one is connected to 6 volts, either
alternating at 50 Hz or from a battery; a small lamp hangs on the right one. The
visitor sets both coils' turns and the lamp's resistance and pulls the iron's
right half away from the left.

**The shared flux.** Every turn of either coil round a changing flux ``Φ`` has the
voltage ``dΦ/dt``, so the voltages stand as the turns do: ``U₂/U₁ = N₂/N₁``
(OpenStax, *University Physics* 2, section 15.6). A steady flux gives none, however
strong it is.

**The iron** (:func:`shared_h`). A magnetic circuit in series: the iron's way
over its permeability and the two gaps where the halves part, ``ℛ = l/(μ·A)`` for
each (Wikipedia, "Magnetic circuit"). ``Λ = 1/ℛ`` is the inductance the two coils
share, for one turn on each. Beside it each coil has a little flux of its own that
closes through the air, :data:`LEAK_H` for one turn, the same at any gap. So
``L₁ = N₁²·(Λ + Λₛ)``, ``L₂ = N₂²·(Λ + Λₛ)``, ``M = N₁·N₂·Λ`` and the coupling is
``k = Λ/(Λ + Λₛ)``.

**The two circuits.** ``U = R₁·i₁ + L₁·i₁′ − M·i₂′`` on the left and ``M·i₁′ =
(R₂ + R)·i₂ + L₂·i₂′`` on the right, linear, and solved exactly:

* *alternating* (:func:`mains`): both currents swing at 50 Hz; their sizes and
  lags are one complex number each;
* *battery* (:func:`battery`): both currents are sums of two decaying
  exponentials from naught at the moment of switching on (derived). The lamp's
  dies away, the left coil's goes to ``U/R₁``.

**Chosen here** (:class:`Setup` and the constants): the 6 V, the iron's 16 cm²
and 48 cm, its relative permeability of 1000 (electrical steel has 2000 and more;
the lower figure stands for joints that never quite close), the flux through the
air, copper wire of 0.28 mm² with 20 cm to a turn, the lamp as a plain resistance.

**What it leaves out.** That iron saturates: the battery brings it to 1.3 T
(tested), just below where it would; and real iron's permeability changes on the
way there. The iron's own heat, from currents within it and from turning its
magnetism round, for which real cores are stacked from thin insulated sheets. The
spreading of the flux at the gaps. That a lamp's resistance changes as it lights.
Switching the battery off.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass

#: The voltage on the left coil: the battery's, or the alternating one's effective value.
VOLTS = 6.0
FREQ_HZ = 50.0
OMEGA = 2 * math.pi * FREQ_HZ
MU_0 = 4e-7 * math.pi
#: The iron ring: its relative permeability, its cross-section and the way round it.
MU_R = 1000.0
IRON_M2 = 16e-4
IRON_M = 0.48
#: One turn's own flux through the air, for one ampere.
LEAK_H = 3e-8
#: A turn of copper wire: 1.68·10⁻⁸ Ω·m, 20 cm long, 0.28 mm² in section.
OHM_PER_TURN = 1.68e-8 * 0.2 / 0.28e-6


@dataclass(frozen=True)
class Setup:
    #: The turns of the left coil, on the source, and of the right one, on the lamp.
    n1: float = 600.0
    n2: float = 1200.0
    #: How far the iron's right half is pulled away: the width of each of the two gaps.
    gap_mm: float = 0.0
    #: The lamp's resistance.
    load_ohm: float = 1000.0

    def __post_init__(self) -> None:
        if not all(math.isfinite(n) and 1 <= n <= 10_000 for n in (self.n1, self.n2)):
            raise ValueError("a coil has 1 to 10,000 turns")
        if not (math.isfinite(self.gap_mm) and 0 <= self.gap_mm <= 50):
            raise ValueError("the gap is naught to 50 mm")
        if not (math.isfinite(self.load_ohm) and 0.1 <= self.load_ohm <= 1e6):
            raise ValueError("the lamp has 0.1 ohm to a million")


def shared_h(gap_mm: float) -> float:
    """``Λ``: the inductance two single turns share through the iron and its two gaps."""
    return MU_0 * IRON_M2 / (IRON_M / MU_R + 2 * gap_mm / 1000)


@dataclass(frozen=True)
class Circuit:
    """The two coils as a circuit: resistances (the right one with its lamp) and inductances."""

    r1: float
    r2: float
    l1: float
    l2: float
    m: float
    #: ``L₁·L₂ − M²``, written so that a tight coupling keeps its digits.
    rest: float


def circuit(setup: Setup) -> Circuit:
    shared = shared_h(setup.gap_mm)
    return Circuit(
        r1=setup.n1 * OHM_PER_TURN,
        r2=setup.n2 * OHM_PER_TURN + setup.load_ohm,
        l1=setup.n1**2 * (shared + LEAK_H),
        l2=setup.n2**2 * (shared + LEAK_H),
        m=setup.n1 * setup.n2 * shared,
        rest=(setup.n1 * setup.n2) ** 2 * LEAK_H * (2 * shared + LEAK_H),
    )


def currents(c: Circuit) -> tuple[complex, complex]:
    """Both alternating currents, effective, against the source's voltage."""
    below = complex(c.r1 * c.r2 - OMEGA**2 * c.rest, OMEGA * (c.l1 * c.r2 + c.l2 * c.r1))
    return VOLTS * complex(c.r2, OMEGA * c.l2) / below, VOLTS * complex(0, OMEGA * c.m) / below


@dataclass(frozen=True)
class MainsFigures:
    #: What the turns alone promise: ``U·N₂/N₁``.
    promised_v: float
    #: The lamp's voltage and the two currents, effective.
    lamp_v: float
    i1_a: float
    i2_a: float
    #: What the source gives, what the lamp gets, and that as a share.
    source_w: float
    lamp_w: float
    share: float
    coupling: float
    #: The shared flux at its largest, and how strong it magnetises the iron.
    flux_uwb: float
    iron_t: float


def mains(setup: Setup) -> MainsFigures:
    """The page's numbers on alternating voltage."""
    c = circuit(setup)
    i1, i2 = currents(c)
    shared = shared_h(setup.gap_mm)
    flux = math.sqrt(2) * shared * abs(setup.n1 * i1 - setup.n2 * i2)
    lamp = abs(i2) ** 2 * setup.load_ohm
    source = VOLTS * i1.real
    return MainsFigures(
        promised_v=VOLTS * setup.n2 / setup.n1,
        lamp_v=abs(i2) * setup.load_ohm,
        i1_a=abs(i1),
        i2_a=abs(i2),
        source_w=source,
        lamp_w=lamp,
        share=lamp / source,
        coupling=shared / (shared + LEAK_H),
        flux_uwb=flux * 1e6,
        iron_t=flux / IRON_M2,
    )


def rates(c: Circuit) -> tuple[float, float]:
    """The slow and the fast rate, 1/s, at which the battery's currents settle."""
    b = c.l1 * c.r2 + c.l2 * c.r1
    root = b + math.sqrt(max(0.0, b * b - 4 * c.rest * c.r1 * c.r2))
    return 2 * c.r1 * c.r2 / root, root / (2 * c.rest)


@dataclass(frozen=True)
class BatteryFigures:
    #: The left coil's current in the end, and the heat it makes in the coil's own wire.
    end_a: float
    end_w: float
    #: The lamp's highest voltage, when it is reached, and the time in which it then falls to 37 %.
    flash_v: float
    flash_s: float
    fade_s: float
    #: The flux in the end, and how strong it magnetises the iron.
    flux_uwb: float
    iron_t: float


def battery(setup: Setup) -> BatteryFigures:
    """The page's numbers for a battery switched on at the start."""
    c = circuit(setup)
    slow, fast = rates(c)
    at = math.log(fast / slow) / (fast - slow)
    end = VOLTS / c.r1
    flux = shared_h(setup.gap_mm) * setup.n1 * end
    return BatteryFigures(
        end_a=end,
        end_w=VOLTS * end,
        flash_v=moment(setup, "battery", at).lamp_v,
        flash_s=at,
        fade_s=1 / slow,
        flux_uwb=flux * 1e6,
        iron_t=flux / IRON_M2,
    )


@dataclass(frozen=True)
class Moment:
    """One moment: the voltages at the source and the lamp, the currents, the shared flux."""

    source_v: float
    lamp_v: float
    i1_a: float
    i2_a: float
    flux_uwb: float


def moment(setup: Setup, source: str, t: float) -> Moment:
    """``t`` seconds in: on ``"mains"`` from an upward crossing of the source's
    voltage, everything long settled; on ``"battery"`` from switching on."""
    if not (math.isfinite(t) and t >= 0):
        raise ValueError("a moment is naught or later")
    c = circuit(setup)
    if source == "mains":
        turn = math.sqrt(2) * cmath.exp(complex(0, OMEGA * t))
        volts = VOLTS * turn.imag
        i1, i2 = ((i * turn).imag for i in currents(c))
    elif source == "battery":
        slow, fast = rates(c)
        early, late = math.exp(-fast * t), math.exp(-slow * t)
        volts, end = VOLTS, VOLTS / c.r1
        rise = VOLTS * c.l2 / c.rest
        # i₁(0) = 0 and i₁′(0) = U·L₂/(L₁·L₂ − M²) fix the two parts.
        part = (end * slow - rise) / (fast - slow)
        i1 = end * (1 - late) + part * (early - late)
        i2 = VOLTS * c.m / (c.rest * (fast - slow)) * (late - early)
    else:
        raise ValueError("the source is mains or battery")
    flux = shared_h(setup.gap_mm) * (setup.n1 * i1 - setup.n2 * i2)
    return Moment(source_v=volts, lamp_v=i2 * setup.load_ohm, i1_a=i1, i2_a=i2, flux_uwb=flux * 1e6)
