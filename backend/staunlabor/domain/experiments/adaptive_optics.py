"""The mirror that takes the trembling out of a star (the page ``adaptivemirror``): adaptive optics on a telescope.

**The air** (:func:`waves`). Starlight arrives as a flat wave; the turbulent air bends it. One number says how badly: Fried's
``r₀``, the width of a patch over which the wave is still fairly flat. The bends follow Kolmogorov's spectrum of the phase,
``Φ(f) = 0.023·r₀^(−5/3)·f^(−11/3)`` (Berdeu et al. 2023, eq. 39), which is the same thing as the structure function
``6.88·(x/r₀)^(5/3)``. ``r₀`` grows with the wavelength as ``λ^(6/5)`` (Wikipedia, "Fried parameter"), so the same air is
calmer in the infrared. The page draws the wave as a sum of plane waves that fit twice into the telescope's width and
upward, each with its share of the spectrum and a phase drawn from a seed; the wind carries them past unchanged (frozen
flow).

**The mirror** (:func:`_left`). Pushers stand ``d = D/(N − 1)`` apart; the mirror follows every wave longer than two of these
gaps (its cut-off frequency is ``1/(2d)``) and none that is shorter. It answers late, by ``τ``: two of the control's rounds,
one to measure and one to reckon and set (the page's assumption). What is left of a wave it follows is therefore
``1 − exp(2πi·f·v·τ)`` of it. The mirror itself moves by half of what the wave is bent: the light travels there and back.

**The star** (:func:`star`). The picture in the focus is the squared Fourier transform of the wave over the round opening;
its brightest spot over that of an unbent wave is the Strehl ratio.

**The budget** (:func:`figures`). Over a long time the squared phase left has two parts here: what is too fine for the pushers,
``0.28·(d/r₀)^(5/3)``, and what the wind has changed meanwhile, ``6.88·(vτ/r₀)^(5/3)``. The second counts
every wave, also those the mirror never followed, so together they are rather too much. The sharpness is about
``S = exp(−σ²)``, "valid when Strehl > 10% or so" (Max, UC Santa Cruz, lecture 7). Below that the page gives no number.

**What it leaves out.** The measuring itself: the little lenses' noise when the guide star is faint, waves too fine for them
that are taken for longer ones; the angle between guide star and target; the telescope's own faults; the hole its second
mirror leaves in the opening; a control that turns itself down when it lags; winds of several speeds. So real systems
stay below this sharpness. The drawn wave has nothing longer than twice the telescope and nothing finer than a 24th of it,
so its tilts are too small, and the uncorrected star trembles less than ``1.03·(D/r₀)^(5/3)`` asks for.
That formula in turn takes the largest whirls as unlimited. At Paranal their median is 22 m (Martinez et al. 2010,
arXiv:1003.4593, §3.5); with von Kármán's spectrum the wave is then bent less than half as much, and the blurred star is narrower.
"""

from __future__ import annotations

import cmath
import math
from collections.abc import Callable
from dataclasses import dataclass

#: The wavelength of the picture, in the near infrared, and visible light's, for which ``r₀`` is told (m).
LAMBDA_M = 2.2e-6
VISIBLE_M = 0.5e-6
ARCSEC = math.pi / 648_000
#: Kolmogorov's spectrum of the phase, its structure function, and the squared phase over a round opening.
SPECTRUM = 0.023
STRUCTURE = 6.88
APERTURE = 1.0299
#: A mirror with a continuous sheet leaves this times ``(d/r₀)^(5/3)``.
FITTING = 0.28
#: The rounds of the control between the air's state and the mirror that answers it.
ROUNDS = 2
#: Below this sharpness ``exp(−σ²)`` no longer holds.
LEAST_STREHL = 0.1
#: Points across the opening, and across the star's picture, which is this wide (arcseconds).
GRID = 48
PIXELS = 65
FIELD_ARCSEC = 1.6
#: The wind's way over the opening (radians from the section drawn), so that the drawn air does not repeat at once.
WIND_RAD = 0.3
SEED = 7
BOUNDS = {
    "diameter_m": (1.0, 10.0),
    "fried_m": (0.08, 0.25),
    "wind_m_s": (3.0, 40.0),
    "across": (2, 41),
    "rate_hz": (50.0, 2000.0),
}
_MASK = 0xFFFFFFFF


@dataclass(frozen=True)
class Setup:
    #: D: the telescope's width.
    diameter_m: float = 8.2
    #: r₀ in visible light: how wide a calm patch of air is.
    fried_m: float = 0.12
    #: v: the wind that carries the air past.
    wind_m_s: float = 10.0
    #: N: the pushers in a row across the mirror.
    across: int = 39
    #: How often a second the wave is measured and the mirror set.
    rate_hz: float = 1000.0

    def __post_init__(self) -> None:
        for name, (low, high) in BOUNDS.items():
            value = getattr(self, name)
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")
        if self.across != int(self.across):
            raise ValueError("across is a whole number")


@dataclass(frozen=True)
class Wave:
    #: How often the wave fits into twice the opening, along the section and across it.
    m: int
    n: int
    #: Its height in radians of phase, and where it begins.
    height: float
    phase: float


@dataclass(frozen=True)
class AdaptiveFigures:
    #: r₀ at the picture's wavelength (m).
    calm_m: float
    #: The gap between two pushers (m), and how many stand under the round mirror.
    gap_m: float
    pushers: int
    #: How late the mirror answers (s), and the time the air stays about the same (s).
    late_s: float
    steady_s: float
    #: The squared phase left: too fine for the pushers, and changed meanwhile.
    fine: float
    lag: float
    #: The sharpness S in the infrared and in visible light; None where the formula does not hold.
    strehl: float | None
    visible: float | None
    #: How wide the star is without the mirror, and how wide at best (arcseconds).
    blurred_arcsec: float
    sharp_arcsec: float
    #: How far the air bends the wave without the mirror, and what is left of it (nm, root mean square).
    bent_nm: float
    left_nm: float


def _calm_m(fried_m: float, wavelength_m: float) -> float:
    """``r₀(λ) = r₀·(λ/0.5 µm)^(6/5)``."""
    return fried_m * (wavelength_m / VISIBLE_M) ** 1.2


def _parts(s: Setup, wavelength_m: float) -> tuple[float, float]:
    """The squared phase left at a wavelength: too fine for the pushers, and changed meanwhile."""
    calm = _calm_m(s.fried_m, wavelength_m)
    drift = s.wind_m_s * ROUNDS / s.rate_hz
    gap = s.diameter_m / (s.across - 1)
    return FITTING * (gap / calm) ** (5 / 3), STRUCTURE * (drift / calm) ** (5 / 3)


def _strehl(s: Setup, wavelength_m: float) -> float | None:
    """``S = exp(−σ²)``; ``None`` below a tenth."""
    sharp = math.exp(-sum(_parts(s, wavelength_m)))
    return sharp if sharp >= LEAST_STREHL else None


def _pushers(across: int) -> int:
    """The points of a square grid, ``across`` in a row, that lie under the round mirror."""
    odd = range(1 - across, across, 2)
    return sum(1 for a in odd for b in odd if a * a + b * b <= (across - 1) ** 2)


def figures(s: Setup) -> AdaptiveFigures:
    """The page's numbers, over a long time."""
    calm = _calm_m(s.fried_m, LAMBDA_M)
    fine, lag = _parts(s, LAMBDA_M)
    nm = LAMBDA_M / (2 * math.pi) * 1e9
    return AdaptiveFigures(
        calm_m=calm,
        gap_m=s.diameter_m / (s.across - 1),
        # Two in a row: the corners' four stand outside the circle, on its square.
        pushers=max(4, _pushers(s.across)),
        late_s=ROUNDS / s.rate_hz,
        steady_s=STRUCTURE ** (-3 / 5) * calm / s.wind_m_s,
        fine=fine,
        lag=lag,
        strehl=_strehl(s, LAMBDA_M),
        visible=_strehl(s, VISIBLE_M),
        blurred_arcsec=LAMBDA_M / min(calm, s.diameter_m) / ARCSEC,
        sharp_arcsec=LAMBDA_M / s.diameter_m / ARCSEC,
        bent_nm=nm * math.sqrt(APERTURE * (s.diameter_m / calm) ** (5 / 3)),
        left_nm=nm * math.sqrt(fine + lag),
    )


def _mulberry(seed: int) -> Callable[[], float]:
    """The site's generator: numbers from 0 to 1."""
    state = seed & _MASK

    def draw() -> float:
        nonlocal state
        state = (state + 0x6D2B79F5) & _MASK
        t = ((state ^ (state >> 15)) * (state | 1)) & _MASK
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _MASK)) & _MASK
        return ((t ^ (t >> 14)) & _MASK) / 4_294_967_296

    return draw


def waves(s: Setup) -> tuple[Wave, ...]:
    """The bent wave as plane waves ``f = (m, n)/(2D)``, half of the plane (the other half says the same)."""
    draw = _mulberry(SEED)
    step = 1 / (2 * s.diameter_m)
    strength = SPECTRUM * _calm_m(s.fried_m, LAMBDA_M) ** (-5 / 3)
    found = []
    for n in range(GRID + 1):
        for m in range(-GRID if n else 1, GRID + 1):
            power = strength * (step * math.hypot(m, n)) ** (-11 / 3)
            # Both halves' power, 2Φ·Δf², is half the square of the height.
            found.append(Wave(m, n, 2 * math.sqrt(power) * step, 2 * math.pi * draw()))
    return tuple(found)


def _left(s: Setup, m: int, n: int, turn: float) -> complex:
    """What the mirror leaves of a wave that the wind turns by ``turn`` a second."""
    if m * m + n * n > (s.across - 1) ** 2:
        return 1.0 + 0j
    return 1 - cmath.exp(1j * turn * ROUNDS / s.rate_hz)


def fronts(s: Setup, air: tuple[Wave, ...], time_s: float) -> tuple[list[list[float]], list[list[float]]]:
    """The wave over the opening at a moment, in radians of phase at the picture's wavelength, a row for each ``y``:
    as the air bent it, and as the mirror leaves it."""
    size = 2 * GRID + 1
    turning = math.pi / s.diameter_m * s.wind_m_s
    bent = [[0j] * size for _ in range(GRID + 1)]
    left = [[0j] * size for _ in range(GRID + 1)]
    for w in air:
        turn = turning * (w.m * math.cos(WIND_RAD) + w.n * math.sin(WIND_RAD))
        now = w.height * cmath.exp(1j * (w.phase - turn * time_s))
        bent[w.n][w.m + GRID] = now
        left[w.n][w.m + GRID] = now * _left(s, w.m, w.n, turn)
    # Along the section a point is (i + ½ − GRID/2)/GRID of the width from the middle.
    table = [
        [cmath.exp(1j * math.pi * m * (i + 0.5 - GRID / 2) / GRID) for m in range(-GRID, GRID + 1)] for i in range(GRID)
    ]

    def add(waves_: list[list[complex]]) -> list[list[float]]:
        rows = [[sum(a * b for a, b in zip(row, table[i], strict=True)) for i in range(GRID)] for row in waves_]
        return [
            [sum((rows[n][i] * table[j][n + GRID]).real for n in range(GRID + 1)) for i in range(GRID)]
            for j in range(GRID)
        ]

    return add(bent), add(left)


def _inside(i: int, j: int) -> bool:
    """Whether a point of the grid lies in the round opening."""
    return math.hypot(i + 0.5 - GRID / 2, j + 0.5 - GRID / 2) <= GRID / 2


def star(s: Setup, front: list[list[float]]) -> list[list[float]]:
    """The star's picture: the brightness of each pixel over the brightest of an unbent wave, a row for each ``y``."""
    field = [[cmath.exp(1j * front[j][i]) if _inside(i, j) else 0j for i in range(GRID)] for j in range(GRID)]
    points = sum(1 for row in field for one in row if one)
    pixel = FIELD_ARCSEC * ARCSEC / (PIXELS - 1)
    turn = -2 * math.pi * pixel * s.diameter_m / GRID / LAMBDA_M
    table = [
        [cmath.exp(1j * turn * (k - (PIXELS - 1) / 2) * (i + 0.5 - GRID / 2)) for i in range(GRID)]
        for k in range(PIXELS)
    ]
    rows = [[sum(a * b for a, b in zip(row, one, strict=True)) for one in table] for row in field]
    return [
        [abs(sum(rows[j][k] * table[q][j] for j in range(GRID))) ** 2 / points**2 for k in range(PIXELS)]
        for q in range(PIXELS)
    ]
