"""The gong that blooms (the page ``gong``): why a hard stroke starts dull and gets brighter by itself.

K. A. Legge and N. H. Fletcher ("Nonlinearity, chaos, and the sound of shallow gongs", J. Acoust. Soc. Am. 86, 1989)
describe a large tam-tam: "The sound begins with a dull, low-frequency thump which then, over a time of about 1 s,
blossoms into a bright shimmering high-frequency wideband blaze of sound". They measured that the upper partials really
build up after the blow, and name "an upward cascade of energy from the low-frequency modes" as one of two causes.

**The model** is the flat sheet M. Ducceschi, C. Touzé and S. Bilbao strike in "Sound synthesis of gongs obtained from
nonlinear thin plates vibrations" (SMAC 2013): steel, 0.4 m by 0.6 m, 1 mm thick, held down along its edges but free to
turn and to slide there, in the von Kármán equations::

    ρh·ẅ = −D·ΔΔw − 2σ·ẇ + L(w, F) + P,    ΔΔF = −(Eh/2)·L(w, w)

``w`` is the deflection, ``F`` the stress function of the sheet's stretching, ``L(f, g) = f_xx·g_yy + f_yy·g_xx −
2·f_xy·g_xy``. A bent sheet must stretch, and the stretching pulls back with the cube of the deflection: that is all that
couples the sheet's ways of swinging (its modes, ``sin(mπx/a)·sin(nπy/b)``). The beater pushes at the centre with the
sources' raised cosine. Every mode loses its swing at the same rate, 0.75 a second, as in the source: whatever gets
brighter does so because energy moves, never because the low modes die first.

**Few modes.** Struck at its centre the sheet swings alike to the left and right and to the front and back: only modes
with odd ``m`` and ``n`` move. The page takes the sixteen up to 7 (the source has 150, a later paper 800); its highest
note is some fifty times its lowest, and energy that arrives there can go no further.

**The stress function** vanishes with its slope at the edge (no load in the sheet's plane). It is expanded in
``[cos (m−1)πx/a − cos (m+1)πx/a]·[…y…]``, which does both by itself; the least-squares system for the coefficients is
solved once by Cholesky's factors (:func:`sheet`), so that the stretching energy is a plain sum of squares.

**In time** (:func:`advance`) each step turns every mode through its own damped swing exactly and kicks it by the
coupling and the beater half before and half after (Strang's splitting), 12 000 steps a second.

**What it leaves out**: the gong's own shape (dome, rim, hammered bumps), modes that are not symmetric, the air and the
sound radiated, a beater that bounces, and Legge and Fletcher's second cause, the subharmonics, as a thing of its own.
At several thicknesses' deflection the von Kármán equations are at the end of their range.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import cache

#: The sheet of the 2013 paper: its sides, Young's modulus, density, Poisson's ratio, and the rate the swing is lost at.
SIDE_X_M = 0.6
SIDE_Y_M = 0.4
YOUNG_PA = 2e11
DENSITY_KG_M3 = 7860.0
POISSON = 0.3
LOSS_PER_S = 0.75

#: The half waves along a side: of the modes, and of the stress function's terms.
HALF_WAVES = (1, 3, 5, 7)
STRESS_WAVES = (1, 3, 5, 7, 9)
MODES = tuple((m, n) for m in HALF_WAVES for n in HALF_WAVES)

#: The time loop: steps a second, the steps one reading is averaged over (a twentieth of a second), the run's length.
STEPS_PER_S = 12_000
WINDOW_STEPS = 600
RUN_S = 2.0
#: A mode is counted among the high ones from ten times the lowest note on.
HIGH_FROM = 10.0

FORCE_N = (1.0, 120.0)
CONTACT_S = (0.016, 0.04)
THICKNESS_M = (0.0008, 0.0015)


def _within(value: float, bounds: tuple[float, float], says: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(says)


@dataclass(frozen=True)
class Stroke:
    """The beater's greatest push, how long it touches the sheet, and the sheet's thickness."""

    force_n: float = 80.0
    contact_s: float = 0.024
    thickness_m: float = 0.001

    def __post_init__(self) -> None:
        _within(self.force_n, FORCE_N, "the push is 1 to 120 newtons")
        _within(self.contact_s, CONTACT_S, "the beater touches the sheet for 16 to 40 milliseconds")
        _within(self.thickness_m, THICKNESS_M, "the sheet is 0.8 to 1.5 mm thick")


@dataclass(frozen=True)
class Sheet:
    """A sheet's modes: angular frequencies, the mass each swings with, and how stretching couples them."""

    omega: tuple[float, ...]
    mode_kg: float
    #: For each pair of modes (i ≥ j), how much it stretches each of the stress terms.
    stretch: tuple[tuple[float, ...], ...]
    #: The same, for each stress term every pair.
    stretch_terms: tuple[tuple[float, ...], ...]


@dataclass(frozen=True)
class Motion:
    """The sheet ``steps`` steps after the beater first touched it."""

    steps: int
    #: Each mode's deflection (m), speed (m/s) and the coupling's acceleration (m/s²).
    q: tuple[float, ...]
    v: tuple[float, ...]
    kick: tuple[float, ...]
    #: The centre's largest deflection so far (m).
    swing_m: float
    #: The energy shares summed up in the reading under way, and the readings done since the beater left.
    pending: tuple[float, ...]
    readings: tuple[tuple[float, ...], ...]


@dataclass(frozen=True)
class GongFigures:
    """What the page shows of a stroke at one moment; the readings are ``None`` until the first is done."""

    seconds: float
    lowest_hz: float
    highest_hz: float
    #: The mean frequency, each mode counted by its share of the energy: in the first reading and in the last.
    first_hz: float | None
    now_hz: float | None
    high_share: float | None
    swing_thicknesses: float
    #: All the sheet's energy (J): moving, bending and stretching.
    energy_j: float


_PAIRS = tuple((i, j) for i in range(len(MODES)) for j in range(i + 1))
_AT = {pair: k for k, pair in enumerate(_PAIRS)}
_ROWS = tuple(tuple(_AT[max(i, j), min(i, j)] for j in range(len(MODES))) for i in range(len(MODES)))
#: Each mode's height at the centre, where the beater strikes: 1 or −1.
_CENTRE = tuple(float((-1) ** ((m + n - 2) // 2)) for m, n in MODES)


def _overlap(wave: int, low: int, high: int, sign: int) -> float:
    """``∫₀¹ [cos (wave−1)πs − cos (wave+1)πs]·½[cos low·πs + sign·cos high·πs] ds``."""

    def mean(k: int, other: int) -> float:
        return 0.0 if k != other else 1.0 if k == 0 else 0.5

    return 0.5 * (mean(wave - 1, low) + sign * mean(wave - 1, high) - mean(wave + 1, low) - sign * mean(wave + 1, high))


def _stiff(one: int, other: int, power: int) -> float:
    """``∫₀¹`` of the stress terms' ``power``-th derivatives' product (over ``π`` to twice that power)."""
    total = 0.0
    for k, a in ((one - 1, 1), (one + 1, -1)):
        for m, b in ((other - 1, 1), (other + 1, -1)):
            if k == m:
                total += a * b * (1.0 if k == 0 else 0.5) * float(k) ** (2 * power)
    return total


def _factors(matrix: list[list[float]]) -> list[list[float]]:
    """Cholesky's lower factor of a symmetric positive matrix."""
    low = [[0.0] * len(matrix) for _ in matrix]
    for i, row in enumerate(matrix):
        for j in range(i + 1):
            rest = row[j] - sum(low[i][k] * low[j][k] for k in range(j))
            low[i][j] = math.sqrt(rest) if i == j else rest / low[j][j]
    return low


@cache
def _stretch() -> tuple[tuple[float, ...], ...]:
    """How each pair of modes stretches the sheet, in terms whose energies simply add up (1/m²)."""
    ax, ay = math.pi / SIDE_X_M, math.pi / SIDE_Y_M
    area = SIDE_X_M * SIDE_Y_M
    terms = [(m, n) for m in STRESS_WAVES for n in STRESS_WAVES]
    low = _factors(
        [
            [
                area
                * (
                    ax**4 * _stiff(m, u, 2) * _stiff(n, w, 0)
                    + 2 * ax**2 * ay**2 * _stiff(m, u, 1) * _stiff(n, w, 1)
                    + ay**4 * _stiff(m, u, 0) * _stiff(n, w, 2)
                )
                for u, w in terms
            ]
            for m, n in terms
        ]
    )
    found = []
    for i, j in _PAIRS:
        (p, r), (q, s) = MODES[i], MODES[j]
        row: list[float] = []
        for k, (m, n) in enumerate(terms):
            sines = _overlap(m, abs(p - q), p + q, -1) * _overlap(n, abs(r - s), r + s, -1)
            cosines = _overlap(m, abs(p - q), p + q, 1) * _overlap(n, abs(r - s), r + s, 1)
            load = area * ax**2 * ay**2 * ((p * p * s * s + r * r * q * q) * sines - 2 * p * r * q * s * cosines)
            row.append((load - sum(low[k][x] * row[x] for x in range(k))) / low[k][k])
        found.append(tuple(row))
    return tuple(found)


@cache
def sheet(thickness_m: float) -> Sheet:
    """The modes of the page's sheet at a thickness: ``ω = √(D/ρh)·[(mπ/a)² + (nπ/b)²]``, ``D = Eh³/12(1 − ν²)``."""
    _within(thickness_m, THICKNESS_M, "the sheet is 0.8 to 1.5 mm thick")
    speed = math.sqrt(YOUNG_PA * thickness_m**2 / (12 * (1 - POISSON**2) * DENSITY_KG_M3))
    return Sheet(
        omega=tuple(speed * ((m * math.pi / SIDE_X_M) ** 2 + (n * math.pi / SIDE_Y_M) ** 2) for m, n in MODES),
        mode_kg=DENSITY_KG_M3 * thickness_m * SIDE_X_M * SIDE_Y_M / 4,
        stretch=_stretch(),
        stretch_terms=tuple(zip(*_stretch(), strict=True)),
    )


def coupling() -> float:
    """The lowest mode's coupling to itself without units, as the 2013 paper tabulates it: ``Γ·(a·b)³``."""
    own = sum(x * x for x in _stretch()[0]) / 2
    return own / (SIDE_X_M * SIDE_Y_M / 4) ** 2 * (SIDE_X_M * SIDE_Y_M) ** 3


def _stress(at: Sheet, q: tuple[float, ...] | list[float]) -> list[float]:
    """The stress terms of a deflected sheet, quadratic in the deflections."""
    pairs = [(q[i] if i == j else 2 * q[i]) * q[j] for i, j in _PAIRS]
    return [math.sumprod(row, pairs) for row in at.stretch_terms]


def _kick(at: Sheet, q: tuple[float, ...] | list[float]) -> tuple[float, ...]:
    """The stretched sheet's pull on every mode, an acceleration, cubic in the deflections."""
    stress = _stress(at, q)
    pull = [math.sumprod(row, stress) for row in at.stretch]
    # E·h/2 over the mode's mass ρ·h·a·b/4: the thickness cancels.
    per_kg = 2 * YOUNG_PA / (DENSITY_KG_M3 * SIDE_X_M * SIDE_Y_M)
    return tuple(-per_kg * math.sumprod([pull[k] for k in row], q) for row in _ROWS)


def push_n(stroke: Stroke, step: int) -> float:
    """The beater's push at a step: a raised cosine, naught once it has left."""
    part = step / (stroke.contact_s * STEPS_PER_S)
    return stroke.force_n / 2 * (1 - math.cos(2 * math.pi * part)) if part < 1 else 0.0


def begin() -> Motion:
    """The sheet at rest as the beater touches it."""
    still = (0.0,) * len(MODES)
    return Motion(0, still, still, still, 0.0, still, ())


def _shares(at: Sheet, q: list[float], v: list[float]) -> list[float]:
    """Each mode's part of the energy of all modes, bending and moving; the stretching belongs to none of them."""
    energies = [b * b + w * w * a * a for a, b, w in zip(q, v, at.omega, strict=True)]
    total = sum(energies)
    return [e / total for e in energies]


def advance(stroke: Stroke, motion: Motion, steps: int) -> Motion:
    """The motion ``steps`` steps on."""
    if steps < 0:
        raise ValueError("the steps are naught or more")
    at = sheet(stroke.thickness_m)
    dt = 1 / STEPS_PER_S
    fade = math.exp(-LOSS_PER_S * dt)
    turns = [math.sqrt(w * w - LOSS_PER_S**2) for w in at.omega]
    cos, sin = [math.cos(d * dt) for d in turns], [math.sin(d * dt) for d in turns]
    # The first reading begins once the beater has left.
    free_from = math.ceil(stroke.contact_s * STEPS_PER_S)
    q, v, kick = list(motion.q), list(motion.v), motion.kick
    swing, pending, readings = motion.swing_m, list(motion.pending), list(motion.readings)
    for step in range(motion.steps, motion.steps + steps):
        push = push_n(stroke, step) / at.mode_kg
        v = [b + dt / 2 * (k + push * c) for b, k, c in zip(v, kick, _CENTRE, strict=True)]
        for i, w in enumerate(at.omega):
            a, b = q[i], v[i]
            q[i] = fade * (a * cos[i] + (b + LOSS_PER_S * a) / turns[i] * sin[i])
            v[i] = fade * (b * cos[i] - (LOSS_PER_S * b + w * w * a) / turns[i] * sin[i])
        kick = _kick(at, q)
        push = push_n(stroke, step + 1) / at.mode_kg
        v = [b + dt / 2 * (k + push * c) for b, k, c in zip(v, kick, _CENTRE, strict=True)]
        swing = max(swing, abs(sum(a * c for a, c in zip(q, _CENTRE, strict=True))))
        if step >= free_from:
            pending = [a + b for a, b in zip(pending, _shares(at, q, v), strict=True)]
            if (step + 1 - free_from) % WINDOW_STEPS == 0:
                readings.append(tuple(x / WINDOW_STEPS for x in pending))
                pending = [0.0] * len(pending)
    return Motion(motion.steps + steps, tuple(q), tuple(v), kick, swing, tuple(pending), tuple(readings))


def deflection_m(motion: Motion, x: float, y: float) -> float:
    """The deflection at a place, both sides counted from 0 to 1."""
    return sum(
        a * math.sin(m * math.pi * x) * math.sin(n * math.pi * y) for a, (m, n) in zip(motion.q, MODES, strict=True)
    )


def brightness_hz(stroke: Stroke, shares: tuple[float, ...]) -> float:
    """The mean frequency of a reading, each mode's note counted by its share of the energy."""
    return sum(s * w for s, w in zip(shares, sheet(stroke.thickness_m).omega, strict=True)) / (2 * math.pi)


def _energy_j(stroke: Stroke, motion: Motion) -> float:
    at = sheet(stroke.thickness_m)
    swinging = sum(b * b + w * w * a * a for a, b, w in zip(motion.q, motion.v, at.omega, strict=True))
    stretching = sum(x * x for x in _stress(at, motion.q))
    return at.mode_kg / 2 * swinging + YOUNG_PA * stroke.thickness_m / 8 * stretching


def figures(stroke: Stroke, motion: Motion) -> GongFigures:
    """What the page shows of a stroke at one moment."""
    omega = sheet(stroke.thickness_m).omega
    now = motion.readings[-1] if motion.readings else None
    return GongFigures(
        seconds=motion.steps / STEPS_PER_S,
        lowest_hz=omega[0] / (2 * math.pi),
        highest_hz=omega[-1] / (2 * math.pi),
        first_hz=brightness_hz(stroke, motion.readings[0]) if motion.readings else None,
        now_hz=brightness_hz(stroke, now) if now else None,
        high_share=sum(s for s, w in zip(now, omega, strict=True) if w >= HIGH_FROM * omega[0]) if now else None,
        swing_thicknesses=motion.swing_m / stroke.thickness_m,
        energy_j=_energy_j(stroke, motion),
    )
