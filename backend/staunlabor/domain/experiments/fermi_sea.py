"""The Fermi sea in a metal (the page ``fermisea``): how fast its free electrons are at any temperature, down to absolute zero, and how
they would behave as an ordinary gas.

**The model** is Sommerfeld's free electron gas (Wikipedia, "Fermi energy", "Fermi gas", "Electronic specific heat"): the outer electrons
of a metal fly freely and do not feel one another, but no two may share a state (Pauli 1925), and a state holds two electrons of opposite
spin per wave. From below they fill every state up to the Fermi energy ``E_F = (ħ²/2m)·(3π²n)^(2/3)``, the edge; the electrons there have
the Fermi speed ``v_F = √(2E_F/m)``. Heat at temperature ``T`` softens the edge: a state of energy ``E`` is filled with the chance
``1/(e^((E − μ)/kT) + 1)``. Without the rule (``rule="none"``) the same electrons are an ordinary gas with Maxwell and Boltzmann's speeds,
at rest at 0 K; that is a comparison, no metal.

With ``t = T/T_F`` (here at most 0.016) ``μ`` is Sommerfeld's series to ``t⁴``; the mean speed is the closed form of ``∫E·f dE``, and the
heat taken up per degree is the series' first term, ``π²/3·t`` of an ordinary gas's.

**Left out:** the lattice and its bands (copper's real electrons take up 38 % more heat than these), the electrons' pushes on one another,
collisions, superconductivity, and that the metal shrinks a little in the cold. The electrons' densities are Ashcroft and Mermin's, as
HyperPhysics prints them.
"""

from __future__ import annotations

import math
from bisect import bisect_left
from collections.abc import Callable
from dataclasses import dataclass

HBAR_J_S = 1.054571817e-34
ELECTRON_KG = 9.1093837015e-31
BOLTZMANN_J_K = 1.380649e-23
EV_J = 1.602176634e-19

#: Free electrons a cubic metre (HyperPhysics, "Free Electron Number Densities").
DENSITY_M3: dict[str, float] = {"gold": 5.90e28, "copper": 8.47e28, "aluminium": 18.1e28, "beryllium": 24.7e28}
RULES = ("exclusion", "none")
WARMEST_K = 1000.0
#: The levels drawn, two electrons on each: they stand for all, each for as many as the next.
LEVELS = 30

#: How far from the edge the filling is followed, in kT, and in how many steps: beyond it is full or empty to 2 parts in 10⁹.
_REACH = 20.0
_STEPS = 400
#: The fastest of an ordinary gas followed, in units of √(2kT/m).
_FASTEST = 6.0


@dataclass(frozen=True)
class Setup:
    """The metal, its temperature in kelvins, and whether Pauli's rule holds (``exclusion``) or not (``none``)."""

    metal: str = "copper"
    temperature_k: float = 300.0
    rule: str = "exclusion"

    def __post_init__(self) -> None:
        if self.metal not in DENSITY_M3:
            raise ValueError(f"no such metal: {self.metal}")
        if self.rule not in RULES:
            raise ValueError(f"no such rule: {self.rule}")
        if not 0 <= self.temperature_k <= WARMEST_K:
            raise ValueError(f"temperature_k must be 0 to {WARMEST_K:.0f}")


@dataclass(frozen=True)
class Figures:
    """The edge in eV, the same as a temperature in K, the speed there in km/s; the electrons' mean speed now, km/s, the share of them
    above the edge, and the heat they take up per degree, as a share of an ordinary gas's."""

    edge_ev: float
    edge_k: float
    top_km_s: float
    mean_km_s: float
    above: float
    heat_share: float


def edge_ev(metal: str) -> float:
    """``E_F = (ħ²/2m)·(3π²n)^(2/3)`` in eV."""
    wave = (3 * math.pi**2 * DENSITY_M3[metal]) ** (1 / 3)
    return (HBAR_J_S * wave) ** 2 / (2 * ELECTRON_KG) / EV_J


def speed_km_s(energy_ev: float) -> float:
    """``v = √(2E/m)`` in km/s."""
    return math.sqrt(2 * energy_ev * EV_J / ELECTRON_KG) / 1000


def _cold(setup: Setup) -> float:
    """``t = T/T_F``."""
    return BOLTZMANN_J_K * setup.temperature_k / (edge_ev(setup.metal) * EV_J)


def _middle(t: float) -> float:
    """``μ/E_F``, where a state is filled as often as not: Sommerfeld's series to ``t⁴``."""
    return 1 - (math.pi * t) ** 2 / 12 - (math.pi * t) ** 4 / 80


def filled(setup: Setup, energy_ev: float) -> float:
    """``f(E)``: the chance that a state of this energy is filled, with the rule."""
    edge, t = edge_ev(setup.metal), _cold(setup)
    if t == 0:
        return 1.0 if energy_ev <= edge else 0.0
    x = (energy_ev / edge - _middle(t)) / t
    # Far above the edge e^x would overflow.
    return 0.0 if x > 700 else 1 / (math.exp(x) + 1)


def _summed(density: Callable[[float], float], start: float, step: float, before: float) -> list[tuple[float, float]]:
    """``(x, ∫density)`` at every step from ``start``, each step by Simpson, ``before`` counted already."""
    rows = [(start, before)]
    for i in range(_STEPS):
        a, b = start + i * step, start + (i + 1) * step
        before += (density(a) + 4 * density((a + b) / 2) + density(b)) * step / 6
        rows.append((b, before))
    return rows


def _at(rows: list[tuple[float, float]], share: float) -> float:
    """Where the running sum reaches ``share``, straight between two steps."""
    i = max(1, bisect_left(rows, share, key=lambda row: row[1]))
    (a, low), (b, high) = rows[i - 1], rows[i]
    return a + (b - a) * (share - low) / (high - low)


def _edge_rows(t: float) -> list[tuple[float, float]]:
    """The share of the electrons below ``E``, across the softened edge; ``E`` in units of the Fermi energy."""
    middle = _middle(t)
    start = middle - _REACH * t
    step = 2 * _REACH * t / _STEPS
    return _summed(lambda e: 1.5 * math.sqrt(e) / (math.exp((e - middle) / t) + 1), start, step, start**1.5)


def levels_ev(setup: Setup) -> list[float]:
    """The energies of ``LEVELS`` levels, lowest first: the middles of as many equal shares of all the electrons."""
    shares = [(i + 0.5) / LEVELS for i in range(LEVELS)]
    edge, t = edge_ev(setup.metal), _cold(setup)
    if setup.rule == "none":
        if t == 0:
            return [0.0] * LEVELS
        rows = _summed(lambda s: 4 / math.sqrt(math.pi) * s * s * math.exp(-s * s), 0.0, _FASTEST / _STEPS, 0.0)
        return [t * edge * _at(rows, share) ** 2 for share in shares]
    if t == 0:
        return [edge * share ** (2 / 3) for share in shares]
    rows = _edge_rows(t)
    return [edge * (share ** (2 / 3) if share <= rows[0][1] else _at(rows, share)) for share in shares]


def _above(t: float) -> float:
    """The share of the electrons above the edge at 0 K."""
    rows = _edge_rows(t)
    i = bisect_left(rows, 1.0, key=lambda row: row[0])
    (a, low), (b, high) = rows[i - 1], rows[i]
    return 1 - (low + (high - low) * (1 - a) / (b - a))


def figures(setup: Setup) -> Figures:
    """The page's numbers for ``setup``. Of an ordinary gas this cold not one electron in 10¹² is above the edge: naught."""
    edge, t = edge_ev(setup.metal), _cold(setup)
    top = speed_km_s(edge)
    if setup.rule == "none":
        mean, above, heat = top * 2 * math.sqrt(t / math.pi), 0.0, 1.0
    else:
        mean = top * (0.75 * _middle(t) ** 2 + (math.pi * t) ** 2 / 4)
        above, heat = _above(t) if t else 0.0, math.pi**2 / 3 * t
    return Figures(
        edge_ev=edge,
        edge_k=edge * EV_J / BOLTZMANN_J_K,
        top_km_s=top,
        mean_km_s=mean,
        above=above,
        heat_share=heat,
    )
