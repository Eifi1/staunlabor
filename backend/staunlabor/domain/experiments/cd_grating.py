"""The rainbow on the disc (the page ``cdrainbow``): a compact disc's spiral track as a diffraction grating, a lamp and an eye above
it, and which colour comes back from which place.

**The disc** lies flat, its middle at naught. Its track is a spiral with a pitch ``d`` of 1.6 µm (ECMA-130, §11.3), 0.74 µm on a
DVD (ECMA-267, §10.6.2) and 0.32 µm on a Blu-ray disc (Wikipedia, "Optical disc"); data stand between 25 and 58 mm from the middle
(ECMA-130, §8.6; the DVD's begin at 24 mm, and the same ring is taken for all three). Near by, neighbouring turns are parallel
lines: a grating.

**The grating equation** (Wikipedia, "Diffraction grating"): light that comes in under ``α`` and leaves under ``β``, both from the
upright, positive on the right, has paths over two neighbouring turns that differ by ``d·(sin α + sin β)``. Where that is ``m``
wavelengths, the turns' light adds up: ``λ_m = d·|sin α + sin β|/m``. Naught is the mirror's direction, for every colour. The plastic
over the track (index of refraction 1.55) changes nothing: it shortens the wave and the sine of the angle alike.

**The lamp** is a light tube that lies crosswise, facing the disc, its middle in the plane of the page's drawing. For a place beside that
plane let ``u`` be the sum of the unit vectors to a point of the tube and to the eye, cut down to the disc's plane. One turn's own light
adds up only where ``u`` has no part along the track; that picks the point of the tube the place gets its light from, or none
(:func:`_meets`: a quadratic equation for how far along the tube). Neighbouring turns add up where ``u`` is ``mλ/d`` long. The tube's
two edges give the two ends of the range of ``u``, so of the colours (:func:`glow`). Hence the fan of colours under a long tube and the
narrow streak under a short lamp. Every order counts as equally bright, spread over its angles; the lamp's spectrum is a body's of
3000 K, the colours ``colour.py``'s, the exposure one for the whole picture.

**Assumed**: the lamp 1 m and the eye 40 cm from the disc's middle, the tube 2 cm thick. **Left out**: the pits, which scatter light
aside and make some orders stronger than others; the spiral's slope against a circle; polarisation; a DVD's second layer; the lamp's
light growing weaker with the distance and the slant; two eyes. No route: the page asks the port (``simulate/cdrainbow.ts``).
"""

from __future__ import annotations

import math
from collections.abc import Sequence
from dataclasses import dataclass
from functools import lru_cache
from typing import Literal

from staunlabor.domain.experiments.colour import STEP_NM, WAVELENGTHS_NM, lamp, linear_rgb, tristimulus

Disc = Literal["cd", "dvd", "bluray"]
Rgb = tuple[float, float, float]

#: The track's pitch, nm.
PITCH_NM: dict[Disc, float] = {"cd": 1600.0, "dvd": 740.0, "bluray": 320.0}
#: The ring that holds data, mm from the middle.
INNER_MM = 25.0
OUTER_MM = 58.0

#: How far the lamp and the eye are from the disc's middle, mm.
LAMP_MM = 1000.0
EYE_MM = 400.0
THICK_MM = 20.0
LAMP_KELVIN = 3000.0

#: The sliders' ends: the lamp's and the eye's direction from the upright, degrees; the tube's length, cm; the place looked
#: at, mm.
LAMP_DEG = (-80.0, 80.0)
EYE_DEG = (-80.0, 80.0)
TUBE_CM = (2.0, 120.0)
PLACE_MM = (-58.0, 58.0)

#: The light called visible here, nm: its ends are all but dark already.
SEEN_NM = (400.0, 700.0)
#: A green laser's light, the page's measure, nm.
GREEN_NM = 532.0
#: The wavelength the picture is exposed for, nm.
EXPOSED_NM = 550.0


def _within(value: float, ends: tuple[float, float]) -> bool:
    return math.isfinite(value) and ends[0] <= value <= ends[1]


@dataclass(frozen=True)
class Setup:
    """A disc, the lamp and the eye above it, and the place the eye looks at."""

    disc: Disc = "cd"
    lamp_deg: float = 30.0
    eye_deg: float = 0.0
    tube_cm: float = 60.0
    #: Along the line under lamp and eye, positive on the right.
    place_mm: float = 40.0

    def __post_init__(self) -> None:
        if self.disc not in PITCH_NM:
            raise ValueError("the disc is a cd, a dvd or a bluray")
        if not _within(self.lamp_deg, LAMP_DEG):
            raise ValueError("the lamp stands at -80 to 80 degrees from the upright")
        if not _within(self.eye_deg, EYE_DEG):
            raise ValueError("the eye stands at -80 to 80 degrees from the upright")
        if not _within(self.tube_cm, TUBE_CM):
            raise ValueError("the tube is 2 to 120 cm long")
        if not _within(self.place_mm, PLACE_MM):
            raise ValueError("the place is at most 58 mm from the middle")


@dataclass(frozen=True)
class CdrainbowFigures:
    pitch_nm: float
    #: Turns to the millimetre, turns in all, and how long the track is.
    per_mm: float
    turns: float
    length_km: float
    #: The longest wave the track can split at all: in and out along the disc.
    longest_nm: float
    #: Whether there is a track at the place.
    track: bool
    #: At the place, the light's direction to the lamp and to the eye, from the upright, positive on the right.
    in_deg: float
    out_deg: float
    #: By how much the paths over two neighbouring turns differ.
    path_nm: float
    #: Whether the place shows the lamp's mirror image.
    mirrored: bool
    #: What adds up in the eye's direction: the order and the wavelength, of what is visible.
    colours: list[tuple[int, float]]
    #: Where green light leaves in the first order, on the eye's side of the mirror's direction; none if it cannot.
    green_deg: float | None


def _sines(setup: Setup) -> tuple[float, float]:
    """The sines of the light's directions to the lamp and to the eye at the place, from the upright, positive on the right."""
    found = []
    for deg, distance in ((setup.lamp_deg, LAMP_MM), (setup.eye_deg, EYE_MM)):
        aside = distance * math.sin(math.radians(deg)) - setup.place_mm
        found.append(aside / math.hypot(aside, distance * math.cos(math.radians(deg))))
    return found[0], found[1]


def leaves_deg(disc: Disc, in_deg: float, nm: float, order: int) -> float | None:
    """Under which angle ``nm`` leaves in ``order`` (naught the mirror's, below it the other side); none past the disc's plane."""
    sine = order * nm / PITCH_NM[disc] - math.sin(math.radians(in_deg))
    return math.degrees(math.asin(sine)) if -1 <= sine <= 1 else None


def figures(setup: Setup) -> CdrainbowFigures:
    """The page's numbers for ``setup``."""
    pitch = PITCH_NM[setup.disc]
    to_lamp, to_eye = _sines(setup)
    in_deg, out_deg = math.degrees(math.asin(to_lamp)), math.degrees(math.asin(to_eye))
    path = pitch * abs(to_lamp + to_eye)
    track = abs(setup.place_mm) >= INNER_MM
    edges = [_meets(setup, edge, setup.place_mm, 0.0, 1) for edge in _edges(setup)]
    lengths = [met[1] for met in edges if met is not None]
    orders = range(1, math.floor(path / SEEN_NM[0]) + 1)
    return CdrainbowFigures(
        pitch_nm=pitch,
        per_mm=1e6 / pitch,
        turns=1e6 * (OUTER_MM - INNER_MM) / pitch,
        # The ring's area over the pitch, mm²/nm, which is a kilometre.
        length_km=math.pi * (OUTER_MM**2 - INNER_MM**2) / pitch,
        longest_nm=2 * pitch,
        track=track,
        in_deg=in_deg,
        out_deg=out_deg,
        path_nm=path,
        mirrored=track and min(lengths) <= 0 <= max(lengths),
        colours=[(m, path / m) for m in orders if path / m <= SEEN_NM[1]] if track else [],
        green_deg=leaves_deg(setup.disc, in_deg, GREEN_NM, 1 if to_lamp + to_eye >= 0 else -1),
    )


def _edges(setup: Setup) -> list[tuple[float, float]]:
    """The tube's two long edges, seen along it: to the right of the disc's middle and above it, mm."""
    lean = math.radians(setup.lamp_deg)
    return [
        (LAMP_MM * math.sin(lean) + half * math.cos(lean), LAMP_MM * math.cos(lean) - half * math.sin(lean))
        for half in (-THICK_MM / 2, THICK_MM / 2)
    ]


def _meets(setup: Setup, edge: tuple[float, float], x: float, y: float, branch: int) -> tuple[float, float] | None:
    """Which point of a line across at ``edge`` the turns at ``(x, y)`` send to the eye, how far along it from the middle, mm, and
    how long ``u`` is along the radius there.

    With ``h`` the point's distance along the line from the place, ``e`` the eye's part along the track, ``X`` how far the line is
    aside and ``K = X² + Z²``: ``c·h − s·X = −e·√(h² + K)``, squared a quadratic equation, whose ``branch`` must keep the sign."""
    r = math.hypot(x, y)
    c, s = x / r if r else 1.0, y / r if r else 0.0
    eye_x, eye_z = EYE_MM * math.sin(math.radians(setup.eye_deg)), EYE_MM * math.cos(math.radians(setup.eye_deg))
    to_eye = math.sqrt((eye_x - x) ** 2 + y * y + eye_z * eye_z)
    e = -s * eye_x / to_eye
    aside = edge[0] - x
    k = aside * aside + edge[1] ** 2
    a = c * c - e * e
    root = e * e * (s * s * aside * aside + a * k)
    if a == 0 or root < 0 or (e == 0 and branch < 0):
        return None
    h = (c * s * aside + branch * math.sqrt(root)) / a
    if (c * h - s * aside) * e > 0:
        return None
    return y + h, (aside * c + h * s) / math.sqrt(h * h + k) + ((eye_x - x) * c - y * s) / to_eye


@lru_cache(maxsize=1)
def _sums() -> tuple[Rgb, ...]:
    """The lamp's colour summed from the violet end up to each step's far edge, as shares of its own white."""
    source = lamp(LAMP_KELVIN)
    white = linear_rgb(tristimulus(source))
    sums: list[Rgb] = [(0.0, 0.0, 0.0)]
    for k, power in enumerate(source):
        one = linear_rgb(tristimulus([power if j == k else 0.0 for j in range(len(source))]))
        r, g, b = (s + c / w for s, c, w in zip(sums[-1], one, white, strict=True))
        sums.append((r, g, b))
    return tuple(sums)


def _up_to(nm: float) -> Rgb:
    """The lamp's colour from the violet end up to ``nm``."""
    sums = _sums()
    at = min(max((nm - WAVELENGTHS_NM[0]) / STEP_NM + 0.5, 0.0), len(WAVELENGTHS_NM))
    k = min(math.floor(at), len(WAVELENGTHS_NM) - 1)
    r, g, b = (low + (at - k) * (high - low) for low, high in zip(sums[k], sums[k + 1], strict=True))
    return r, g, b


def _exposure(setup: Setup) -> float:
    """How much brighter the picture is drawn: green in the first order comes out full."""
    half = PITCH_NM[setup.disc] * THICK_MM / 2 / LAMP_MM
    band = zip(_up_to(EXPOSED_NM + half), _up_to(EXPOSED_NM - half), strict=True)
    return 1 / max(high - low for high, low in band)


def _orders(pitch: float, low: float, high: float) -> Rgb:
    """The lamp's light in every order where ``u`` runs from ``low`` to ``high``; naught in between is the mirror's white."""
    light = (1.0, 1.0, 1.0) if low <= 0 <= high else (0.0, 0.0, 0.0)
    for near, end in ((max(low, 0.0), high), (max(-high, 0.0), -low)):
        order = 1
        # Past the violet end nothing is left.
        while pitch * end / order > WAVELENGTHS_NM[0]:
            upper, lower = _up_to(pitch * end / order), _up_to(pitch * near / order)
            light = (light[0] + upper[0] - lower[0], light[1] + upper[1] - lower[1], light[2] + upper[2] - lower[2])
            order += 1
    return light


def _glow(setup: Setup, x: float, y: float) -> Rgb:
    if not INNER_MM <= math.hypot(x, y) <= OUTER_MM:
        return 0.0, 0.0, 0.0
    red = green = blue = 0.0
    for branch in (1, -1):
        one, other = (_meets(setup, edge, x, y, branch) for edge in _edges(setup))
        if one is None or other is None or abs(one[0] + other[0]) > 10 * setup.tube_cm:
            continue
        r, g, b = _orders(PITCH_NM[setup.disc], min(one[1], other[1]), max(one[1], other[1]))
        red, green, blue = red + r, green + g, blue + b
    return red, green, blue


def glow(setup: Setup, spots: Sequence[tuple[float, float]]) -> list[Rgb]:
    """The light the eye gets from each place ``(x, y)`` of the disc, mm: linear red, green and blue, 1 the screen's full."""
    exposure = _exposure(setup)
    lights = [_glow(setup, x, y) for x, y in spots]
    return [(exposure * r, exposure * g, exposure * b) for r, g, b in lights]
