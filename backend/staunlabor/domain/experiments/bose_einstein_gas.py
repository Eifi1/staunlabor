"""When all atoms do the same (the page ``condensate``): a gas of like atoms in a
magnetic trap, cooled until most of them sit in one single state.

The exhibit is a cloud of rubidium-87 like the one at JILA in 1995. Let go, the
atoms fly apart, and a picture of the cloud shows how fast they were: above a
certain temperature a broad low hill, below it a narrow peak on the hill, the atoms
that all share the trap's lowest state.

**The trap.** A bowl alike in every direction, in which an atom swings ``f`` times a
second. Its states lie on steps of equal height ``h·f``: the ``n``-th step has
``(n + 1)(n + 2)/2`` of them, the lowest just one (Dalfovo, Giorgini, Pitaevskii and
Stringari 1999, arXiv cond-mat/9806038, equation 2). Energies count from the lowest.

**The atoms** do not touch one another (an ideal gas), and no one can tell them
apart: only how many sit in a state counts, not which. So a state at energy ``E``
holds ``1/(e^{E/kT}/z − 1)`` of them on average. ``z`` is set so that all states
together hold the ``N`` atoms (:func:`ground_atoms`); the sum over the steps is
carried out as it stands, without the usual integral, so the page's gas is finite
and its onset is rounded, as Ketterle and van Druten reckoned it (Dalfovo, section II C).

**Room above** (:func:`room`). ``z`` stays below one, so the higher states together
hold at most ``Σ g_n/(e^{n·hf/kT} − 1)``, for many atoms ``ζ(3)·(kT/hf)³``. What
does not fit must sit in the lowest state. That is the whole trick; no force does it.

**The temperature of the onset** (:func:`onset_nk`), for many atoms:
``k·T₀ = h·f·(N/ζ(3))^{1/3}``, below it the share ``1 − (T/T₀)³`` (equations 14, 15).

**Ordinary atoms** (:func:`ordinary_share`), each for itself, would sit in the lowest
state with the share ``(1 − e^{−hf/kT})³``.

**The picture** (:func:`profile`). Both parts by speed, seen from the side, so summed
along the line of sight: the lowest state is a Gaussian of the variance ``hf/2`` in
units of ``m·v²``, the others are ``Σ_l z^l/l³`` Gaussians of the variance ``kT/l``
(the classical motion in Bose's numbers, Dalfovo after equation 18). A camera that blurs is
added: :data:`BLUR` of the typical speed at the onset. That figure is chosen, so that
hill and peak fit into one picture; Anderson and others' (1995) blurred as well.

**What it leaves out.** The atoms' push on one another, which makes a real condensate
wider (Anderson and others: about twice along one axis) and the onset colder by
some per cent; a trap that differs by direction, whose condensate is no longer round;
how the gas is cooled, by letting the fastest go, which costs atoms; and that a real cloud
lasts seconds only. The number of atoms is a mean, not fixed to the last one.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: SI: Planck's and Boltzmann's constants (exact), the atomic mass unit (CODATA 2022), and the mass of
#: rubidium-87 in it.
PLANCK = 6.62607015e-34
BOLTZMANN = 1.380649e-23
UNIT_KG = 1.66053906892e-27
RUBIDIUM_U = 86.909180527
#: Riemann's zeta function at 3: 1 + 1/8 + 1/27 + …
ZETA_3 = 1.2020569031595942

#: Steps are summed up to this many kT, and the search for the lowest state's atoms halves so often.
CUT = 30.0
HALVINGS = 48
#: The fewest atoms the search looks at.
LEAST_GROUND = 1e-12

#: The picture: the camera's blur and the half width, both in typical speeds √(k·T₀/m); the points from its middle
#: to its corners (half as far again), and the Gaussians summed.
BLUR = 0.3
REACH = 3.0
POINTS = 90
TERMS = 60

#: The chart's temperatures: so many steps to so many T₀.
CURVE = 60
CURVE_TO = 1.5

#: What the page takes: atoms, the trap's swings a second, the temperature in nK.
ATOMS = (1000, 1_000_000)
TRAP_HZ = (50.0, 200.0)
TEMPERATURE_NK = (5.0, 1000.0)


@dataclass(frozen=True)
class Gas:
    #: N: how many atoms are in the trap.
    atoms: float = 40_000
    #: f: how often an atom swings to and fro in it, a second.
    trap_hz: float = 187.0
    #: T, in billionths of a kelvin.
    temperature_nk: float = 400.0

    def __post_init__(self) -> None:
        for value, (least, most), what in (
            (self.atoms, ATOMS, "atoms"),
            (self.trap_hz, TRAP_HZ, "swings a second"),
            (self.temperature_nk, TEMPERATURE_NK, "nanokelvin"),
        ):
            if not (math.isfinite(value) and least <= value <= most):
                raise ValueError(f"the gas has {least:g} to {most:g} {what}")


def step_nk(trap_hz: float) -> float:
    """``h·f/k``: the height of a step, as a temperature in nK."""
    return PLANCK * trap_hz / BOLTZMANN * 1e9


def onset_nk(atoms: float, trap_hz: float) -> float:
    """``T₀ = (h·f/k)·(N/ζ(3))^{1/3}``, in nK."""
    return step_nk(trap_hz) * (atoms / ZETA_3) ** (1 / 3)


def _steps(heat: float) -> list[tuple[float, float]]:
    """The steps above the lowest, up to ``CUT``: their states and ``e^{−n/heat}``, ``heat = kT/hf``."""
    return [((n + 1) * (n + 2) / 2, math.exp(-n / heat)) for n in range(1, math.ceil(CUT * heat) + 1)]


def _above(steps: list[tuple[float, float]], z: float) -> float:
    """How many atoms the higher states hold at this ``z``."""
    total = 0.0
    for states, factor in steps:
        total += states * z * factor / (1 - z * factor)
    return total


def room(heat: float) -> float:
    """The most atoms the higher states can hold, at ``heat = kT/hf``: ``z = 1``."""
    return _above(_steps(heat), 1.0)


def ground_atoms(atoms: float, heat: float) -> float:
    """``N₀``: the atoms in the lowest state, so that all states together hold ``atoms``. By halving in ``ln N₀``,
    with ``z = N₀/(1 + N₀)``."""
    steps = _steps(heat)
    low, high = math.log(LEAST_GROUND), math.log(atoms)
    for _ in range(HALVINGS):
        middle = (low + high) / 2
        ground = math.exp(middle)
        if ground + _above(steps, ground / (1 + ground)) < atoms:
            low = middle
        else:
            high = middle
    return math.exp((low + high) / 2)


def ordinary_share(heat: float) -> float:
    """``(1 − e^{−hf/kT})³``: the lowest state's share if each atom went for itself."""
    return (-math.expm1(-1 / heat)) ** 3


@dataclass(frozen=True)
class GasFigures:
    #: T₀: where the condensate begins, nK, and the height of a step, nK.
    onset_nk: float
    step_nk: float
    #: The atoms in the lowest state on average, and their share.
    ground: float
    share: float
    #: How many ordinary atoms would sit there.
    ordinary: float
    #: λ: the atoms' thermal wavelength, in millionths of a metre.
    wave_um: float
    #: The speed at the picture's edge, mm/s.
    edge_mm_s: float


def figures(gas: Gas) -> GasFigures:
    """The page's numbers for ``gas``."""
    step = step_nk(gas.trap_hz)
    onset = onset_nk(gas.atoms, gas.trap_hz)
    heat = gas.temperature_nk / step
    ground = ground_atoms(gas.atoms, heat)
    mass = RUBIDIUM_U * UNIT_KG
    return GasFigures(
        onset_nk=onset,
        step_nk=step,
        ground=ground,
        share=ground / gas.atoms,
        ordinary=gas.atoms * ordinary_share(heat),
        wave_um=PLANCK / math.sqrt(2 * math.pi * mass * BOLTZMANN * gas.temperature_nk * 1e-9) * 1e6,
        edge_mm_s=REACH * math.sqrt(BOLTZMANN * onset * 1e-9 / mass) * 1000,
    )


def profile(gas: Gas, ground: float) -> list[float]:
    """The picture's heights from its middle outwards, ``POINTS`` steps to one and a half half-widths. One is the
    middle's height if every atom sat in the lowest state."""
    step = step_nk(gas.trap_hz)
    heat = gas.temperature_nk / step
    # All in units of m·v² = h·f: the camera's variance, the peak's, each Gaussian's of the hill.
    typical = onset_nk(gas.atoms, gas.trap_hz) / step
    blur = BLUR**2 * typical
    peak = 0.5 + blur
    z = ground / (1 + ground)
    parts = [(z**k / k**3, heat / k + blur) for k in range(1, TERMS + 1)]
    whole = sum(weight for weight, _ in parts)
    share = ground / gas.atoms
    heights = []
    for i in range(POINTS + 1):
        square = (1.5 * REACH * i / POINTS) ** 2 * typical
        hill = sum(weight * peak / width * math.exp(-square / (2 * width)) for weight, width in parts) / whole
        heights.append(share * math.exp(-square / (2 * peak)) + (1 - share) * hill)
    return heights


def curve(atoms: float) -> list[tuple[float, float, float]]:
    """The chart: ``T/T₀``, the lowest state's share, and ordinary atoms' share, from the coldest to ``CURVE_TO``."""
    typical = (atoms / ZETA_3) ** (1 / 3)
    points = []
    for k in range(1, CURVE + 1):
        at = CURVE_TO * k / CURVE
        points.append((at, ground_atoms(atoms, at * typical) / atoms, ordinary_share(at * typical)))
    return points
