"""How a cloud charges itself: ice crystals brush past soft hail, each touch parts a little charge, and the fall draws the two charges apart until
the field between them lets lightning go (the page ``cloudcharge``).

**The touches.** Soft hail (graupel) of the diameter ``D`` falls through the air at ``v = √(4·g·ρ_g·D/(3·c·ρ))``. The ice crystals ride with the
air, so that ``v`` is also the speed at which each graupel sweeps past them: ``(π/4)·D²·v·N_i`` crystals a second lie in its way. One in ten of
these touches and comes off again with a charge ``q``. ``q`` is the reader's below -20 °C, nothing at the reversal temperature -15 °C, and as much with
the other sign from -10 °C up; between them the page takes a straight line, a choice of its own. Both signs are always made alike: the cloud as a
whole stays neutral.

**The parting.** The page rides with the graupel: an updraught as fast as its fall holds it in a layer 1.5 km deep. The crystals rise out of that
layer at ``v`` and gather above it, at most as far as the cloud's top. Both are columns of 1 km radius. Every charged slice is a disc, and the field
is the sum over the discs on their axis, at the upper edge of the layer, where graupel's charge ends and the crystals' alone begins.

**The flash.** At 186 kV/m, measured on balloon flights just before nearby lightning, a flash takes two fifths of what stands parted.
One cloud, one field: real flashes start at many fields, and how they start is not settled.

**How it is reckoned.** In slices of 25 m and steps in which the crystals rise by one slice; the field between two steps goes in a straight line. A flash
within a step takes its share of the charges at the step's end.

Left out: charging by the field already there (induction); the dependence of ``q`` on the cloud's water, on the crystals' size and on the speed of
the touch; graupel that grows, melts or falls out; the lower positive layer of real clouds; the charge that gathers at the cloud's edge; the image
of the charges in the ground; wind and eddies; the force of the field on the charged ice.

Sources: see :mod:`staunlabor.domain.checks.cloudcharge`.
"""

from __future__ import annotations

import math
from collections.abc import Iterator
from dataclasses import dataclass

G = 9.81
#: The vacuum's permittivity, F/m.
EPS0 = 8.8541878128e-12
#: The air at some 6 km in the standard atmosphere, kg/m³.
AIR_KG_M3 = 0.66
#: Soft hail's density, kg/m³, and its drag coefficient: the page's choices, usual in cloud models.
GRAUPEL_KG_M3 = 400.0
DRAG = 0.6
#: Of the crystals in a graupel's way, how many touch it and come off again.
PARTED = 0.1
#: Where the charge a touch leaves changes its sign, °C, and how far from there it is whole, °C.
REVERSAL_C = -15.0
RAMP_C = 5.0
#: The layer in which soft hail and crystals meet, how high above its foot the cloud ends, and the column's radius, m.
ZONE_M = 1500.0
TOP_M = 5000.0
RADIUS_M = 1000.0
#: The field at which a flash goes, V/m, and the share of the parted charge it takes.
FLASH_V_M = 186_000.0
TAKEN = 0.4
#: How long the page watches the cloud, s.
WATCH_S = 3600.0

SLICE_M = 25.0
ZONE_SLICES = 60
SLICES = 200
#: Slices in one band of the drawing.
BAND = 10

TEMP_C = (-30.0, -5.0)
CHARGE_FC = (5.0, 50.0)
SIZE_MM = (1.0, 5.0)
GRAUPEL_M3 = (50.0, 1000.0)
CRYSTALS_L = (10.0, 200.0)


@dataclass(frozen=True)
class Setup:
    """The cloud's layer: its temperature, °C; the charge of a touch far from the reversal, fC; soft hail's diameter, mm, and number in a cubic
    metre; ice crystals in a litre."""

    temp_c: float = -20.0
    charge_fc: float = 20.0
    size_mm: float = 3.0
    graupel_m3: float = 500.0
    crystals_l: float = 100.0

    def __post_init__(self) -> None:
        for name, value, (least, most) in (
            ("the temperature, °C,", self.temp_c, TEMP_C),
            ("the charge of a touch, fC,", self.charge_fc, CHARGE_FC),
            ("soft hail's diameter, mm,", self.size_mm, SIZE_MM),
            ("soft hail in a cubic metre", self.graupel_m3, GRAUPEL_M3),
            ("ice crystals in a litre", self.crystals_l, CRYSTALS_L),
        ):
            if not least <= value <= most:
                raise ValueError(f"{name} is from {least:g} to {most:g}")


@dataclass(frozen=True)
class Flash:
    """When a flash goes, s, and the charge it takes from each side, C."""

    t_s: float
    charge_c: float


@dataclass(frozen=True)
class Point:
    """The field at the layer's upper edge at one time, kV/m: above naught it points down, the positive charge being on top."""

    t_s: float
    kv_m: float


@dataclass(frozen=True)
class Band:
    """The charge on soft hail and on the crystals in one band of the cloud, nC/m³, and the height of its middle over the layer's foot, m."""

    height_m: float
    graupel: float
    crystals: float


@dataclass(frozen=True)
class ChargeFigures:
    """What the graupel takes from a touch, fC with its sign; its fall, m/s; its touches a second; the charge parted in the layer, C/km³ in a
    minute; soft hail's weight, g/m³; the field's course and the flashes in the hour; the mean time between two flashes, s; the charge standing
    parted just before the first flash, C."""

    graupel_fc: float
    fall_m_s: float
    touches_s: float
    parted_c_km3_min: float
    graupel_g_m3: float
    course: tuple[Point, ...]
    flashes: tuple[Flash, ...]
    interval_s: float | None
    parted_c: float | None


@dataclass(frozen=True)
class Moment:
    """The cloud at one time: the field at the layer's upper edge, kV/m, the flashes so far, how long ago the last one was, s, the charge that
    stands parted, C, and where the charges are, from the layer's foot up."""

    kv_m: float
    flashes: int
    since_s: float | None
    parted_c: float
    bands: tuple[Band, ...]


def _touch_fc(s: Setup) -> float:
    """The charge soft hail takes from one touch, fC: negative in the cold."""
    return s.charge_fc * min(1.0, max(-1.0, (s.temp_c - REVERSAL_C) / RAMP_C))


def _fall(s: Setup) -> float:
    return math.sqrt(4 * G * GRAUPEL_KG_M3 * s.size_mm / 1000 / (3 * DRAG * AIR_KG_M3))


def _touches(s: Setup) -> float:
    return PARTED * math.pi / 4 * (s.size_mm / 1000) ** 2 * _fall(s) * 1000 * s.crystals_l


def _reach(distance: float) -> float:
    return distance - math.hypot(distance, RADIUS_M)


#: The field at the layer's upper edge of one slice charged with 1 C/m³, V/m, by its distance from the edge in slices.
_WEIGHTS = tuple((_reach((i + 1) * SLICE_M) - _reach(i * SLICE_M)) / (2 * EPS0) for i in range(SLICES))


@dataclass
class _Cloud:
    """The charge on the graupel in every slice of the layer alike, C/m³; that on the crystals in every slice up to the cloud's top; and what has
    gathered at the top, as if in one slice."""

    graupel: float
    crystals: list[float]
    top: float

    def field(self) -> float:
        above = sum(w * c for w, c in zip(_WEIGHTS, self.crystals[ZONE_SLICES:], strict=False))
        within = reversed(self.crystals[:ZONE_SLICES])
        below = sum(w * (c + self.graupel) for w, c in zip(_WEIGHTS, within, strict=False))
        return above - below + _WEIGHTS[SLICES - ZONE_SLICES] * self.top

    def parted_c(self) -> float:
        """The charge that stands over the layer, with its sign, and as much of the other within it."""
        return math.pi * RADIUS_M**2 * SLICE_M * (sum(self.crystals[ZONE_SLICES:]) + self.top)


def _steps(s: Setup) -> Iterator[tuple[float, float, Flash | None, _Cloud]]:
    """The cloud after each step: the time, the field, V/m, a flash within the step, and the charges."""
    step_s = SLICE_M / _fall(s)
    gain = -_touch_fc(s) * 1e-15 * _touches(s) * s.graupel_m3 * step_s
    cloud = _Cloud(0.0, [0.0] * SLICES, 0.0)
    before = 0.0
    n = 0
    while True:
        n += 1
        half = [c + gain / 2 for c in cloud.crystals[:ZONE_SLICES]]
        entered = [gain / 2, *(c + gain / 2 for c in half[:-1])]
        cloud.top += cloud.crystals[-1]
        cloud.crystals = [*entered, half[-1], *cloud.crystals[ZONE_SLICES:-1]]
        cloud.graupel -= gain
        now = cloud.field()
        flash = None
        if abs(now) >= FLASH_V_M:
            share = (FLASH_V_M - abs(before)) / (abs(now) - abs(before))
            flash = Flash((n - 1 + share) * step_s, TAKEN * abs(cloud.parted_c()))
            left = 1 - TAKEN
            cloud = _Cloud(cloud.graupel * left, [c * left for c in cloud.crystals], cloud.top * left)
            now *= left
        yield n * step_s, now, flash, cloud
        before = now


def _course(s: Setup) -> tuple[tuple[Point, ...], tuple[Flash, ...]]:
    course, flashes = [Point(0.0, 0.0)], []
    for t_s, volts, flash, _ in _steps(s):
        if flash:
            flashes.append(flash)
            top = math.copysign(FLASH_V_M / 1000, volts)
            course += [Point(flash.t_s, top), Point(flash.t_s, top * (1 - TAKEN))]
        course.append(Point(t_s, volts / 1000))
        if t_s >= WATCH_S:
            break
    return tuple(course), tuple(f for f in flashes if f.t_s <= WATCH_S)


def moment(s: Setup, shown: ChargeFigures, t_s: float) -> Moment:
    """The cloud ``t_s`` seconds after the first touch; ``shown`` is its hour, :func:`figures`."""
    if not 0 <= t_s <= WATCH_S:
        raise ValueError(f"the time is from 0 to {WATCH_S:g} s")
    cloud = _Cloud(0.0, [0.0] * SLICES, 0.0)
    for at, _, _, then in _steps(s):
        if at > t_s:
            break
        cloud = _Cloud(then.graupel, then.crystals, then.top)
    later = next(i for i, p in enumerate(shown.course) if p.t_s >= t_s and i > 0)
    a, b = shown.course[later - 1], shown.course[later]
    gone = [f.t_s for f in shown.flashes if f.t_s <= t_s]
    return Moment(
        kv_m=a.kv_m + (b.kv_m - a.kv_m) * (t_s - a.t_s) / (b.t_s - a.t_s),
        flashes=len(gone),
        since_s=t_s - gone[-1] if gone else None,
        parted_c=abs(cloud.parted_c()),
        bands=tuple(
            Band(
                height_m=(i + BAND / 2) * SLICE_M,
                graupel=1e9 * cloud.graupel if i < ZONE_SLICES else 0.0,
                crystals=1e9 * (sum(cloud.crystals[i : i + BAND]) + (cloud.top if i + BAND == SLICES else 0.0)) / BAND,
            )
            for i in range(0, SLICES, BAND)
        ),
    )


def figures(s: Setup) -> ChargeFigures:
    course, flashes = _course(s)
    touches = _touches(s)
    gone = len(flashes) - 1
    return ChargeFigures(
        graupel_fc=_touch_fc(s),
        fall_m_s=_fall(s),
        touches_s=touches,
        parted_c_km3_min=abs(_touch_fc(s)) * 1e-15 * touches * s.graupel_m3 * 1e9 * 60,
        graupel_g_m3=1000 * GRAUPEL_KG_M3 * math.pi / 6 * (s.size_mm / 1000) ** 3 * s.graupel_m3,
        course=course,
        flashes=flashes,
        interval_s=(flashes[-1].t_s - flashes[0].t_s) / gone if gone > 0 else None,
        parted_c=flashes[0].charge_c / TAKEN if flashes else None,
    )
