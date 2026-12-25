"""A telescope as large as the earth (the page ``radiodish``): a few radio dishes on several continents watch one spot in
the sky together, and a picture comes out as sharp as from one dish as wide as the distance between them.

What is modelled, and from where:

* **The dishes** stand where the Event Horizon Telescope's do (Paper II, Table 2: geocentric coordinates), one for each
  place: Chile and Hawaii have two each, close together, which add no fine detail. The sky's spot is the galaxy M87,
  12.39° north. A dish takes part while M87 stands at least 10° above its horizon (assumed, reckoned on a round earth).
* **One pair, one wave** (Paper I, §3; Paper IV, Eq. 2): seen from M87 two dishes are some way apart, east by east and
  north by north. Divided by the wavelength, this is the wave of the picture the pair measures: its strength and where
  its crests lie. Far apart means a fine wave. The earth turns, so each pair measures another wave a quarter of an hour
  later.
* **The sky** is a sum of round Gaussian spots, whose waves are known in closed form: a ring of 24 spots, 42 µas across
  as the measured one and brighter in the south, or two spots. How thick the ring is and how much brighter are assumed.
* **The picture**: all measured waves laid over one another ("dirty image"), each cell of the plane of waves counted once
  (uniform weighting), so that a pair that dwells does not outweigh the rest. Then, on demand, CLEAN (Högbom 1974, as
  Paper IV describes it): take the brightest point, subtract a share of what the array would make of a single point there,
  note it, repeat; draw the noted points as round spots, 0.8 times the finest wave wide (Paper IV: 20 µas for 24.8).

Left out: the noise, the air above each dish and its unsteady phase, which the real data had lost (Paper I: they "lack
absolute phase calibration") and which took closure phases and months of work; the dishes' unequal sizes, the hours each
really watched, the second pair at one place. So the real picture was far harder to get than this one.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: Paper II, Table 2, m, rounded to a km here: X to the Greenwich meridian, Y to 90° east, Z to the north pole.
PLACES_KM: dict[str, tuple[float, float, float]] = {
    "chile": (2225.061, -5440.062, -2481.681),
    "hawaii": (-5464.585, -2493.001, 2150.654),
    "mexico": (-768.716, -5988.507, 2063.355),
    "arizona": (-1828.796, -5054.407, 3427.865),
    "spain": (5088.968, -301.681, 3825.012),
    "greenland": (541.547, -1387.979, 6180.982),
    "france": (4524.000, 468.042, 4460.310),
    "pole": (0.810, -0.817, -6359.569),
}
#: M87's declination, degrees, and the least height above the horizon, degrees, a dish can use (assumed).
DECLINATION_DEG = 12.39
LOWEST_DEG = 10.0
#: The hour angle of M87 at Greenwich, hours, when the watch begins, and how the earth turns, degrees an hour of the
#: clock (its day against the stars: 23.9345 h).
BEGIN_H = -0.3
TURN_DEG_H = 360.0 / 23.9345
#: One measurement every so many hours.
STEP_H = 0.25
HOURS: tuple[float, float] = (0.0, 12.0)
WAVES_MM: tuple[float, float] = (0.8, 4.0)
SCENES: tuple[str, ...] = ("ring", "spots")
#: One microarcsecond, rad.
MICROARCSEC = math.pi / (180 * 3600 * 1e6)
#: The ring: its width across, µas, its spots, their width at half height, µas, and by how much the south outshines.
RING_UAS = 42.0
RING_SPOTS = 24
SPOT_UAS = 10.0
SOUTHERLY = 0.4
#: The two spots: east and north of the middle, µas, and brightness.
TWO_SPOTS: tuple[tuple[float, float, float], ...] = ((-20.0, 12.0, 1.0), (20.0, -12.0, 0.6))
#: The picture: points from the middle to the edge, and their spacing, µas.
HALF = 20
PIXEL_UAS = 3.0
#: CLEAN: the share taken each time, how often at most, and at which share of the first peak it stops.
GAIN = 0.1
ROUNDS = 300
STOP = 0.03
#: How wide CLEAN's points are drawn, as a share of the finest wave.
SOFT = 0.8
#: The ring counts as seen while its faintest place is this bright, brightest 1, its middle this much darker, and the
#: picture this much like the sky (chosen by eye: below it the ring drowns in stray light).
SEEN = 0.1
DARKER = 0.9
ALIKE = 0.55
#: Half height of a Gaussian, as a share of its spread: 2·√(2·ln 2).
FWHM = 2 * math.sqrt(2 * math.log(2))


@dataclass(frozen=True)
class Watch:
    """The page's setting: which places take part, how long they have watched, h, on which wavelength, mm, what stands in
    the sky, and whether the picture is cleaned."""

    places: tuple[str, ...] = ("chile", "spain")
    hours: float = 0.0
    wave_mm: float = 1.3
    scene: str = "ring"
    clean: bool = False

    def __post_init__(self) -> None:
        if not (set(self.places) <= set(PLACES_KM) and len(set(self.places)) == len(self.places)):
            raise ValueError(f"the places are some of {', '.join(PLACES_KM)}, each once")
        for name, value, (low, high) in (("time, h,", self.hours, HOURS), ("wavelength, mm,", self.wave_mm, WAVES_MM)):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(f"the {name} is {low:g} to {high:g}")
        if self.scene not in SCENES:
            raise ValueError(f"the sky shows one of {', '.join(SCENES)}")


@dataclass(frozen=True)
class View:
    """One place as M87 sees it: km east and north of the earth's middle, and its height above the horizon there, deg."""

    east_km: float
    north_km: float
    height_deg: float


@dataclass(frozen=True)
class Figures:
    """What the page shows beside the picture. ``seeing`` places look at M87 now; ``measured`` counts the waves so far."""

    seeing: int
    pairs: int
    measured: int
    longest_km: float
    finest_uas: float | None
    likeness: float
    middle: float
    faintest: float
    ring: bool


def view(place: str, hours: float) -> View:
    """Where a place stands, seen from M87, so many hours into the watch."""
    x, y, z = PLACES_KM[place]
    angle = math.radians(BEGIN_H * 15 + hours * TURN_DEG_H)
    dec = math.radians(DECLINATION_DEG)
    towards = math.cos(angle) * x - math.sin(angle) * y
    east = math.sin(angle) * x + math.cos(angle) * y
    north = math.cos(dec) * z - math.sin(dec) * towards
    near = math.sin(dec) * z + math.cos(dec) * towards
    return View(east, north, math.degrees(math.asin(near / math.sqrt(x * x + y * y + z * z))))


def times_h(hours: float) -> list[float]:
    """When the dishes have measured: at the start and every quarter of an hour since."""
    return [i * STEP_H for i in range(math.floor(hours / STEP_H + 1e-9) + 1)]


def tracks_km(watch: Watch) -> list[tuple[float, float]]:
    """How far apart, east and north, each pair stood at each measurement, seen from M87."""
    out = []
    for at in times_h(watch.hours):
        up = [v for v in (view(place, at) for place in watch.places) if v.height_deg >= LOWEST_DEG]
        for i, a in enumerate(up):
            out += [(b.east_km - a.east_km, b.north_km - a.north_km) for b in up[i + 1 :]]
    return out


def spots(scene: str) -> list[tuple[float, float, float]]:
    """The sky's spots: east and north, µas, and brightness, all together 1."""
    if scene == "ring":
        turns = [2 * math.pi * i / RING_SPOTS for i in range(RING_SPOTS)]
        parts = [(RING_UAS / 2 * math.sin(a), RING_UAS / 2 * math.cos(a), 1 - SOUTHERLY * math.cos(a)) for a in turns]
    else:
        parts = list(TWO_SPOTS)
    total = sum(p[2] for p in parts)
    return [(x, y, b / total) for x, y, b in parts]


def per_uas(km: float, wave_mm: float) -> float:
    """How many crests a µas the wave has that a pair so far apart measures."""
    return km * 1e6 / wave_mm * MICROARCSEC


def strength(u: float, v: float, scene: str) -> tuple[float, float]:
    """The wave ``u`` crests a µas east and ``v`` north in the sky: its share in step with the middle and out of step."""
    fade = math.exp(-2 * (math.pi * SPOT_UAS / FWHM) ** 2 * (u * u + v * v))
    parts = [(b, 2 * math.pi * (u * x + v * y)) for x, y, b in spots(scene)]
    return fade * sum(b * math.cos(a) for b, a in parts), -fade * sum(b * math.sin(a) for b, a in parts)


def _counted_once(waves: list[tuple[float, float]]) -> list[float]:
    """Each wave's weight: one for every cell of the plane of waves, shared by the waves that fall into it. A cell is as
    wide as the picture can tell two waves apart."""
    cell = 1 / ((2 * HALF + 1) * PIXEL_UAS)
    cells = []
    for u, v in waves:
        a, b = math.floor(u / cell + 0.5), math.floor(v / cell + 0.5)
        # A wave and its mirror image are one and the same.
        cells.append(max((a, b), (-a, -b)))
    count: dict[tuple[int, int], int] = {}
    for c in cells:
        count[c] = count.get(c, 0) + 1
    total = len(count)
    return [1 / (count[c] * total) for c in cells]


def _laid_over(waves: list[tuple[float, float]], shares: list[tuple[float, float]], half: int) -> list[float]:
    """The waves laid over one another, row by row from north to south, each from east (left, as in the sky) to west."""
    side = 2 * half + 1
    out = [0.0] * (side * side)
    for (u, v), (even, odd) in zip(waves, shares, strict=True):
        across = [2 * math.pi * u * (half - i) * PIXEL_UAS for i in range(side)]
        cos, sin = [math.cos(a) for a in across], [math.sin(a) for a in across]
        for j in range(side):
            a = 2 * math.pi * v * (half - j) * PIXEL_UAS
            c, s = math.cos(a), math.sin(a)
            p, q = even * c - odd * s, -even * s - odd * c
            row = j * side
            for i in range(side):
                out[row + i] += p * cos[i] + q * sin[i]
    return out


def _drawn(parts: list[tuple[float, float, float]], width_uas: float) -> list[float]:
    """Round spots of this width at half height, drawn onto the picture's points."""
    spread = -((FWHM / width_uas) ** 2) / 2
    side = 2 * HALF + 1
    axis = [(HALF - i) * PIXEL_UAS for i in range(side)]
    out = [0.0] * (side * side)
    for x, y, b in parts:
        across = [math.exp(spread * (a - x) ** 2) for a in axis]
        for j in range(side):
            here = b * math.exp(spread * (axis[j] - y) ** 2)
            for i in range(side):
                out[j * side + i] += here * across[i]
    return out


def _cleaned(raw: list[float], beam: list[float], width_uas: float) -> list[float]:
    """CLEAN: the raw picture as a list of points, drawn as spots as wide as the array resolves."""
    side, wide = 2 * HALF + 1, 4 * HALF + 1
    rest, found = list(raw), [0.0] * len(raw)
    first = max(raw)
    for _ in range(ROUNDS):
        top = max(rest)
        if top <= STOP * first:
            break
        # The first of the brightest, as good as equal ones included: both sides then pick the same.
        at = next(k for k, v in enumerate(rest) if v >= top * (1 - 1e-9))
        found[at] += GAIN * top
        row, column = divmod(at, side)
        for j in range(side):
            start = (j - row + 2 * HALF) * wide + 2 * HALF - column
            for i in range(side):
                rest[j * side + i] -= GAIN * top * beam[start + i]
    parts = [
        ((HALF - at % side) * PIXEL_UAS, (HALF - at // side) * PIXEL_UAS, b) for at, b in enumerate(found) if b > 0
    ]
    return _drawn(parts, width_uas)


def _finest_uas(tracks: list[tuple[float, float]], wave_mm: float) -> float:
    """The wavelength over the longest distance: how fine the array can see."""
    return 1 / per_uas(max(math.hypot(*t) for t in tracks), wave_mm)


def picture(watch: Watch) -> list[float]:
    """The picture so far, brightest point 1, raw with its troughs below naught; all naught while no pair has measured."""
    tracks = tracks_km(watch)
    if not tracks:
        return [0.0] * (2 * HALF + 1) ** 2
    waves = [(per_uas(e, watch.wave_mm), per_uas(n, watch.wave_mm)) for e, n in tracks]
    weights = _counted_once(waves)
    parts = [strength(u, v, watch.scene) for u, v in waves]
    out = _laid_over(waves, [(w * even, w * odd) for w, (even, odd) in zip(weights, parts, strict=True)], HALF)
    if watch.clean:
        beam = _laid_over(waves, [(w, 0.0) for w in weights], 2 * HALF)
        out = _cleaned(out, beam, SOFT * _finest_uas(tracks, watch.wave_mm))
    top = max(out)
    return [v / top for v in out]


def sky(scene: str) -> list[float]:
    """What stands in the sky, on the picture's points, brightest 1."""
    out = _drawn(spots(scene), SPOT_UAS)
    top = max(out)
    return [v / top for v in out]


def _likeness(a: list[float], b: list[float]) -> float:
    """How alike two pictures are: 1 the same but for brightness and contrast, 0 nothing in common."""
    ma, mb = sum(a) / len(a), sum(b) / len(b)
    ab = sum((x - ma) * (y - mb) for x, y in zip(a, b, strict=True))
    aa, bb = sum((x - ma) ** 2 for x in a), sum((y - mb) ** 2 for y in b)
    return ab / math.sqrt(aa * bb) if aa > 0 else 0.0


def _round(points: list[float]) -> tuple[float, float]:
    """The picture's middle, and its faintest place on the circle where the sky's ring stands."""
    side = 2 * HALF + 1
    along = []
    for x, y, _ in spots("ring"):
        i, j = math.floor(HALF - x / PIXEL_UAS + 0.5), math.floor(HALF - y / PIXEL_UAS + 0.5)
        along.append(points[j * side + i])
    return points[HALF * side + HALF], min(along)


def figures(watch: Watch, points: list[float]) -> Figures:
    """The figures beside the picture ``points``, which is :func:`picture`'s for this watch."""
    tracks = tracks_km(watch)
    middle, faintest = _round(points)
    likeness = max(0.0, _likeness(points, sky(watch.scene)))
    seeing = sum(view(place, watch.hours).height_deg >= LOWEST_DEG for place in watch.places)
    return Figures(
        seeing=seeing,
        pairs=seeing * (seeing - 1) // 2,
        measured=len(tracks),
        longest_km=max((math.hypot(*t) for t in tracks), default=0.0),
        finest_uas=_finest_uas(tracks, watch.wave_mm) if tracks else None,
        likeness=likeness,
        middle=middle,
        faintest=faintest,
        ring=watch.scene == "ring" and likeness > ALIKE and faintest > SEEN and middle < DARKER * faintest,
    )
