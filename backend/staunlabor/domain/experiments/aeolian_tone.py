"""Wires that sing in the wind (the page ``aeolian``): how high, and which of the wire's own notes the wind meets.

The exhibit is a stretched wire across a steady wind. Behind it vortices leave by turns above and below, and each pair is
one push up and one down: that beat is the tone.

**The tone** (:func:`figures`). ``f = St·v/d`` with Rayleigh's law of 1915, ``St = 0.195·(1 − 20.1/Re)``, ``Re = v·d/ν``,
drawn from Strouhal's wires in air and Rayleigh's own trials in water (as J. E. Wesfreid's review of Bénard's work gives
it, arXiv 1712.07039). So ``f = (0.195/d)·(v − 20.1·ν/d)``, a straight line in the wind. Neither the wire's length nor its
tension stands in it, which is what Strouhal found in 1878 (Rayleigh, *The Theory of Sound* II, § 372). Below ``Re ≈ 47``
no vortices leave (Wikipedia, "Kármán vortex street") and the page is silent.

**The wire's own notes.** A taut wire has ``f_n = n·c/(2L)``, ``c = √(T/μ)`` the speed of a wave along it. Where the wind's
tone coincides with one of them "the sound is greatly reinforced" (Rayleigh). The page says so within a quarter tone,
which is its own choice: how wide the band is depends on the wire's swing and the Reynolds number, and no number for a
singing wire was found.

Left out: how loud it is; that a swinging wire holds the vortices at its own beat (lock-in); gusts, and wind that does not
blow straight across; the wire's stiffness, sag and damping; a stranded cable's rough skin. Other measurements put the
Strouhal number up to 12 % higher (Roshko 1954, the page ``vortex``) or 5 % lower (Strouhal's plain 0.185 in a brisk wind).
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Rayleigh's law of 1915: the share it tends to, and its viscous term.
RAYLEIGH_ST = 0.195
RAYLEIGH_A = 20.1
#: Strouhal's plain rule of 1878, ``f = 0.185·v/d``.
PLAIN_ST = 0.185
#: Below this Reynolds number nothing is shed.
ONSET_RE = 47.0
#: Air at 20 °C: the kinematic viscosity, m²/s (table A-9, Penn State; as ``dew_point`` has it).
AIR_M2_S = 1.516e-5
#: A quarter tone, the page's own choice for "meets one of its notes".
NEAR = 2 ** (1 / 24) - 1

#: What the page's sliders span.
DIAMETERS_MM = (0.1, 40.0)
WINDS_MS = (0.0, 15.0)
LENGTHS_M = (0.3, 400.0)
WAVES_MS = (50.0, 400.0)


@dataclass(frozen=True)
class Wire:
    diameter_mm: float = 2.0
    wind_ms: float = 5.0
    length_m: float = 10.0
    #: The speed of a wave along the wire, ``√(T/μ)``: the tauter, the faster.
    wave_ms: float = 200.0

    def __post_init__(self) -> None:
        for name, value, (low, high) in (
            ("the wire's diameter, mm,", self.diameter_mm, DIAMETERS_MM),
            ("the wind, m/s,", self.wind_ms, WINDS_MS),
            ("the wire's length, m,", self.length_m, LENGTHS_M),
            ("the wave's speed, m/s,", self.wave_ms, WAVES_MS),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"{name} is {low:g} to {high:g}")


@dataclass(frozen=True)
class WireFigures:
    reynolds: float
    #: The wind from which vortices leave this wire.
    onset_ms: float
    #: The wire's lowest own note, and so the step from each to the next.
    own_hz: float
    #: None of what follows without vortices: the Strouhal number, the tone, and Strouhal's plain rule for it.
    strouhal: float | None
    hz: float | None
    plain_hz: float | None
    #: How far the wind goes during one beat.
    path_mm: float | None
    #: The own note next to the tone, how far the tone lies above it (a share), and whether they meet.
    note: int | None
    note_hz: float | None
    off: float | None
    meets: bool
    #: The wind that would sound exactly this note, none if it lies outside the slider or sheds nothing.
    note_wind_ms: float | None


def _note_wind_ms(hz: float, diameter_m: float) -> float | None:
    """The law solved for the wind."""
    wind = hz * diameter_m / RAYLEIGH_ST + RAYLEIGH_A * AIR_M2_S / diameter_m
    sheds = wind * diameter_m / AIR_M2_S >= ONSET_RE
    return wind if sheds and wind <= WINDS_MS[1] else None


def figures(wire: Wire) -> WireFigures:
    """Everything the page shows of one wire in one wind."""
    diameter = wire.diameter_mm / 1000
    reynolds = wire.wind_ms * diameter / AIR_M2_S
    onset = ONSET_RE * AIR_M2_S / diameter
    own = wire.wave_ms / (2 * wire.length_m)
    if reynolds < ONSET_RE:
        return WireFigures(reynolds, onset, own, None, None, None, None, None, None, None, False, None)
    strouhal = RAYLEIGH_ST * (1 - RAYLEIGH_A / reynolds)
    hz = strouhal * wire.wind_ms / diameter
    note = max(1, math.floor(hz / own + 0.5))
    note_hz = note * own
    off = hz / note_hz - 1
    return WireFigures(
        reynolds=reynolds,
        onset_ms=onset,
        own_hz=own,
        strouhal=strouhal,
        hz=hz,
        plain_hz=PLAIN_ST * wire.wind_ms / diameter,
        path_mm=wire.wind_ms / hz * 1000,
        note=note,
        note_hz=note_hz,
        off=off,
        meets=max(hz / note_hz, note_hz / hz) <= 1 + NEAR,
        note_wind_ms=_note_wind_ms(note_hz, diameter),
    )
