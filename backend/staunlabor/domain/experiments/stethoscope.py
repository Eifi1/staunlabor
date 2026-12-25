"""The heart in a tube (the page ``stethoscope``): what reaches an ear from a patch of skin that body sound moves, through a tube
closed by the ear, and through open air over the same distance.

**The skin** under the bell is a round membrane of radius ``a``, pulled with the tension ``T``, pushed from below by the pressure
of the body's sound, 1 here, since every level is given against it. It bulges by the volume ``C_s`` per pascal, a membrane's
``πa⁴/(8T)`` (from ``T·∇²w = −p``), and swings at ``f₀ = 2.40483/(2πa)·√(T/σ)`` (Wikipedia, "Vibration of a circular membrane"),
here as one damped spring: ``Z_s = (1 − (f/f₀)² + 2iζ·f/f₀)/(iωC_s)``, pressure over flow.

**The tube** is one straight pipe with hard walls, closed at the ear, a sound wave running to and fro in it; at its mouth the
shallow cup of the bell, a small closed air volume. Both answer the skin's flow with pressure. Kirchhoff's damping by the walls
(Rienstra and Hirschberg, eqs. 2.13 and 4.80) weakens and slows the wave. Well below a quarter wave the whole is one air spring,
``C = V/(ρc²)`` (UNSW, "Acoustic compliance"), and the pressure is the same at both ends.

**Open air.** The bare patch pushes air into the half space before the chest: the pressure at the distance ``r`` is ``ρ·f·U/r``, twice
a monopole's (arXiv:2403.13401, eqs. 1 and 3), since a wall sends all of it forward.

**Chosen here, not measured**: the skin's 2 kg a square metre and its damping ``ζ = 0.5``, the bore of 5 mm, the cup's 6 mm of depth,
and what "laid on loosely" and "pressed" mean, 10 and 200 N/m. Flynn, Taberner and Nielsen (2011) found 5.6 to 11.4 N/m in
the arm's skin; no source gives the chest's under a bell.

**Left out**: the fork to two ears, the give of ear canal and eardrum, soft tube walls, leaks, the room's noise, the disc of
plastic as a plate of its own (it is taken as a tighter skin), the air's own load on the bare skin, and how the heart's
sound gets to the skin. No time loop.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass, replace

#: Air at 20 °C: density, speed of sound, viscosity over density, the ratio of its heats, the Prandtl number.
AIR_KG_M3 = 1.2
SOUND_M_S = 343.2
VISCOSITY_M2_S = 1.5e-5
GAMMA = 1.4
PRANDTL = 0.72

#: The tube's bore and the cup's mean depth, chosen.
BORE_M = 0.005
CUP_M = 0.006
#: What swings with the skin, a square metre of it, and its damping as a share of the critical, chosen.
SKIN_KG_M2 = 2.0
DAMPING = 0.5
#: The first zero of the Bessel function J₀: a round membrane's lowest swing.
ROOT = 2.404826

#: The bell laid on loosely and pressed, newtons per metre of edge, chosen.
LOOSE_N_M = 10.0
PRESSED_N_M = 200.0

#: The sliders' ends.
HZ = (20.0, 1000.0)
TENSION_N_M = (5.0, 500.0)
LENGTH_CM = (10.0, 120.0)
BELL_MM = (20.0, 50.0)

#: The low and the high pitches over which "pressing" is averaged, and at how many pitches, evenly by octaves.
LOWS_HZ = (20.0, 100.0)
HIGHS_HZ = (500.0, 1000.0)
SAMPLES = 41


@dataclass(frozen=True)
class Listening:
    """A pitch, how tightly the skin is pulled, how far the ear is (the tube's length) and how wide the bell."""

    hz: float = 50.0
    tension_n_m: float = LOOSE_N_M
    length_cm: float = 60.0
    bell_mm: float = 30.0

    def __post_init__(self) -> None:
        # Written so that not-a-number is refused too.
        if not HZ[0] <= self.hz <= HZ[1]:
            raise ValueError("the pitch is 20 to 1000 Hz")
        if not TENSION_N_M[0] <= self.tension_n_m <= TENSION_N_M[1]:
            raise ValueError("the skin is pulled with 5 to 500 N/m")
        if not LENGTH_CM[0] <= self.length_cm <= LENGTH_CM[1]:
            raise ValueError("the ear is 10 to 120 cm away")
        if not BELL_MM[0] <= self.bell_mm <= BELL_MM[1]:
            raise ValueError("the bell is 20 to 50 mm wide")


@dataclass(frozen=True)
class StethoscopeFigures:
    """Levels in dB against the pressure under the skin: ``ear_db`` at the tube's end, ``open_db`` in open air at the same
    distance, ``lead_db`` the first over the second; ``along_db`` the ear's end over the bell's. ``wave_m`` the wave's length,
    ``skin_hz`` the bare skin's own pitch, ``air_ml`` the air shut in. ``lows_db`` and ``highs_db``: what this tension changes against
    the skin under a bell laid on loosely, the mean over the low and over the high pitches."""

    ear_db: float
    open_db: float
    lead_db: float
    along_db: float
    wave_m: float
    skin_hz: float
    air_ml: float
    wall_db: float
    lows_db: float
    highs_db: float


def _db(ratio: float) -> float:
    return 20 * math.log10(ratio)


def _skin_hz(s: Listening) -> float:
    return ROOT / (math.pi * s.bell_mm / 1000) * math.sqrt(s.tension_n_m / SKIN_KG_M2)


def _skin(s: Listening) -> complex:
    """The skin's pressure over its flow, Pa·s/m³."""
    gives = math.pi * (s.bell_mm / 2000) ** 4 / (8 * s.tension_n_m)
    x = s.hz / _skin_hz(s)
    return complex(1 - x * x, 2 * DAMPING * x) / complex(0, 2 * math.pi * s.hz * gives)


def _wall_np_m(hz: float) -> float:
    """Kirchhoff's damping by the tube's wall, nepers a metre."""
    heat = 1 + (GAMMA - 1) / math.sqrt(PRANDTL)
    return 2 / (BORE_M * SOUND_M_S) * math.sqrt(math.pi * hz * VISCOSITY_M2_S) * heat


def _cup_m3(s: Listening) -> float:
    return math.pi * (s.bell_mm / 2000) ** 2 * CUP_M


def _bore_m2() -> float:
    return math.pi * BORE_M**2 / 4


def _tube(s: Listening) -> tuple[complex, complex]:
    """The bell's pressure over the ear's, and the flow the skin has to give for one pascal at the ear."""
    alpha = _wall_np_m(s.hz)
    omega = 2 * math.pi * s.hz
    along = complex(alpha, omega / SOUND_M_S + alpha) * s.length_cm / 100
    bell = cmath.cosh(along)
    cup = complex(0, omega * _cup_m3(s) / (AIR_KG_M3 * SOUND_M_S**2))
    return bell, _bore_m2() / (AIR_KG_M3 * SOUND_M_S) * cmath.sinh(along) + cup * bell


def ear_db(s: Listening) -> float:
    """What reaches the ear at the tube's end."""
    bell, flow = _tube(s)
    return -_db(abs(bell + _skin(s) * flow))


def open_db(s: Listening) -> float:
    """What the bare patch of skin sends through open air to the same distance."""
    return _db(AIR_KG_M3 * s.hz / (abs(_skin(s)) * s.length_cm / 100))


def _pressed_db(s: Listening, ends: tuple[float, float]) -> float:
    """What this tension changes at the ear against a bell laid on loosely, the mean over the pitches between ``ends``."""
    total = 0.0
    for k in range(SAMPLES):
        at = replace(s, hz=ends[0] * (ends[1] / ends[0]) ** (k / (SAMPLES - 1)))
        total += ear_db(at) - ear_db(replace(at, tension_n_m=LOOSE_N_M))
    return total / SAMPLES


def figures(s: Listening) -> StethoscopeFigures:
    """The page's figures for one setting."""
    ear, bare = ear_db(s), open_db(s)
    metres = s.length_cm / 100
    return StethoscopeFigures(
        ear_db=ear,
        open_db=bare,
        lead_db=ear - bare,
        along_db=-_db(abs(_tube(s)[0])),
        wave_m=SOUND_M_S / s.hz,
        skin_hz=_skin_hz(s),
        air_ml=(_cup_m3(s) + _bore_m2() * metres) * 1e6,
        wall_db=_db(math.e) * _wall_np_m(s.hz) * metres,
        lows_db=_pressed_db(s, LOWS_HZ),
        highs_db=_pressed_db(s, HIGHS_HZ),
    )
