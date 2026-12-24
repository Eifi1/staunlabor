"""Hot and cold on one plate (the page ``microwave``): the standing waves in a
microwave oven, the picture they melt into a flat slice of cheese, and what a
turntable makes of it.

**The box** (:class:`Oven`). A rectangular metal box, by default the oven of
COMSOL's documented example (*Microwave Oven*, RF Module Application Library:
267 × 270 × 188 mm, a glass plate 113.5 mm in radius, so 20 mm short of the
nearer walls; its feed a guide of 7.8 × 1.8 cm in the TE10 mode, high up in the
right wall). A wave fits the box only where its half waves do: the frequencies
of its own waves are ``f = c/2·√((m/a)² + (n/b)² + (l/h)²)`` (Wikipedia,
"Microwave cavity"), :func:`patterns_between`. It counts sets of three whole
numbers, not waves: a set without a naught stands for two waves of one frequency.

**The field at the food** (:func:`field_table`, :func:`heat_at`). The guide's
mouth, whose field stands upright, sits midway between front and back: it drives
the box's waves with an odd ``n``, for the others are at naught there or have no
such field, and those with ``l = 0`` have no field along the plate. Of the page
oven's six sets from 2.4 to 2.5 GHz that leaves three. With ideal walls the field along the plate then points everywhere from the mouth's wall to
the one opposite, and is
``E ∝ Σ ε_m·(−1)^m·k_z·S_n·S_l·cos(k_x·x)·sin(k_y·y)·sin(k_z·z)/(k² − k₀²·(1 − i/Q))``,
``k_x = mπ/a``, ``k_y = nπ/b``, ``k_z = lπ/h``, ``k² = k_x² + k_y² + k_z²``,
``ε₀ = 1``, else 2: near ``f`` a wave of the box swings strongly, far from it
hardly. ``S_n`` and ``S_l`` are the mouth's own field, summed over it with the
wave's pattern. Derived from Maxwell's equations for the empty box (each wave's
magnetic field along the mouth is what the mouth drives); the check ``bounce``
and the unit test sum the same field another way, as waves running to and fro
between the two side walls. The sum stops at :data:`MOST` half waves an edge,
which leaves less than 1 % of the field out on the plate.

**What the food does** is one number, the quality ``Q``: how sharply the box
answers to a frequency. The more the food swallows, the lower it is. It is
**assumed** (20 at the page's start), not measured, and it is spread evenly
over the box: a real meal bends and swallows the waves where it lies.

**The heat.** A thin, wide layer is heated by the field along it (the field at
right angles to it is weakened by the layer's own charge, by its permittivity),
and in proportion to the field squared (Wikipedia, "Dielectric heating",
``Q = ω·ε″·ε₀·E²``). Everything is given against the plate's mean,
:class:`HeatMap`, over :data:`RINGS` rings of equal width at :data:`ANGLES`
angles.

**The turntable** (:func:`dose`). A turning plate carries every bite round its
own circle, so after whole turns it has the circle's mean and nothing but
differences from ring to ring is left. The time is counted in "even times": 1
is when an evenly heated plate would just have melted. Three turns to an even
time are assumed.

**The spots** (:func:`spots`). Places hotter than all around them and than the
plate's mean. Two neighbours half a wavelength apart give the speed of light,
``c = 2·d·f`` (Stauffer, *The Physics Teacher* 35, 231, 1997); a wave that runs
slantwise between the walls stretches the distance, so the page also says how
far off that is (Gerling, *Chem 13 News*, April 2018).

**How deep** (:func:`power_left`). ``P = P₀·e^(−x/D)``, with the depths Püschner
gives at 2450 MHz: water at 45 °C 1.4 cm, raw potato 0.9 cm, ice 1100 cm.

**What it leaves out.** The food's own shape, its bending of the waves and its
changes as it warms; heat spreading in the food and lost to the air; the glass
plate; a field stirrer; the magnetron's drifting frequency and its pulses.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from functools import lru_cache

#: The speed of light, m/s, exact by definition.
LIGHT = 299_792_458.0
#: The guide's mouth, wide and high (m), at the top of the right wall, midway between front and back.
MOUTH_WIDE = 0.078
MOUTH_HIGH = 0.018
#: From the plate's rim to the nearer walls, m.
RIM = 0.02
#: The most half waves along an edge that are summed.
MOST = 16
#: The plate's rings and the angles on each.
RINGS = 30
ANGLES = 72
#: Spots are looked for in steps of a 45th of the plate's radius; at most eight are kept.
STEPS = 45
MOST_SPOTS = 8
#: Whole turns of the turntable in an "even time" (assumed).
TURNS = 3
#: A bite is called cold with less than half the plate's mean heat.
COLD = 0.5
#: The band ovens may use, GHz.
BAND = (2.4, 2.5)
#: Where the power has fallen to 1/e at 2450 MHz, cm.
DEPTHS_CM = {"water": 1.4, "potato": 0.9, "ice": 1100.0}


def _within(x: float, low: float, high: float, what: str) -> None:
    if not (math.isfinite(x) and low <= x <= high):
        raise ValueError(f"{what} is {low:g} to {high:g}")


@dataclass(frozen=True)
class Oven:
    #: a, b, h: from side to side, front to back, floor to roof, cm.
    width_cm: float = 26.7
    depth_cm: float = 27.0
    height_cm: float = 18.8
    #: z: the food above the floor, cm.
    food_cm: float = 5.0
    #: f, GHz.
    ghz: float = 2.45
    #: Q: low where the food swallows much.
    quality: float = 20.0

    def __post_init__(self) -> None:
        _within(self.width_cm, 20, 45, "the oven's width in cm")
        _within(self.depth_cm, 20, 45, "the oven's depth in cm")
        _within(self.height_cm, 12, 30, "the oven's height in cm")
        _within(self.food_cm, 0.5, 10, "the food's height in cm")
        _within(self.ghz, 2.4, 2.5, "the frequency in GHz")
        _within(self.quality, 5, 200, "the quality")


@dataclass(frozen=True)
class HeatMap:
    #: The plate's radius, m.
    radius_m: float
    #: Ring by ring from the middle, angle by angle, the heat against the plate's mean.
    rings: tuple[tuple[float, ...], ...]
    #: The mean itself, in the field's own units.
    mean: float


@dataclass(frozen=True)
class Spot:
    #: From the plate's middle, cm: to the right (the mouth's side) and to the back.
    x_cm: float
    y_cm: float
    #: Its heat against the plate's mean.
    heat: float


@dataclass(frozen=True)
class Gap:
    #: Two spots, by their place in the list, and what lies between them.
    first: int
    second: int
    cm: float
    #: The speed of light it gives, m/s, and by what share it is off.
    light: float
    off: float


def wavelength_cm(ghz: float) -> float:
    """``λ = c/f``."""
    return LIGHT / (ghz * 1e9) * 100


def light_from(gap_cm: float, ghz: float) -> float:
    """``c = 2·d·f``: the speed of light if ``gap_cm`` were half a wavelength."""
    if not (math.isfinite(gap_cm) and gap_cm > 0):
        raise ValueError("a distance is more than naught")
    return 2 * gap_cm / 100 * ghz * 1e9


def pattern_ghz(oven: Oven, m: int, n: int, l: int) -> float:  # noqa: E741
    """``f = c/2·√((m/a)² + (n/b)² + (l/h)²)``, GHz."""
    across, along, up = m / oven.width_cm, n / oven.depth_cm, l / oven.height_cm
    return LIGHT / 2 * 100 * math.sqrt(across * across + along * along + up * up) / 1e9


def patterns_between(oven: Oven, low: float, high: float) -> list[tuple[float, int, int, int]]:
    """The sets of half waves that fit the box from ``low`` to ``high`` GHz, by frequency:
    at most one of the three numbers may be naught."""
    out = []
    for m in range(MOST + 1):
        for n in range(MOST + 1):
            for up in range(MOST + 1):
                if (m == 0) + (n == 0) + (up == 0) > 1:
                    continue
                ghz = pattern_ghz(oven, m, n, up)
                if low <= ghz <= high:
                    out.append((ghz, m, n, up))
    # Waves of one frequency by their numbers: two square roots may differ in the last bit.
    return sorted(out, key=lambda p: (round(p[0], 9), *p[1:]))


def nearest_pattern(oven: Oven) -> tuple[float, int, int, int]:
    """The box's own wave whose frequency is nearest the oven's."""
    return min(patterns_between(oven, 1.5, 3.5), key=lambda p: round(abs(p[0] - oven.ghz), 9))


def _mouth_along(ky: float) -> float:
    """The mouth's TE10 field, ``cos(π·y/w)`` over its width, summed with ``cos(k_y·y)``, against ``2w/π``."""
    u = ky * MOUTH_WIDE / math.pi
    return math.pi / 4 if abs(u - 1) < 1e-9 else math.cos(ky * MOUTH_WIDE / 2) / (1 - u * u)


def _mouth_up(kz: float, height: float) -> float:
    """The mouth's field, even over its height, summed with ``cos(k_z·z)``, against its height."""
    half = kz * MOUTH_HIGH / 2
    return math.cos(kz * (height - MOUTH_HIGH / 2)) * math.sin(half) / half


@lru_cache(maxsize=32)
def field_table(oven: Oven) -> tuple[tuple[complex, ...], ...]:
    """The waves' strengths at the food's height, by the half waves across
    (0 to :data:`MOST`) and those along (the odd ones: the mouth sits midway,
    where the even ones have a node)."""
    a, b, h, z = (oven.width_cm / 100, oven.depth_cm / 100, oven.height_cm / 100, oven.food_cm / 100)
    k0 = 2 * math.pi * oven.ghz * 1e9 / LIGHT
    upright = []
    for up in range(1, MOST + 1):
        kz = up * math.pi / h
        upright.append((kz * kz, kz * _mouth_up(kz, h) * math.sin(kz * z)))
    table = []
    for m in range(MOST + 1):
        row = []
        for n in range(1, MOST + 1, 2):
            level = (m * math.pi / a) ** 2 + (n * math.pi / b) ** 2 - k0 * k0
            total = sum((g / complex(level + kz2, k0 * k0 / oven.quality) for kz2, g in upright), 0j)
            sign = (-1) ** (m + n // 2) * (1 if m == 0 else 2)
            row.append(sign * _mouth_along(n * math.pi / b) * total)
        table.append(tuple(row))
    return tuple(table)


def heat_at(oven: Oven, x_m: float, y_m: float) -> float:
    """``|E|²`` along the plate, ``x_m`` to the right and ``y_m`` to the back of its middle."""
    a, b = oven.width_cm / 100, oven.depth_cm / 100
    x, y = a / 2 + x_m, b / 2 + y_m
    along = [math.sin(n * math.pi * y / b) for n in range(1, MOST + 1, 2)]
    total = 0j
    for m, row in enumerate(field_table(oven)):
        total += math.cos(m * math.pi * x / a) * sum(c * s for c, s in zip(row, along, strict=True))
    return total.real * total.real + total.imag * total.imag


def plate_radius_m(oven: Oven) -> float:
    """The plate reaches to 2 cm from the nearer walls."""
    return min(oven.width_cm, oven.depth_cm) / 200 - RIM


@lru_cache(maxsize=32)
def heat_map(oven: Oven) -> HeatMap:
    """The heat on the plate, each ring at the middle of its width, against the plate's mean."""
    radius = plate_radius_m(oven)
    raw = []
    for ring in range(RINGS):
        r = (ring + 0.5) * radius / RINGS
        turns = [2 * math.pi * j / ANGLES for j in range(ANGLES)]
        raw.append([heat_at(oven, r * math.cos(t), r * math.sin(t)) for t in turns])
    mean = sum((2 * i + 1) * sum(ring) for i, ring in enumerate(raw)) / (RINGS * RINGS * ANGLES)
    return HeatMap(radius_m=radius, rings=tuple(tuple(q / mean for q in ring) for ring in raw), mean=mean)


def ring_means(heat: HeatMap) -> list[float]:
    """What each ring gets on a turntable, against the plate's mean."""
    return [sum(ring) / ANGLES for ring in heat.rings]


def _checked_time(time: float) -> None:
    _within(time, 0, 10, "the time in even times")


def doses(heat: HeatMap, time: float, turning: bool) -> list[list[float]]:
    """What every bite has taken after ``time``: 1 has just melted. On the
    turntable a bite at angle ``j`` of its ring passes the angles after ``j``."""
    _checked_time(time)
    if not turning:
        return [[q * time for q in ring] for ring in heat.rings]
    passed = TURNS * ANGLES * time
    whole = math.floor(passed)
    rounds, rest, part = whole // ANGLES, whole % ANGLES, passed - whole
    out = []
    for ring in heat.rings:
        full = rounds * sum(ring)
        done = sum(ring[:rest])
        row = []
        for j in range(ANGLES):
            row.append((full + done + part * ring[(j + rest) % ANGLES]) / (TURNS * ANGLES))
            done += ring[(j + rest) % ANGLES] - ring[j]
        out.append(row)
    return out


def _share(rings: list[list[float]], least: float) -> float:
    """The share of the plate with ``least`` or more."""
    return sum((2 * i + 1) * sum(q >= least for q in ring) for i, ring in enumerate(rings)) / (RINGS * RINGS * ANGLES)


def _spread(rings: list[list[float]]) -> float:
    """The standard deviation over the plate of what is 1 in the mean."""
    total = sum((2 * i + 1) * sum((q - 1) ** 2 for q in ring) for i, ring in enumerate(rings))
    return math.sqrt(total / (RINGS * RINGS * ANGLES))


def _sixth(v: float) -> float:
    """To six places, halves up, so that mirrored spots stand in one order here and in the browser."""
    return math.floor(v * 1e6 + 0.5) / 1e6


def _middle(before: float, here: float, after: float) -> float:
    """Where between its neighbours a parabola through three heats has its top, in steps."""
    bend = before - 2 * here + after
    return 0.0 if bend == 0 else 0.5 * (before - after) / bend


@lru_cache(maxsize=32)
def spots(oven: Oven) -> tuple[Spot, ...]:
    """The plate's spots, the hottest first."""
    heat = heat_map(oven)
    step = heat.radius_m / STEPS
    side = range(-STEPS - 1, STEPS + 2)
    grid = {(i, j): heat_at(oven, i * step, j * step) / heat.mean for i in side for j in side}
    around = [(u, v) for u in (-1, 0, 1) for v in (-1, 0, 1) if (u, v) != (0, 0)]
    found = []
    for (i, j), q in grid.items():
        if i * i + j * j > STEPS * STEPS or q < 1:
            continue
        if any(grid[i + u, j + v] > q for u, v in around):
            continue
        x = i + _middle(grid[i - 1, j], q, grid[i + 1, j])
        y = j + _middle(grid[i, j - 1], q, grid[i, j + 1])
        found.append(Spot(x_cm=_sixth(x * step * 100), y_cm=_sixth(y * step * 100), heat=_sixth(q)))
    return tuple(sorted(found, key=lambda s: (-s.heat, s.x_cm, s.y_cm))[:MOST_SPOTS])


def gaps(oven: Oven) -> list[Gap]:
    """Every pair of spots, the nearest first, and the speed of light each would give."""
    found = spots(oven)
    out = []
    for second in range(len(found)):
        for first in range(second):
            p, q = found[first], found[second]
            cm = _sixth(math.hypot(p.x_cm - q.x_cm, p.y_cm - q.y_cm))
            light = light_from(cm, oven.ghz)
            out.append(Gap(first=first, second=second, cm=cm, light=light, off=light / LIGHT - 1))
    return sorted(out, key=lambda g: (round(g.cm, 5), g.first, g.second))


def power_left(food: str, cm: float) -> float:
    """``e^(−x/D)``: the share of the power still there ``cm`` deep."""
    if food not in DEPTHS_CM:
        raise ValueError("the food is water, potato or ice")
    if not (math.isfinite(cm) and cm >= 0):
        raise ValueError("a depth is naught or more")
    return math.exp(-cm / DEPTHS_CM[food])


@dataclass(frozen=True)
class MicrowaveFigures:
    #: λ and half of it, cm.
    wavelength_cm: float
    half_cm: float
    radius_cm: float
    #: The least and the most heat on the plate, at rest and turning, against the mean.
    least: float
    most: float
    turned_least: float
    turned_most: float
    #: The share of the plate with less than half the mean, at rest and turning.
    cold: float
    turned_cold: float
    #: The heat's standard deviation over the plate, at rest and turning.
    uneven: float
    turned_uneven: float
    #: The share melted now, the least and the most any bite has taken.
    melted: float
    least_dose: float
    most_dose: float
    #: The box's own waves in the band, and the nearest: its frequency and three numbers.
    patterns: int
    nearest: tuple[float, int, int, int]
    spots: tuple[Spot, ...]
    gaps: list[Gap]


def figures(oven: Oven, time: float, turning: bool) -> MicrowaveFigures:
    """The page's numbers for ``oven`` after ``time``, its plate at rest or turning."""
    heat = heat_map(oven)
    still = [list(ring) for ring in heat.rings]
    means = ring_means(heat)
    turned = [[q] * ANGLES for q in means]
    taken = doses(heat, time, turning)
    wave = wavelength_cm(oven.ghz)
    return MicrowaveFigures(
        wavelength_cm=wave,
        half_cm=wave / 2,
        radius_cm=heat.radius_m * 100,
        least=min(map(min, still)),
        most=max(map(max, still)),
        turned_least=min(means),
        turned_most=max(means),
        cold=1 - _share(still, COLD),
        turned_cold=1 - _share(turned, COLD),
        uneven=_spread(still),
        turned_uneven=_spread(turned),
        melted=_share(taken, 1),
        least_dose=min(map(min, taken)),
        most_dose=max(map(max, taken)),
        patterns=len(patterns_between(oven, *BAND)),
        nearest=nearest_pattern(oven),
        spots=spots(oven),
        gaps=gaps(oven),
    )
