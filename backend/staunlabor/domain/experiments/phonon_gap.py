"""Light and heavy balls in turn on a taut cord, and the band of beats that cannot run along it (the page ``silentchain``).

On a smooth table lies a cord, seen from above, with a ball every 10 cm: light, heavy, light, heavy. A hand holds the first
one and moves it to and fro across the cord. Slow shaking runs along the chain as a wave, fast shaking does too, and
between the two lies a band of frequencies at which each pair of balls swings less than the one before it.

**The chain.** A ball moved aside by ``x`` is pulled back by the cord on both sides, each piece with ``k = T/d`` times the
difference to its neighbour (small slopes). That is the row of masses on equal springs of Allen, Aubin and Doak, "Surface
Phonons and Other Localized Excitations" (arXiv cond-mat/9908199) and of Wikipedia's "Phonon": ``m·x'' = k·(left + right −
2x)``. Added here is a little friction, ``−γ·m·x'``, the same :data:`FRICTION_PER_S` for every ball.

**The steady swing** (:func:`_step`, derived). Written as ``x = Re(X·e^{iωt})`` a ball obeys ``left + right = s·X`` with
``s = 2 − m·(ω² − iγω)/k``. Eliminating the heavy balls leaves ``X₋₂ + X₊₂ = (s_L·s_H − 2)·X₀`` between the light ones, so
each pair multiplies the swing by one number ``z``, with ``z + 1/z = s_L·s_H − 2``. Of its two roots the one below 1 is the
chain's: nothing comes back from its far end. Without friction ``|z| = 1`` in the two bands (that is Wikipedia's dispersion
relation) and ``|z| < 1`` between and above them.

**The edges** (:func:`figures`), without friction, as Allen and others give them: ``ω² = 2k/m_H``, only the heavy balls
move; ``ω² = 2k/m_L``, only the light ones do; and at the top ``ω² = 2k·(1/m_L + 1/m_H)``.

**What it leaves out.** How the swing builds up: everything is the state after long shaking. The chain's end: it is taken
to go on without one, so nothing returns from there. Large slopes: at the end of the lower band the heavy balls swing up
to ten times as far as the hand, which a real cord would not follow. The cord's mass, the balls' size, and gravity, since the
chain lies. The masses, the pull and the friction are this page's choice.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass

#: The cord's pull, N, and the balls' distance, m: each piece of cord is a spring of T/d = 20 N/m.
TENSION_N = 2.0
SPACING_M = 0.1
#: The friction, 1/s: a ball left to itself on the cord would lose half its swing in about 14 s.
FRICTION_PER_S = 0.1
#: How far the hand moves to each side, m.
HAND_M = 0.01
#: The balls drawn after the one in the hand; the last of them is a light one.
BALLS = 20
#: The settings' ends: the light and the heavy balls' masses, g, and the hand's beat, Hz.
BOUNDS: dict[str, tuple[float, float]] = {
    "light_g": (30.0, 100.0),
    "heavy_g": (100.0, 300.0),
    "beat_hz": (0.5, 7.5),
}


@dataclass(frozen=True)
class Setup:
    light_g: float = 50.0
    heavy_g: float = 150.0
    beat_hz: float = 1.5

    def __post_init__(self) -> None:
        for name, (low, high) in BOUNDS.items():
            value = getattr(self, name)
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


def _masses(setup: Setup, even: bool) -> tuple[float, float]:
    """The balls' masses, kg, the hand's kind first; ``even`` shares the same weight out equally."""
    if even:
        mean = (setup.light_g + setup.heavy_g) / 2000
        return mean, mean
    return setup.light_g / 1000, setup.heavy_g / 1000


def _step(first_kg: float, second_kg: float, beat_hz: float) -> tuple[complex, complex]:
    """What the next ball, of the second kind, swings for each 1 of the hand's, and ``z``, what one of the first kind does
    two places on: complex, so with its lag."""
    omega, k = 2 * math.pi * beat_hz, TENSION_N / SPACING_M
    pull = complex(omega * omega, -FRICTION_PER_S * omega) / k
    s_first, s_second = 2 - first_kg * pull, 2 - second_kg * pull
    half = s_first * s_second / 2 - 1
    root = cmath.sqrt(half * half - 1)
    # The larger root is safe to add up; the smaller one is its inverse, and the chain's.
    large = half + root if abs(half + root) >= abs(half - root) else half - root
    z = 1 / large
    return (1 + z) / s_second, z


def swings(setup: Setup, even: bool) -> list[tuple[float, float]]:
    """The hand and the :data:`BALLS` balls after it: each one's swing in units of the hand's, as the parts in step with the
    hand and a quarter of a beat ahead of it; ``even`` for the chain of equal balls of the same weight."""
    second, z = _step(*_masses(setup, even), setup.beat_hz)
    out = []
    for ball in range(BALLS + 1):
        swing = z ** (ball // 2) * (second if ball % 2 else 1)
        out.append((swing.real, swing.imag))
    return out


@dataclass(frozen=True)
class ChainFigures:
    #: Where the lower band ends, where the upper one begins and where it ends, Hz, without friction.
    low_end_hz: float
    high_start_hz: float
    top_hz: float
    #: Where the band of the chain of equal balls ends, Hz.
    even_top_hz: float
    #: ``low``, ``gap``, ``high`` or ``above``: where the hand's beat lies.
    region: str
    #: What a ball swings for each 1 of the one two places before it.
    per_pair: float
    #: The swing of the last ball drawn, as a share of the hand's, and in the chain of equal balls.
    arrives: float
    even_arrives: float
    #: How far the second kind swings for each 1 of the hand, at the first pair.
    heavy_swing: float
    #: By how much a light ball lags behind the one two places before it, degrees, 0 to 360.
    lag_deg: float
    #: What the hand gives the chain on average, mW.
    power_mw: float


def _edge_hz(per_kg: float) -> float:
    """``ω² = 2k·(1/m)`` as a frequency."""
    return math.sqrt(2 * TENSION_N / SPACING_M * per_kg) / (2 * math.pi)


def figures(setup: Setup) -> ChainFigures:
    """The page's numbers for ``setup``."""
    light, heavy = _masses(setup, False)
    even = _masses(setup, True)[0]
    low_end, high_start, top = _edge_hz(1 / heavy), _edge_hz(1 / light), _edge_hz(1 / light + 1 / heavy)
    beat = setup.beat_hz
    region = "low" if beat <= low_end else "gap" if beat < high_start else "high" if beat <= top else "above"
    second, z = _step(light, heavy, beat)
    # The hand's force on the first piece of cord times its speed, over a whole beat.
    power_w = TENSION_N / SPACING_M * math.pi * beat * HAND_M**2 * -second.imag
    return ChainFigures(
        low_end_hz=low_end,
        high_start_hz=high_start,
        top_hz=top,
        even_top_hz=_edge_hz(2 / even),
        region=region,
        per_pair=abs(z),
        arrives=abs(z) ** (BALLS // 2),
        even_arrives=abs(_step(even, even, beat)[1]) ** (BALLS // 2),
        heavy_swing=abs(second),
        lag_deg=math.degrees(-cmath.phase(z)) % 360,
        power_mw=1000 * power_w,
    )
