"""Cooling with light (the page ``lasercooling``): atoms between six laser beams, tuned a little beside the colour
the atoms swallow.

A photon carries momentum. An atom that swallows one is pushed by the recoil speed ``v_r = ħk/m``, along the light;
it sends the photon out again in any direction, and over many photons those kicks add up to no push. A single push is
small, 5.9 mm/s for rubidium, but an atom takes millions a second.

**The rate** (:func:`rate_s`). A two-level atom in a beam detuned by ``Δ`` scatters ``(Γ/2)·s/(1 + S + 4Δ²/Γ²)``
photons a second (D. A. Steck, "Rubidium 87 D Line Data", eq. 48): ``Γ`` is the line's natural width, ``s`` the
beam's intensity over the saturation intensity. In six beams the brake on the rate is their sum, ``S = 6s``, as in
Chang and others' ``I_tot`` (Phys. Rev. A 90, 063407 (2014), eq. 3).

**The Doppler effect** makes it a brake. An atom of speed ``v`` meets the beam it runs against at ``Δ = δ + kv`` and
the one that follows it at ``δ − kv``. Tuned below the line (``δ < 0``), the light it runs against is nearer to the
line and pushes more, whichever way it runs (:func:`push_m_s2`): near rest a friction, ``dv/dt = −v/τ``. Tuned above
the line the same difference drives it on.

**The limit** (:func:`settled_k`). Every photon swallowed or sent out also kicks at random. Friction against kicks
settles at ``k_B·T = (ħΓ/2)·(1 + 6s + x²)/(2x)``, ``x = 2|δ|/Γ`` (Chang and others, eq. 3), least at ``x = √(1 + 6s)``
and, in faint light, at half a line's width below the line: the Doppler limit ``ħΓ/(2k_B)``, 146 µK for rubidium.
It holds while the atoms' Doppler shift stays small beside the detuning; where it does not, there is no value.

**The cloud** (:func:`later`). Sixty atoms in three directions, stepped by :data:`STEP_S`: the push at the atom's
speed, and a kick of either sign as large as the photons of a step scatter it: along each axis every photon of that
axis's two beams, and a third of every photon sent out, evenly to all sides. The signs are Mulberry32's from a seed. The
cloud's temperature is the mean of ``m·v²/3k_B``; sixty atoms scatter about it by a tenth.

**A fast atom** (:func:`figures`, ``stop_*``): from :data:`FAST_M_S`, an airliner's speed, to rest takes ``v/v_r``
photons one way, at the most the line gives, ``Γ/2`` a second. That holds the light on the line all the way, which a
real machine must see to (a magnet shifts the line, or the laser's colour is swept); the page's cloud starts slow.

**What it leaves out.** The atom's sublevels, which cool rubidium and sodium in real beams far below this limit
(Lett and others 1988: about 40 µK for sodium instead of 240); the beams' edges and the light's standing wave; atoms
that push or hit each other; gravity; and everything that would hold the cloud in place: the light brakes, it does
not trap. The numbers of the two atoms are Steck's (D2 line).
"""

from __future__ import annotations

import math
from collections.abc import Callable
from dataclasses import dataclass

#: Exact in the SI: the reduced Planck constant from h, J·s, and the Boltzmann constant, J/K.
HBAR = 6.62607015e-34 / (2 * math.pi)
BOLTZMANN = 1.380649e-23

#: Steck's tables: the mass, kg, the D2 line's wavelength in vacuum, m, and its natural width Γ, 1/s.
ATOMS: dict[str, tuple[float, float, float]] = {
    "rubidium": (1.443160895e-25, 780.241209686e-9, 38.117e6),
    "sodium": (0.38175410023e-25, 589.1583264e-9, 61.542e6),
}

#: The laser's tuning, in natural widths beside the line, and each beam's strength over the saturation intensity.
DETUNING = (-2.0, 2.0)
POWER = (0.02, 1.0)

#: The cloud: its atoms, its temperature at the start, the box they start in, the step.
COUNT = 60
START_K = 0.01
BOX_M = 0.01
STEP_S = 1e-6
MOST_STEPS = 1_000_000

#: An airliner's speed, 900 km/h: where the count of photons to a standstill starts.
FAST_M_S = 250.0


@dataclass(frozen=True)
class Setup:
    atom: str = "rubidium"
    #: δ/Γ: below 0 the light is tuned below the line, redder.
    detuning: float = 0.0
    #: s: one beam's intensity over the saturation intensity.
    power: float = 0.1

    def __post_init__(self) -> None:
        if self.atom not in ATOMS:
            raise ValueError("the atom is rubidium or sodium")
        if not (math.isfinite(self.detuning) and DETUNING[0] <= self.detuning <= DETUNING[1]):
            raise ValueError("the laser is tuned at most two line widths beside the line")
        if not (math.isfinite(self.power) and POWER[0] <= self.power <= POWER[1]):
            raise ValueError("a beam has 0.02 to 1 times the saturation intensity")


@dataclass(frozen=True)
class Cloud:
    #: Each atom's place, m, and velocity, m/s, along the three beams' axes.
    places: tuple[tuple[float, float, float], ...]
    speeds: tuple[tuple[float, float, float], ...]
    steps: int
    #: The random generator's state.
    state: int


@dataclass(frozen=True)
class CoolingFigures:
    #: Γ/2π and δ/2π, MHz.
    width_mhz: float
    detuning_mhz: float
    #: v_r: one photon's push.
    recoil_m_s: float
    #: The photons an atom at rest takes from all six beams in a millisecond.
    photons_ms: float
    #: ħΓ/(2k_B); where the cloud settles and the atoms' speed there (root mean square); None where it does not.
    limit_k: float
    settled_k: float | None
    settled_m_s: float | None
    #: How long the light takes to brake a slow atom to 1/e; None where it does not brake.
    brake_ms: float | None
    #: The coldest tuning at this strength, in widths, and its temperature.
    best_detuning: float
    best_k: float
    #: From FAST_M_S to rest: the photons, the time and the way, at the most the line gives.
    stop_photons: float
    stop_ms: float
    stop_m: float


def _wave(setup: Setup) -> float:
    return 2 * math.pi / ATOMS[setup.atom][1]


def recoil_m_s(setup: Setup) -> float:
    """``v_r = ħk/m``."""
    return HBAR * _wave(setup) / ATOMS[setup.atom][0]


def rate_s(setup: Setup, against_m_s: float) -> float:
    """The photons a second an atom takes from one beam it runs against at ``against_m_s`` (negative: along with it)."""
    gamma = ATOMS[setup.atom][2]
    x = 2 * (setup.detuning + _wave(setup) * against_m_s / gamma)
    return gamma / 2 * setup.power / (1 + 6 * setup.power + x * x)


def push_m_s2(setup: Setup, speed_m_s: float) -> float:
    """What a pair of beams does to an atom of ``speed_m_s`` along them: the one it follows less the one it meets."""
    return recoil_m_s(setup) * (rate_s(setup, -speed_m_s) - rate_s(setup, speed_m_s))


def settled_k(setup: Setup) -> float | None:
    """``ħΓ/(2k_B)·(1 + 6s + x²)/(2x)``, ``x = 2|δ|/Γ``; None at and above the line, and so near below it that the
    settled atoms' Doppler shift would be more than half the detuning."""
    if setup.detuning >= 0:
        return None
    mass, _, gamma = ATOMS[setup.atom]
    x = -2 * setup.detuning
    kelvin = HBAR * gamma / (2 * BOLTZMANN) * (1 + 6 * setup.power + x * x) / (2 * x)
    shift = _wave(setup) * math.sqrt(BOLTZMANN * kelvin / mass) / gamma
    return kelvin if shift <= -setup.detuning / 2 else None


def brake_ms(setup: Setup) -> float | None:
    """``τ = m·(1 + 6s + x²)²/(4ħk²·s·x)``: the friction near rest, as a time; None where the light does not brake."""
    if setup.detuning >= 0:
        return None
    x = -2 * setup.detuning
    per_s = 4 * recoil_m_s(setup) * _wave(setup) * setup.power * x / (1 + 6 * setup.power + x * x) ** 2
    return 1000 / per_s


def figures(setup: Setup) -> CoolingFigures:
    """The page's numbers for one tuning."""
    mass, _, gamma = ATOMS[setup.atom]
    limit = HBAR * gamma / (2 * BOLTZMANN)
    settled = settled_k(setup)
    root = math.sqrt(1 + 6 * setup.power)
    photons = FAST_M_S / recoil_m_s(setup)
    seconds = photons / (gamma / 2)
    return CoolingFigures(
        width_mhz=gamma / (2 * math.pi) / 1e6,
        detuning_mhz=setup.detuning * gamma / (2 * math.pi) / 1e6,
        recoil_m_s=recoil_m_s(setup),
        photons_ms=6 * rate_s(setup, 0.0) / 1000,
        limit_k=limit,
        settled_k=settled,
        settled_m_s=None if settled is None else math.sqrt(3 * BOLTZMANN * settled / mass),
        brake_ms=brake_ms(setup),
        best_detuning=-root / 2,
        best_k=limit * root,
        stop_photons=photons,
        stop_ms=seconds * 1000,
        stop_m=FAST_M_S * seconds / 2,
    )


def _draws(state: int) -> tuple[Callable[[], float], Callable[[], int]]:
    """Mulberry32 from ``state``: the next draw in [0, 1), and the state it has come to."""
    now = state & 0xFFFFFFFF

    def draw() -> float:
        nonlocal now
        now = (now + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((now ^ (now >> 15)) * (now | 1)) & 0xFFFFFFFF
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296

    return draw, lambda: now


def kelvin_of(setup: Setup, cloud: Cloud) -> float:
    """The cloud's temperature: the mean of ``m·v²`` over ``3k_B``."""
    total = sum(x * x + y * y + z * z for x, y, z in cloud.speeds)
    return ATOMS[setup.atom][0] * total / (3 * BOLTZMANN * len(cloud.speeds))


def cloud(setup: Setup, seed: int) -> Cloud:
    """The warm cloud: places anywhere in the box, bell-shaped speeds brought to exactly :data:`START_K`."""
    draw, state = _draws(seed)
    places, speeds = [], []
    for _ in range(COUNT):
        places.append(((draw() - 0.5) * BOX_M, (draw() - 0.5) * BOX_M, (draw() - 0.5) * BOX_M))
        bells = [math.sqrt(-2 * math.log(1 - draw())) * math.cos(2 * math.pi * draw()) for _ in range(3)]
        speeds.append((bells[0], bells[1], bells[2]))
    raw = Cloud(tuple(places), tuple(speeds), 0, state())
    scale = math.sqrt(START_K / kelvin_of(setup, raw))
    warm = tuple((x * scale, y * scale, z * scale) for x, y, z in raw.speeds)
    return Cloud(raw.places, warm, 0, raw.state)


def later(setup: Setup, before: Cloud, steps: int) -> Cloud:
    """The cloud ``steps`` steps on: the push at each atom's speed, and a kick of either sign along each axis."""
    if isinstance(steps, bool) or not isinstance(steps, int) or not 0 <= steps <= MOST_STEPS:
        raise ValueError(f"the cloud goes on by naught to {MOST_STEPS} steps")
    draw, state = _draws(before.state)
    recoil = recoil_m_s(setup)
    places, speeds = [list(p) for p in before.places], [list(v) for v in before.speeds]
    for _ in range(steps):
        for place, speed in zip(places, speeds, strict=True):
            met = [rate_s(setup, v) for v in speed]
            followed = [rate_s(setup, -v) for v in speed]
            sent = (sum(met) + sum(followed)) / 3
            for i in range(3):
                kick = recoil * math.sqrt((met[i] + followed[i] + sent) * STEP_S)
                sign = 1 if draw() < 0.5 else -1
                speed[i] += recoil * (followed[i] - met[i]) * STEP_S + sign * kick
                place[i] += speed[i] * STEP_S
    return Cloud(
        tuple((x, y, z) for x, y, z in places),
        tuple((x, y, z) for x, y, z in speeds),
        before.steps + steps,
        state(),
    )
