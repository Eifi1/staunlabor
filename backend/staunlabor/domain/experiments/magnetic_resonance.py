"""The echo out of the water (the page ``mri``): what a magnetic resonance scanner listens to.

The nucleus of every hydrogen atom, a proton, is a small magnet that turns in a magnetic field,
``f = γ/(2π)·B`` (CODATA 2022: 42.577 MHz a tesla). Only the sum over very many of them is
modelled here, the magnetisation, and for that Bloch's equations hold (Wikipedia, "Bloch
equations": "These equations are not microscopic"). Everything is told in the frame that turns
along at the mean pitch: ``x`` is where the arrows lie right after the first pulse, ``y`` the way
they run ahead, ``z`` the field. All lengths are shares of the magnetisation at rest.

**The crowd** (:func:`excess`). Along the field stand only few more protons than against it: by
Boltzmann's distribution the share ``tanh(h·f/(2kT))``, 4.9 in a million at 1.5 T and 37 °C.

**The first pulse** (:func:`pulse_ut`) tips all arrows by 90° across the field. It takes a field
that turns along with them; the pulses are taken as instantaneous.

**The fan** (:func:`arrow`, :func:`signal`). The field is not everywhere the same, so some arrows
turn faster than others. The unevenness is taken as a rectangle, as Hahn's own simple case is:
every field between two ends equally frequent, ``uneven_ppm`` from end to end. The mean of the
arrows is then ``sin(πWt)/(πWt)``, ``W = uneven·f`` (derived), times the tissue's own
``e^(−t/T₂)``.

**The echo.** After the time ``τ`` a second pulse turns the fan about ``x`` by ``θ``. At 180° who
ran ahead lies as far behind and keeps its pace, so that all are together again at ``2τ``: Hahn
(*Phys. Rev.* 80, 580, 1950) found the echo with two like pulses, Carr and Purcell (*Phys. Rev.*
94, 630, 1954) explain it with 90° and 180°, as here (their pulse turns about the axis across, and
their echo comes on the opposite side; its height is the same). A pulse by ``θ`` brings back
``sin²(θ/2)`` (derived; at 90° Hahn's one half). What ``T₂`` has taken stays lost.

**The picture** (:func:`picture`). While the echo is there, a gradient lays the pitch out along a
line of 200 mm, so the echo is the Fourier transform of what lies there and :data:`SAMPLES`
readings of it, added up, give the row back. How bright a tissue is follows from its ``T₁`` and
``T₂``, the repetition time and the echo time, ``(1 − e^(−TR/T₁))·e^(−TE/T₂)``. The times are
Wikipedia's table for 1.5 T ("Relaxation (NMR)"; the fluid's ranges by their middle); the row
through the head is made up.

**What it leaves out.** That the water moves (diffusion makes the echoes of a long wait smaller:
Hahn and Carr and Purcell measured it), pulses that take time, noise, the different share of
water in the tissues, the unevenness while the picture is read, the second pulse's effect on the
next repetition, bone, skin and fat, and the other two directions of a real picture.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass

#: The proton's gyromagnetic ratio over 2π, MHz a tesla (CODATA 2022); Planck's and
#: Boltzmann's constants, exact in the SI.
GAMMA_MHZ_T = 42.577478461
PLANCK = 6.62607015e-34
BOLTZMANN = 1.380649e-23
#: The field the table of times is for, T, and the body's temperature, K (37 °C).
FIELD_T = 1.5
BODY_K = 310.15
#: The gradient the row is read with, mT/m, and how long the pulse of :func:`pulse_ut` lasts, ms.
GRADIENT_MT_M = 10.0
PULSE_MS = 1.0

#: T₁ and T₂ in ms at 1.5 T.
T1_MS = {"white": 780.0, "grey": 920.0, "fluid": 4350.0}
T2_MS = {"white": 90.0, "grey": 100.0, "fluid": 2200.0}
TISSUES = ("white", "grey", "fluid")

#: The made-up row through a head, mm from its middle: from, to, what lies there.
ROW = (
    (-80.0, -74.0, "fluid"),
    (-74.0, -64.0, "grey"),
    (-64.0, -12.0, "white"),
    (-12.0, 12.0, "fluid"),
    (12.0, 64.0, "white"),
    (64.0, 74.0, "grey"),
    (74.0, 80.0, "fluid"),
)
#: The row's whole length, mm, how many readings of the echo make the picture (odd: as many
#: before the echo's height as after it) and how many places are drawn, one every mm.
SPAN_MM = 200.0
SAMPLES = 101
PLACES = 201

#: The bounds: the second pulse's moment, the repetition, the unevenness, the time looked at.
LEAST_TAU_MS = 5.0
MOST_TAU_MS = 90.0
LEAST_TR_MS = 200.0
MOST_TR_MS = 6000.0
MOST_UNEVEN_PPM = 3.0
WINDOW_MS = 200.0


@dataclass(frozen=True)
class Scan:
    #: The tissue whose arrows are watched.
    tissue: str = "grey"
    #: How uneven the field is from end to end, millionths.
    uneven_ppm: float = 1.0
    #: The second pulse: when, ms after the first, and by how many degrees it turns.
    tau_ms: float = 50.0
    flip_deg: float = 180.0
    #: The repetition time of the picture, ms.
    tr_ms: float = 4000.0

    def __post_init__(self) -> None:
        if self.tissue not in TISSUES:
            raise ValueError("the tissue is white matter, grey matter or the fluid")
        if not (math.isfinite(self.uneven_ppm) and 0 <= self.uneven_ppm <= MOST_UNEVEN_PPM):
            raise ValueError(f"the field is uneven by 0 to {MOST_UNEVEN_PPM:g} millionths")
        if not (math.isfinite(self.tau_ms) and LEAST_TAU_MS <= self.tau_ms <= MOST_TAU_MS):
            raise ValueError(f"the second pulse comes after {LEAST_TAU_MS:g} to {MOST_TAU_MS:g} ms")
        if not (math.isfinite(self.flip_deg) and 0 <= self.flip_deg <= 180):
            raise ValueError("the second pulse turns by 0 to 180 degrees")
        if not (math.isfinite(self.tr_ms) and LEAST_TR_MS <= self.tr_ms <= MOST_TR_MS):
            raise ValueError(f"the scan repeats after {LEAST_TR_MS:g} to {MOST_TR_MS:g} ms")


def _time(t_ms: float) -> None:
    if not (math.isfinite(t_ms) and 0 <= t_ms <= WINDOW_MS):
        raise ValueError(f"the scan is watched for 0 to {WINDOW_MS:g} ms")


def larmor_mhz(field_t: float) -> float:
    """``f = γ/(2π)·B``: how many million times a second a proton turns in the field."""
    if not (math.isfinite(field_t) and 0 < field_t <= 25):
        raise ValueError("the field is above 0 and at most 25 T")
    return GAMMA_MHZ_T * field_t


def excess(field_t: float) -> float:
    """``tanh(h·f/(2kT))``: how many more protons stand along the field than against it, as a
    share of all, at the body's temperature."""
    return math.tanh(PLANCK * larmor_mhz(field_t) * 1e6 / (2 * BOLTZMANN * BODY_K))


def pulse_ut() -> float:
    """``B₁ = (1/4)/(γ/(2π)·t)``: the turning field that tips the arrows by a quarter turn in
    :data:`PULSE_MS`, µT."""
    return 0.25 / (GAMMA_MHZ_T * PULSE_MS * 1e-3)


def pitch_hz_mm() -> float:
    """How much higher the pitch is one mm further along the gradient."""
    return GAMMA_MHZ_T * GRADIENT_MT_M


def width_hz(s: Scan) -> float:
    """``W``: the pitches' spread from the slowest arrow to the fastest."""
    return s.uneven_ppm * larmor_mhz(FIELD_T)


def _sinc(x: float) -> float:
    return 1.0 if x == 0 else math.sin(math.pi * x) / (math.pi * x)


def _after(s: Scan, t_ms: float) -> tuple[float, float, float]:
    """What the second pulse makes of the arrows: the share that runs on as before, the share
    turned over, and what it tips over of the part that had grown back along the field."""
    half = math.radians(s.flip_deg) / 2
    faded = math.exp(-t_ms / T2_MS[s.tissue])
    back = 1 - math.exp(-s.tau_ms / T1_MS[s.tissue])
    tipped = back * math.sin(2 * half) * math.exp(-(t_ms - s.tau_ms) / T2_MS[s.tissue])
    return faded * math.cos(half) ** 2, faded * math.sin(half) ** 2, tipped


def arrow(s: Scan, place: float, t_ms: float) -> tuple[float, float]:
    """An arrow's ``(x, y)`` seen along the field, ``t_ms`` after the first pulse: ``place`` from
    −1, the slowest, to 1, the fastest."""
    _time(t_ms)
    if not (math.isfinite(place) and -1 <= place <= 1):
        raise ValueError("an arrow's place is between -1, the slowest, and 1, the fastest")
    turn = math.pi * place * width_hz(s) / 1000
    if t_ms < s.tau_ms:
        z = cmath.rect(math.exp(-t_ms / T2_MS[s.tissue]), turn * t_ms)
    else:
        on, over, tipped = _after(s, t_ms)
        z = cmath.rect(on, turn * t_ms) + cmath.rect(over, turn * (t_ms - 2 * s.tau_ms))
        z -= 1j * cmath.rect(tipped, turn * (t_ms - s.tau_ms))
    return z.real, z.imag


def ahead_turns(s: Scan, place: float, t_ms: float) -> float:
    """How many turns an arrow is ahead of the mean one, a second pulse of 180° at ``τ``: what it
    had gained is then missing, and it gains it again."""
    _time(t_ms)
    gained = place * width_hz(s) / 2000
    return gained * (t_ms if t_ms < s.tau_ms else t_ms - 2 * s.tau_ms)


def signal(s: Scan, t_ms: float) -> float:
    """The mean arrow's length ``t_ms`` after the first pulse: what the coil hears, as a share of
    the full signal."""
    _time(t_ms)
    w = width_hz(s) / 1000
    if t_ms < s.tau_ms:
        return abs(math.exp(-t_ms / T2_MS[s.tissue]) * _sinc(w * t_ms))
    on, over, tipped = _after(s, t_ms)
    x = on * _sinc(w * t_ms) + over * _sinc(w * (t_ms - 2 * s.tau_ms))
    return math.hypot(x, tipped * _sinc(w * (t_ms - s.tau_ms)))


def echo(s: Scan) -> float:
    """``sin²(θ/2)·e^(−2τ/T₂)``: the echo's height at ``2τ``, as a share of the full signal."""
    return math.sin(math.radians(s.flip_deg) / 2) ** 2 * math.exp(-2 * s.tau_ms / T2_MS[s.tissue])


def alone(s: Scan) -> float:
    """The signal there would be at ``2τ`` without a second pulse."""
    return abs(_sinc(width_hz(s) * 2 * s.tau_ms / 1000)) * math.exp(-2 * s.tau_ms / T2_MS[s.tissue])


def brightness(s: Scan, tissue: str) -> float:
    """``sin²(θ/2)·(1 − e^(−TR/T₁))·e^(−TE/T₂)``: how strongly a tissue answers in the picture,
    read at the echo, ``TE = 2τ``, repeated after ``TR``."""
    share = math.sin(math.radians(s.flip_deg) / 2) ** 2
    return share * (1 - math.exp(-s.tr_ms / T1_MS[tissue])) * math.exp(-2 * s.tau_ms / T2_MS[tissue])


def picture(s: Scan) -> list[float]:
    """The row as the echo gives it back, at :data:`PLACES` places from one end to the other: the
    echo's readings are the row's Fourier coefficients, added up again as cosines (the row is the
    same on both sides of its middle, so the sines cancel)."""
    row = [(a, b, brightness(s, tissue)) for a, b, tissue in ROW]
    half = SAMPLES // 2
    readings = [sum((b - a) * v for a, b, v in row) / SPAN_MM]
    for n in range(1, half + 1):
        k = 2 * math.pi * n / SPAN_MM
        readings.append(2 * sum(v * (math.sin(k * b) - math.sin(k * a)) for a, b, v in row) / (k * SPAN_MM))
    out = []
    for i in range(PLACES):
        x = 2 * math.pi * (i / (PLACES - 1) - 0.5)
        out.append(math.fsum(c * math.cos(n * x) for n, c in enumerate(readings)))
    return out


@dataclass(frozen=True)
class MriFigures:
    #: The echo time ``2τ``, ms; the echo there, and the signal there without a second pulse.
    echo_ms: float
    echo: float
    alone: float
    #: After how long the arrows first point all round, ms; None in an even field.
    fanned_ms: float | None
    #: The tissues in the picture.
    white: float
    grey: float
    fluid: float


def figures(s: Scan) -> MriFigures:
    """The page's numbers for one scan."""
    width = width_hz(s)
    return MriFigures(
        echo_ms=2 * s.tau_ms,
        echo=echo(s),
        alone=alone(s),
        fanned_ms=1000 / width if width > 0 else None,
        white=brightness(s, "white"),
        grey=brightness(s, "grey"),
        fluid=brightness(s, "fluid"),
    )
