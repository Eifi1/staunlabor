"""A voice breaks a glass: a wine glass sung at with its own note, louder or softer, on pitch or beside it.

**The glass.** Its rim swings in its lowest bending mode, from a circle to an ellipse and across (the singing glass, ``glass.py``,
has that mode itself). Its own note is French's formula as Skeldon, Nadeau and Adams give it (*American Journal of Physics* 66,
851, 1998, Eq. (8)), with their glass: a wall of 1 mm, a rim of 3 cm radius, 60 GPa and 2700 kg/m³ (they print "2.7 kg m⁻³", a
slip for 2.7 g/cm³). The bowl's even part is taken as 6.7 cm high, two thirds of a 10 cm bowl.

**How it builds up** (:func:`moment`). One damped spring pushed by a steady tone. Beside its own note the swing settles at
``1/√(1 + (2Q·Δf/f)²)`` of the swing on the note, and it builds up as ``|1 − e^(−t/τ + 2πi·Δf·t)|`` with ``τ = Q/(πf)``
(their Eq. (4)); beside the note the two tones beat, so the first swell is up to twice what stays.

**How loud** is the one thing measured, not worked out: thin-walled glasses "shatter typically when SPL = 125 dB", the weakest at
"not much more than 2 mm" from peak to peak. The engine puts the two together for a quality of 3000. The swing goes with the
sound's pressure, with the quality, and with the wall as ``1/a³``, the bending stiffness of a wall.

**What the rim bears.** Bending it by ``A`` changes its curvature by ``3A/R²``, which stretches the wall's surface: ``σ =
E·(a/2)·3A/R²``. It breaks where a scratch of depth ``c`` meets ``σ = K/(1.122·√(πc))``, the edge crack of fracture mechanics.

**Left out**: the note falls by 1 to 2 Hz as the swing grows (measured in the same paper), more than the resonance is wide; here the
singer follows it, and "beside the note" is counted from the note the glass has at that moment. Also: how sound reaches a glass of
another size or note, the second, slightly different note of a glass not quite round, scratches that grow, water in the glass.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: The glass of Skeldon, Nadeau and Adams: Young's modulus, density, the rim's radius, and the even part of the bowl's height.
YOUNG_PA = 60e9
DENSITY_KG_M3 = 2700.0
RADIUS_M = 0.03
HEIGHT_M = 0.067
#: The measured pair that sets how loud: at this level a glass of this quality and wall ends up swinging this far, peak to peak.
REF_DB = 125.0
REF_SWING_MM = 2.0
REF_QUALITY = 3000.0
REF_WALL_MM = 1.0
#: Soda–lime glass's fracture toughness (Wiederhorn, 1974) and the edge crack's factor.
TOUGHNESS = 0.75e6
EDGE = 1.122
#: How long the tone is held: assumed, a long breath.
HOLD_S = 10.0
#: The sliders' ends.
LEVEL_DB = (80.0, 140.0)
OFF_HZ = (-10.0, 10.0)
QUALITY = (500.0, 5000.0)
WALL_MM = (0.5, 2.0)
SCRATCH_UM = (3.0, 100.0)
_HALVINGS = 60


@dataclass(frozen=True)
class Song:
    #: The sound at the glass, dB.
    level_db: float = 105.0
    #: How far the tone lies beside the glass's own note, Hz.
    off_hz: float = 0.0
    #: The quality Q: how long the glass rings.
    quality: float = 3000.0
    wall_mm: float = 1.0
    #: The deepest scratch at the rim.
    scratch_um: float = 15.0

    def __post_init__(self) -> None:
        if not LEVEL_DB[0] <= self.level_db <= LEVEL_DB[1]:
            raise ValueError("the sound at the glass has 80 to 140 dB")
        if not OFF_HZ[0] <= self.off_hz <= OFF_HZ[1]:
            raise ValueError("the tone lies at most 10 Hz beside the glass's own")
        if not QUALITY[0] <= self.quality <= QUALITY[1]:
            raise ValueError("a glass's quality is 500 to 5000")
        if not WALL_MM[0] <= self.wall_mm <= WALL_MM[1]:
            raise ValueError("the wall is 0.5 to 2 mm thick")
        if not SCRATCH_UM[0] <= self.scratch_um <= SCRATCH_UM[1]:
            raise ValueError("the scratch is 3 to 100 micrometres deep")


@dataclass(frozen=True)
class Moment:
    #: The rim's swing, peak to peak, and the stress at its surface.
    swing_mm: float
    stress_mpa: float


@dataclass(frozen=True)
class GlassbreakFigures:
    #: The glass's own note, how wide its resonance is, and how long it rings (to 1/e).
    own_hz: float
    width_hz: float
    ring_s: float
    #: The stress at which the scratch runs.
    bears_mpa: float
    #: When it breaks, if it does while the tone is held.
    break_s: float | None
    #: Where it ends: at the break, or at the largest swing while the tone is held.
    end_s: float
    swing_mm: float
    stress_mpa: float
    #: The level that would just break it with this tone.
    needed_db: float


def own_hz(wall_mm: float) -> float:
    """French's formula for the lowest mode, ``n = 2``."""
    shape = (9 + (RADIUS_M / HEIGHT_M) ** 4) / 1.25
    return math.sqrt(3 * YOUNG_PA / DENSITY_KG_M3) * wall_mm / 1000 / RADIUS_M**2 * math.sqrt(shape) / (12 * math.pi)


def ring_s(song: Song) -> float:
    return song.quality / (math.pi * own_hz(song.wall_mm))


def settled_mm(song: Song) -> float:
    """The swing, peak to peak, that a tone held for ever would settle at, were the glass unbreakable."""
    loud = 10 ** ((song.level_db - REF_DB) / 20)
    glass = song.quality / REF_QUALITY * (REF_WALL_MM / song.wall_mm) ** 3
    beside = 2 * song.quality * song.off_hz / own_hz(song.wall_mm)
    return REF_SWING_MM * loud * glass / math.sqrt(1 + beside**2)


def stress_mpa(swing_mm: float, wall_mm: float) -> float:
    """The stress at the wall's surface where the rim swings most: ``E·(a/2)·3A/R²``, ``A`` half the swing."""
    bent = 3 * (swing_mm / 2000) / RADIUS_M**2
    return YOUNG_PA * (wall_mm / 2000) * bent / 1e6


def bears_mpa(scratch_um: float) -> float:
    return TOUGHNESS / (EDGE * math.sqrt(math.pi * scratch_um * 1e-6)) / 1e6


def moment(song: Song, t_s: float) -> Moment:
    """The rim ``t_s`` after the tone began, as if it could not break; naught before."""
    if not math.isfinite(t_s):
        raise ValueError("the time is a number")
    t = max(0.0, t_s)
    faded = math.exp(-t / ring_s(song))
    beat = math.cos(2 * math.pi * song.off_hz * t)
    swing = settled_mm(song) * math.sqrt(max(0.0, 1 - 2 * faded * beat + faded**2))
    return Moment(swing, stress_mpa(swing, song.wall_mm))


def _peak_s(song: Song) -> float:
    """When the swing is largest while the tone is held: at the end, or at the top of the first swell beside the note."""
    turn = 2 * math.pi * abs(song.off_hz)
    if turn * HOLD_S < 1e-9:
        return HOLD_S
    tau = ring_s(song)
    low, high = 0.0, math.pi / turn
    for _ in range(_HALVINGS):
        t = (low + high) / 2
        rising = math.cos(turn * t) + turn * tau * math.sin(turn * t) > math.exp(-t / tau)
        low, high = (t, high) if rising else (low, t)
    return min(HOLD_S, high)


def figures(song: Song) -> GlassbreakFigures:
    """The page's numbers. Up to its largest swing the rim only ever swings wider, so the break is found by halving."""
    bears = bears_mpa(song.scratch_um)
    peak = _peak_s(song)
    most = moment(song, peak).stress_mpa
    broken = None
    if most >= bears:
        low, high = 0.0, peak
        for _ in range(_HALVINGS):
            t = (low + high) / 2
            low, high = (low, t) if moment(song, t).stress_mpa >= bears else (t, high)
        broken = high
    end = moment(song, peak if broken is None else broken)
    note = own_hz(song.wall_mm)
    return GlassbreakFigures(
        own_hz=note,
        width_hz=note / song.quality,
        ring_s=ring_s(song),
        bears_mpa=bears,
        break_s=broken,
        end_s=HOLD_S if broken is None else broken,
        swing_mm=end.swing_mm,
        stress_mpa=end.stress_mpa,
        needed_db=song.level_db + 20 * math.log10(bears / most),
    )
