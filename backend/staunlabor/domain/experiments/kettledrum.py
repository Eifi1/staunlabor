"""The drum with a note: why a kettledrum has a pitch, and what the air on both sides of its head has to do with it.

The exhibit is a round head stretched over a closed kettle and struck about 10 cm from the rim (Wikipedia, "Timpani").
By itself such a membrane has tones that fit no harmonic series, as the page ``drum`` shows. Here it has to move the
air above and below, and the air shifts them.

**The modes** (:data:`MODES`). The lowest swing with ``m`` nodal diameters and no nodal ring but the rim, ``m`` from 0 to
5: ``u = J_m(j·r/a)·cos(m·φ)``, ``j`` the first zero of ``J_m``. Rossing's article (*Physics Today*, March 1992) names the
five with ``m ≥ 1`` as those that make the note, their tones nearly ``2 : 3 : 4 : 5 : 6``.

**The air as a load** (:func:`_outside`). The head lies in an endless rigid plane, as Packer's thesis (Durham, 1993) and
Christian and others assume. Air over a plane that swings with the wavenumber ``κ/a`` at the angular frequency ``ω``
follows as a mass if ``κ > k = ω·a/c_L`` and carries sound away if ``κ < k``. Summed over the wavenumbers in the mode's
shape (its Hankel transform, ``j·J_{m+1}(j)·J_m(κ)/(j² − κ²)``), one side of the head carries the extra mass
``ρ·a·B`` per area, ``B = 2j²·∫_k^∞ J_m(κ)²/(κ² − j²)² · κ/√(κ² − k²) dκ``. With ``κ² = k² + u²`` the integrand is an even
entire function of ``u`` that holds no wave shorter than π, so equal steps of two sum it exactly up to the cut.

**The sound carried off** (:func:`_radiated`). The same integral from 0 to ``k``, with ``√(k² − κ²)``, is the resistance
``R``: the swing falls as ``e^(−γt)``, ``γ = ρ·a·ω·R/(2(σ + μ))``, and is 60 dB down after ``ln(1000)/γ``.

**The kettle** (:func:`_inside`). A rigid cylinder of the head's radius, closed at the depth ``L``, as in the thesis. The air
in it moves in the cylinder's own shapes ``J_m(y·r/a)``, ``y`` the zeros of ``J_m'``, each weighing ``coth(qL)/q``,
``q = √(y² − k²)``. For ``m = 0`` the first is ``y = 0``, the whole column squeezed: there the sum is negative, a spring. The
kettle is shut, so it carries no sound away.

**The tone** (:func:`_tone`) solves ``ω²·(σ + μ(ω)) = T·j²/a²`` for the lowest ``ω``, below the kettle's own first
resonance for that ``m``, by halving. The mode's shape is taken as the bare membrane's (Rayleigh's way); the thesis mixes
three shapes and finds 172, 261 and 344 Hz for its 64 cm drum where this gives 180, 272 and 359.

**The blow** (:func:`figures`). A short push at one point gives a mode the energy ``J_m(j·r₀/a)²/(N·(σ + μ))``, ``N`` its square
over the disc (the drum's ``norm_sq``), and ``2γ`` times the energy is the sound it gives off. Derived.

**What it leaves out.** Modes with a nodal ring, which sound in the first tenths of a second; losses other than sound. For that,
and for the bare head's shape in every mode, the high modes ring too long here: (5, 1) 44 s, where 2.6 were measured and
Christian and others calculate 16.2 from the sound alone (Packer's tables 7.2 and 6.1); which simplification does how much
was not traced. Also: the head's stiffness; the round bottom; the small hole; the room; a head stretched by a hard blow; the
mallet's size and softness.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import cache

from staunlabor.domain.experiments.drum_membrane import bessel_zero, norm_sq

#: The thesis's drum: a head 64 cm across, of Mylar, kilograms a square metre.
RADIUS_M = 0.32
DENSITY_KG_M2 = 0.262
#: Air at 20 °C: its density and the speed of sound (Wikipedia, "Density of air", "Speed of sound").
AIR_KG_M3 = 1.204
SOUND_M_S = 343.0

#: The modes' nodal diameters, none with an inner ring.
MODES = (0, 1, 2, 3, 4, 5)
SURROUNDS = ("none", "wall", "kettle")
#: What a page may set: N/m, cm from the middle, cm, s.
TENSIONS_N_M = (3000.0, 9000.0)
STRIKES_CM = (0.0, 30.0)
DEPTHS_CM = (10.0, 80.0)
TIMES_S = (0.0, 3.0)

#: Steps round half a turn for Bessel's integral; the outer integral's step and cut; the inner one's pieces (Simpson);
#: the cylinder's shapes counted; how often a bracket is halved.
_ROUND = 40
_STEP = 2.0
_CUT = 40.0
_PIECES = 24
_SHAPES = 8
_HALVINGS = 50


@dataclass(frozen=True)
class Drum:
    #: What the head has around it: no air at all; a wall it is set in, open on both sides; a kettle under it.
    surround: str = "kettle"
    #: T: the tension, newtons per metre of edge.
    tension_n_m: float = 5360.0
    #: How far from the middle the mallet lands, cm: 10 cm from the rim.
    strike_cm: float = 22.0
    #: L: the depth of the kettle, a cylinder here, cm.
    depth_cm: float = 38.0
    #: Since the blow, s.
    time_s: float = 0.0

    def __post_init__(self) -> None:
        if self.surround not in SURROUNDS:
            raise ValueError(f"the head's surround is one of {', '.join(SURROUNDS)}")
        spans = (
            ("tension, N/m,", self.tension_n_m, TENSIONS_N_M),
            ("strike, cm from the middle,", self.strike_cm, STRIKES_CM),
            ("kettle's depth, cm,", self.depth_cm, DEPTHS_CM),
            ("time, s,", self.time_s, TIMES_S),
        )
        for name, value, (lo, hi) in spans:
            if not lo <= value <= hi:
                raise ValueError(f"the {name} is {lo:g} to {hi:g}")


def _bessel(m: int, x: float) -> float:
    """``J_m(x)``, Bessel's integral over half a turn, by equal steps: beyond any rounding for ``x`` to 45."""
    total = 0.5 * (1 + (-1) ** m)
    for i in range(1, _ROUND):
        angle = math.pi * i / _ROUND
        total += math.cos(m * angle - x * math.sin(angle))
    return total / _ROUND


def _slope(m: int, x: float) -> float:
    """``J_m'(x)``."""
    return -_bessel(1, x) if m == 0 else 0.5 * (_bessel(m - 1, x) - _bessel(m + 1, x))


@cache
def _flat(m: int) -> tuple[float, ...]:
    """The first zeros of ``J_m'``, where a shape is level at the kettle's wall; for ``m = 0`` the first is 0."""
    found = [0.0] if m == 0 else []
    lo, step = 0.25, 0.5
    before = _slope(m, lo)
    while len(found) < _SHAPES:
        after = _slope(m, lo + step)
        if (after > 0) != (before > 0):
            a, b = lo, lo + step
            for _ in range(_HALVINGS):
                mid = 0.5 * (a + b)
                if (_slope(m, mid) > 0) == (before > 0):
                    a = mid
                else:
                    b = mid
            found.append(0.5 * (a + b))
        lo, before = lo + step, after
    return tuple(found)


def _spectrum(m: int, kappa: float) -> float:
    """``2j²·J_m(κ)²/(κ² − j²)²``: how much of the wavenumber ``κ`` the mode's shape holds; its limit at ``κ = j``."""
    j = bessel_zero(m, 1)
    if abs(kappa - j) < 1e-7:
        return 0.5 * _bessel(m + 1, j) ** 2
    return 2 * (j * _bessel(m, kappa) / (kappa * kappa - j * j)) ** 2


def _outside(m: int, k: float) -> float:
    """``B`` of the open air on one side."""
    steps = round(_CUT / _STEP)
    return _STEP * (0.5 * _spectrum(m, k) + sum(_spectrum(m, math.hypot(k, i * _STEP)) for i in range(1, steps + 1)))


def _radiated(m: int, k: float) -> float:
    """``R`` of the open air on one side, ``κ = k·sin θ``."""
    piece = math.pi / 2 / _PIECES
    total = 0.0
    for i in range(1, _PIECES + 1):
        kappa = k * math.sin(i * piece)
        total += (1 if i == _PIECES else 4 if i % 2 else 2) * _spectrum(m, kappa) * kappa
    return total * piece / 3


def _inside(m: int, k: float, depth: float) -> float:
    """``B`` of the air in a kettle ``depth`` radii deep: below nought where it is a spring."""
    j = bessel_zero(m, 1)
    total = 0.0
    for y in _flat(m):
        share = 4 * (j / (j * j - y * y)) ** 2 / (1 - (m / y) ** 2 if m else 1)
        if y == 0:
            total -= share / (k * math.tan(k * depth))
        else:
            q = math.sqrt(y * y - k * k)
            total += share / (q * math.tanh(q * depth))
    return total


def _load(m: int, k: float, drum: Drum) -> float:
    """``B`` of the air on both sides."""
    out = _outside(m, k)
    return 2 * out if drum.surround == "wall" else out + _inside(m, k, drum.depth_cm / 100 / RADIUS_M)


@dataclass(frozen=True)
class _Tone:
    hz: float
    #: μ: the air's mass per area of head, below nought where the kettle's air is a spring.
    air_kg_m2: float
    #: γ: how fast the swing dies.
    fall_per_s: float


@cache
def _tone(m: int, surround: str, tension: float, depth_cm: float) -> _Tone:
    drum = Drum(surround=surround, tension_n_m=tension, depth_cm=depth_cm)
    to_hz = SOUND_M_S / (2 * math.pi * RADIUS_M)
    #: k of the bare membrane.
    bare = bessel_zero(m, 1) * math.sqrt(tension / DENSITY_KG_M2) / SOUND_M_S
    if surround == "none":
        return _Tone(bare * to_hz, 0.0, 0.0)
    heavy = AIR_KG_M3 * RADIUS_M / DENSITY_KG_M2
    # The kettle's own first resonance of this kind: the air's load grows without end below it.
    top = bare if surround == "wall" else _flat(m)[0] if m else min(math.pi * RADIUS_M * 100 / depth_cm, _flat(0)[1])
    lo, hi = 0.0, top
    for _ in range(_HALVINGS):
        k = 0.5 * (lo + hi)
        if k * k * (1 + heavy * _load(m, k, drum)) < bare * bare:
            lo = k
        else:
            hi = k
    k = 0.5 * (lo + hi)
    air = heavy * _load(m, k, drum)
    sides = 2 if surround == "wall" else 1
    fall = heavy * k * SOUND_M_S / RADIUS_M * sides * _radiated(m, k) / (2 * (1 + air))
    return _Tone(k * to_hz, air * DENSITY_KG_M2, fall)


@dataclass(frozen=True)
class DrumheadFigures:
    #: One of each for every mode of :data:`MODES`: its tone; the air it carries, per area (below nought: a spring).
    tones_hz: tuple[float, ...]
    air_kg_m2: tuple[float, ...]
    #: The tone over half of the principal tone's, (1, 1): 2 : 3 : 4 : 5 : 6 would be a harmonic series.
    parts: tuple[float, ...]
    #: Until a mode's sound is 60 dB down; none without air.
    ring_s: tuple[float | None, ...]
    #: Its sound now, dB against the strongest at the blow; none where nothing sounds.
    level_db: tuple[float | None, ...]
    #: The strongest now, its nodal diameters; none where nothing sounds.
    loudest: int | None
    #: How far the farthest of (2, 1) to (5, 1) lies from the harmonic series on (1, 1), semitones.
    off_semitones: float


def figures(drum: Drum) -> DrumheadFigures:
    """The page's numbers."""
    tones = [_tone(m, drum.surround, drum.tension_n_m, drum.depth_cm) for m in MODES]
    parts = tuple(2 * tone.hz / tones[1].hz for tone in tones)
    sounds: list[float] = []
    for m, tone in zip(MODES, tones, strict=True):
        shape = _bessel(m, bessel_zero(m, 1) * drum.strike_cm / 100 / RADIUS_M)
        # Struck in the middle, a mode with a nodal diameter gets nothing: rounding must not make it something.
        energy = 0.0 if m and drum.strike_cm == 0 else shape**2 / (norm_sq(m, 1) * (DENSITY_KG_M2 + tone.air_kg_m2))
        sounds.append(2 * tone.fall_per_s * energy)
    most = max(sounds)
    levels = tuple(
        10 * math.log10(sound / most) - 20 * math.log10(math.e) * tone.fall_per_s * drum.time_s if sound > 0 else None
        for sound, tone in zip(sounds, tones, strict=True)
    )
    heard = [(level, m) for level, m in zip(levels, MODES, strict=True) if level is not None]
    return DrumheadFigures(
        tones_hz=tuple(tone.hz for tone in tones),
        air_kg_m2=tuple(tone.air_kg_m2 for tone in tones),
        parts=parts,
        ring_s=tuple(math.log(1000) / tone.fall_per_s if tone.fall_per_s > 0 else None for tone in tones),
        level_db=levels,
        loudest=max(heard)[1] if heard else None,
        off_semitones=max(abs(12 * math.log2(parts[m] / (m + 1))) for m in MODES[2:]),
    )
