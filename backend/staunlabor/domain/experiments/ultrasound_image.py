"""A picture made of echoes (the page ``ultrasound``): a probe slides along a made-up block of fat, tissue, blood,
bone and thin wires, sends a click into it at each of 120 places, and turns what comes back into a grey picture.

**Where** an echo came from follows from its delay: out and back at 1540 m/s, ``t = 2z/c``, the one speed a scanner
assumes for everything (University of Michigan, SOCR, *Biomedical Physics*, chapter 3; Wikipedia, "Medical ultrasound").

**How strong** it is follows from the step in the impedance ``Z`` it comes from, ``R = ((Z₂ − Z₁)/(Z₂ + Z₁))²``; the
rest, ``1 − R``, goes on (OpenStax, *College Physics 2e*, 17.7, whose table gives ``Z``). On its way the sound loses
``α`` decibels per centimetre and megahertz (Wikipedia, "Attenuation"), there and back; bone's shadow and the brighter
tissue behind blood come out of that by themselves. As a scanner does, the picture gives every depth back what average
tissue takes from it.

**How fine**: a click of two waves is told from the next one if they lie half its length apart, ``Δ = Nλ/2``, and
across the beam it is ``λ·z/A`` wide (SOCR, equations 12 and 13). **How deep**: down to 60 dB lost there and back (the
same source's example), which here is where the wires' echo falls under the faintest one heard.

**This module's own** choices, no source's: the block, the wires' echo (−40 dB), the tissue's grain (−62 dB on
average, drawn by lot for every line and every ``Δ`` of depth as speckle's brightness is spread), the faintest echo
(−100 dB) and the greys. "Tissue" has muscle's impedance and average soft tissue's loss.

**Left out**: that the sound is a little slower in fat and much faster in bone (so a real scanner misplaces what lies
behind), bending at slanted edges and that these throw the echo aside, echoes that go to and fro, noise, and the
interference that makes real speckle.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise

SOUND_M_S = 1540.0
#: Average soft tissue, dB per cm and MHz: what the scanner makes up for at every depth.
SOFT_DB = 0.5
#: Impedance, kg/(m²·s) (OpenStax, table 17.5, bone at its upper end), and loss, dB per cm and MHz.
MATERIALS: dict[str, tuple[float, float]] = {
    "water": (1.5e6, 0.0022),
    "air": (429.0, 1.64),
    "fat": (1.34e6, 0.48),
    "tissue": (1.70e6, SOFT_DB),
    "blood": (1.66e6, 0.2),
    "bone": (7.8e6, 6.9),
}
#: Between probe and skin: gel, taken as water, or a gap of air, wider than a wave.
CONTACTS: dict[str, str] = {"gel": "water", "air": "air"}

#: The click's length in waves, the probe's width, and the loss there and back that the rule of thumb allows.
CYCLES = 2
PROBE_MM = 20.0
BUDGET_DB = 60.0

MHZ = (1.0, 18.0)
#: The picture: lines half a millimetre apart, and how deep the block is.
LINES = 120
LINE_MM = 0.5
DEPTH_MM = 75.0

#: The block: the fat's lower face, a tube of blood and a bone (x, z, radius), mm.
FAT_MM = 12.0
BLOOD = (14.0, 32.0, 8.0)
BONE = (47.0, 30.0, 5.0)
#: Pairs of wires: each pair's place across and the gap in it, and the depths of the upper wires of both rows.
PAIRS: tuple[tuple[float, float], ...] = ((27.0, 1.0), (30.0, 0.5), (33.0, 0.25), (36.0, 0.15))
ROWS_MM = (20.0, 66.0)
WIRE_DB = -40.0
GRAIN_DB = -62.0
#: The faintest echo heard; and, after the make-up for depth, what is drawn black and what white.
FLOOR_DB = -100.0
BLACK_DB = -70.0
WHITE_DB = -15.0

_WORD = 0xFFFFFFFF


@dataclass(frozen=True)
class Setup:
    """The click's pitch, what is between probe and skin, and at which line the probe stands."""

    mhz: float = 5.0
    contact: str = "gel"
    line: int = 0

    def __post_init__(self) -> None:
        if not (math.isfinite(self.mhz) and MHZ[0] <= self.mhz <= MHZ[1]):
            raise ValueError("the click has 1 to 18 MHz")
        if self.contact not in CONTACTS:
            raise ValueError("between probe and skin is gel or air")
        if isinstance(self.line, bool) or self.line not in range(LINES):
            raise ValueError("a line is a whole number from 0 to 119")


@dataclass(frozen=True)
class UltrasoundFigures:
    """What holds for the whole picture: the click's length, µs; the smallest gap along the beam that is
    told apart, mm; how deep it reaches, mm; how long the echo from the block's foot takes, µs, and how many
    pictures a second that allows; the share the step from fat to tissue throws back, and that from air to fat; what
    the crossings into the skin and out again cost, dB; the finest pair of wires told apart, ``None`` if none is; and
    whether the lower row's upper wires are heard."""

    pulse_us: float
    detail_mm: float
    reach_mm: float
    echo_us: float
    pictures_s: float
    step_share: float
    air_share: float
    skin_db: float
    finest_mm: float | None
    deep_heard: bool


@dataclass(frozen=True)
class _Layer:
    """From ``top`` mm down: which material, what the sound has lost there and back at its top, dB, and per mm in it."""

    top: float
    material: str
    lost: float
    per_mm: float


def _thrown_back(first: str, second: str) -> float:
    """The share of the sound's energy that a step from one material to another throws back."""
    z1, z2 = MATERIALS[first][0], MATERIALS[second][0]
    return ((z2 - z1) / (z2 + z1)) ** 2


def _db(share: float) -> float:
    return 10 * math.log10(share)


def _crossing_db(first: str, second: str) -> float:
    """What crossing a step costs, there and back."""
    return -2 * _db(1 - _thrown_back(first, second))


def _skin_db(contact: str) -> float:
    return _crossing_db("water", CONTACTS[contact]) + _crossing_db(CONTACTS[contact], "fat")


def _faces(x_mm: float) -> list[tuple[float, str]]:
    """What the line at ``x_mm`` goes through: the depth where each material begins."""
    faces = [(0.0, "fat"), (FAT_MM, "tissue")]
    for (x, z, radius), material in ((BLOOD, "blood"), (BONE, "bone")):
        half = radius**2 - (x_mm - x) ** 2
        if half > 0:
            faces += [(z - math.sqrt(half), material), (z + math.sqrt(half), "tissue")]
    return faces


def _layers(s: Setup) -> list[_Layer]:
    layers: list[_Layer] = []
    lost = _skin_db(s.contact)
    for top, material in _faces(s.line * LINE_MM):
        if layers:
            above = layers[-1]
            lost = above.lost + above.per_mm * (top - above.top) + _crossing_db(above.material, material)
        # Decibels per centimetre and megahertz; ten millimetres to a centimetre, there and back.
        layers.append(_Layer(top, material, lost, 2 * MATERIALS[material][1] * s.mhz / 10))
    return layers


def _layer_at(layers: list[_Layer], z_mm: float) -> _Layer:
    return next(layer for layer in reversed(layers) if layer.top <= z_mm)


def _lost_db(layers: list[_Layer], z_mm: float) -> float:
    layer = _layer_at(layers, z_mm)
    return layer.lost + layer.per_mm * (z_mm - layer.top)


def _wave_mm(mhz: float) -> float:
    return SOUND_M_S / (1000 * mhz)


def _detail_mm(mhz: float) -> float:
    return CYCLES * _wave_mm(mhz) / 2


def echoes(s: Setup) -> list[tuple[float, float]]:
    """Every sharp echo of the line: its depth, mm, and how strong it is back at the probe, dB below the click."""
    layers = _layers(s)
    contact = CONTACTS[s.contact]
    found = []
    into = _thrown_back("water", contact)
    if into > 0:
        found.append((0.0, _db(into)))
    found.append((0.0, _db(_thrown_back(contact, "fat")) - _crossing_db("water", contact)))
    for above, below in pairwise(layers):
        lost = above.lost + above.per_mm * (below.top - above.top)
        found.append((below.top, _db(_thrown_back(above.material, below.material)) - lost))
    for row in ROWS_MM:
        for x, gap in PAIRS:
            off = s.line * LINE_MM - x
            for z in (row, row + gap):
                # Half as strong at half the beam's width from its middle.
                aside = 4 * _db(2) * (off / (_wave_mm(s.mhz) * z / PROBE_MM)) ** 2
                strength = WIRE_DB - aside - _lost_db(layers, z)
                if strength >= FLOOR_DB:
                    found.append((z, strength))
    return found


def _lot(seed: int) -> float:
    """Mulberry32's first draw from ``seed``, in [0, 1)."""
    state = (seed + 0x6D2B79F5) & _WORD
    t = ((state ^ (state >> 15)) * (state | 1)) & _WORD
    t = (t ^ (t + (((t ^ (t >> 7)) * (t | 61)) & _WORD))) & _WORD
    return ((t ^ (t >> 14)) & _WORD) / 2**32


def _grain_db(s: Setup, z_mm: float) -> float:
    """The tissue's grain at a depth before any loss: one lot for each ``Δ``, spread as speckle's brightness is."""
    lot = _lot(4096 * s.line + math.floor(z_mm / _detail_mm(s.mhz)))
    return GRAIN_DB + _db(-math.log(1 - lot * (1 - 2**-20)) + 2**-20)


def greys(s: Setup, top_mm: float, step_mm: float, count: int) -> list[float]:
    """The line as the picture shows it, from ``top_mm`` down in steps: 0 black, 1 white."""
    layers = _layers(s)
    sharp = echoes(s)
    detail = _detail_mm(s.mhz)
    shown = []
    for i in range(count):
        z = top_mm + i * step_mm
        power = 0.0
        for depth, strength in sharp:
            apart = abs(z - depth)
            if apart < detail / 2:
                power += 10 ** (strength / 10) * math.cos(math.pi * apart / detail) ** 2
        if _layer_at(layers, z).material in ("fat", "tissue"):
            power += 10 ** ((_grain_db(s, z) - _lost_db(layers, z)) / 10)
        heard = power > 0 and _db(power) >= FLOOR_DB
        made_up = 2 * SOFT_DB * s.mhz * z / 10
        level = (_db(power) + made_up - BLACK_DB) / (WHITE_DB - BLACK_DB) if heard else 0.0
        shown.append(min(1.0, max(0.0, level)))
    return shown


def figures(s: Setup) -> UltrasoundFigures:
    """Everything the page says of the whole picture."""
    detail = _detail_mm(s.mhz)
    echo_us = 2000 * DEPTH_MM / SOUND_M_S
    apart = [gap for _, gap in PAIRS if gap >= detail]
    # The pairs' lines run through fat and tissue only, so one of them speaks for all.
    pair = Setup(s.mhz, s.contact, round(PAIRS[0][0] / LINE_MM))
    return UltrasoundFigures(
        pulse_us=CYCLES / s.mhz,
        detail_mm=detail,
        reach_mm=10 * BUDGET_DB / (2 * SOFT_DB * s.mhz),
        echo_us=echo_us,
        pictures_s=1e6 / (echo_us * LINES),
        step_share=_thrown_back("fat", "tissue"),
        air_share=_thrown_back("air", "fat"),
        skin_db=_skin_db(s.contact),
        finest_mm=min(apart) if apart else None,
        deep_heard=WIRE_DB - _lost_db(_layers(pair), ROWS_MM[1]) >= FLOOR_DB,
    )
