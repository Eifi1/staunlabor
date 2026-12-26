"""The drop on the pane (the page ``rainwindow``): why a small raindrop stays on a window, how large it must be to run, and how a
running one grows by the drops it meets.

A drop on a tilted pane does not slide at once: its lower edge has to be steeper than the *advancing* contact angle before it
moves forward, its upper edge flatter than the *receding* one before it lets go. Between the two the edge is pinned, and the drop
leans on this difference, the hysteresis, as on static friction (Wikipedia, "Contact angle").

**The hold** (:func:`figures`). At most ``k·γ·w·(cos θr − cos θa)`` for a drop of width ``w`` (R. de la Madrid et al., arXiv
1902.06721, equation 3.14), with ElSherbini and Jacobi's ``k = 24/π³`` as that paper gives it; against it the weight's part along
the pane, ``ϱ·g·V·sin α``. The drop is a piece of a ball standing on the pane at the mean of the two angles, so ``V = f·w³``
(derived; the volume by Wikipedia, "Spherical cap"). The hold grows as the width, the weight as its cube, and they are equal at
``w² = k·γ·(cos θr − cos θa)/(ϱ·g·f·sin α)``. A drop below that uses only a part of the difference: the angles at its two edges
are drawn apart by this part, in their cosines.

**The run** (:func:`course`). X. Li et al., "Kinetic drop friction" (Nature Communications 14, 4571, 2023), measured drops of
water and other liquids running down flat surfaces: the friction is ``F₀ + β·w·η·U`` up to 0.7 m/s, ``β`` a number for each pair
of liquid and surface. ``F₀`` is taken as the hold above. The drop swallows the drops of 1 mm that rest in its way, spread evenly,
``s`` of water for each area: ``dV = s·w·dy``, so ``w² = w₀² + 2·s·y/(3·f)``. They are at rest and take up momentum:
``ϱV·dU/dt = ϱ·g·V·sin α − w·(F₀/w + β·η·U) − ϱ·s·w·U²``, by classical Runge-Kutta in steps of 2 ms.

**The surfaces.** Glass and acrylic glass (Perspex): the angles W. Aouad et al. measured (arXiv 2407.14555, table 1), one clean
sheet each. Teflon: angles and ``β`` from Li et al.'s table 1. **For glass and acrylic no ``β`` was found**: glass borrows that of a
silicon wafer's skin of oxide (216 ± 92), acrylic that of polystyrene (104 ± 7), both from the same table. Where a drop starts to
run does not depend on ``β``, its speed does.

**What it leaves out.** The water a running drop leaves behind in its trail, which stops a real one's growth; the lengthened
shape of heavy and fast drops, and their flattening; the angles' change with the speed; dirt, scratches and the last drop's trail,
which later drops like to follow; wind, the blow of the falling drop, evaporation.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from itertools import pairwise
from typing import Literal

Surface = Literal["glass", "acrylic", "teflon"]

G_M_S2 = 9.81
#: Water: its density, kg/m³, surface tension, N/m, and viscosity, Pa·s (the last two as Li et al. have them).
DENSITY_KG_M3 = 998.0
TENSION_N_M = 0.072
VISCOSITY_PA_S = 0.92e-3
#: ElSherbini and Jacobi's shape factor.
SHAPE = 24 / math.pi**3

#: The sliders' ends: the drop's diameter as it falls, mm; the pane's tilt, degrees; how many small drops rest on a cm².
DROP_MM = (0.5, 5.0)
TILT_DEG = (10.0, 90.0)
PER_CM2 = (0.0, 8.0)

#: The drops that rest on the pane, mm across as they fell.
SMALL_MM = 1.0
#: The way down the pane that is shown, mm, and for how long at most, s; the step, s.
WAY_MM = 150.0
LONGEST_S = 10.0
STEP_S = 0.002
#: Up to here the friction was measured, m/s.
MEASURED_M_S = 0.7


@dataclass(frozen=True)
class Skin:
    """What the pane is made of: the angles at which water's edge moves forward and lets go, degrees, and the friction's β."""

    advancing_deg: float
    receding_deg: float
    friction: float


SKINS: dict[Surface, Skin] = {
    "glass": Skin(36.1, 11.6, 216.0),
    "acrylic": Skin(70.7, 25.2, 104.0),
    "teflon": Skin(122.0, 110.0, 63.0),
}


def _within(value: float, ends: tuple[float, float]) -> bool:
    return math.isfinite(value) and ends[0] <= value <= ends[1]


@dataclass(frozen=True)
class Pane:
    """A pane, the drop on it and the small ones below."""

    surface: Surface = "glass"
    #: The drop's diameter as a ball, before it lands.
    drop_mm: float = 2.0
    #: 90 is upright.
    tilt_deg: float = 90.0
    per_cm2: float = 4.0

    def __post_init__(self) -> None:
        if self.surface not in SKINS:
            raise ValueError("the pane is glass, acrylic or teflon")
        if not _within(self.drop_mm, DROP_MM):
            raise ValueError("the drop is 0.5 to 5 mm across")
        if not _within(self.tilt_deg, TILT_DEG):
            raise ValueError("the pane is tilted by 10 to 90 degrees")
        if not _within(self.per_cm2, PER_CM2):
            raise ValueError("0 to 8 small drops rest on a square centimetre")


@dataclass(frozen=True)
class Moment:
    """The running drop: how far down it is, how fast, how wide, and the ball its water would make."""

    at_s: float
    way_mm: float
    speed_m_s: float
    width_mm: float
    drop_mm: float


@dataclass(frozen=True)
class RainwindowFigures:
    #: The largest drop that stays: as a ball, and how wide it sits on the pane.
    critical_mm: float
    critical_width_mm: float
    #: The reader's drop: its water, its width and its height on the pane.
    volume_ul: float
    width_mm: float
    height_mm: float
    #: Its weight along the pane and the most its edge can hold, µN.
    weight_un: float
    hold_un: float
    runs: bool
    #: The angles at the lower and the upper edge.
    front_deg: float
    back_deg: float
    #: From which tilt on it runs; none if it stays on an upright pane too.
    least_tilt_deg: float | None
    #: The speed it settles to if it meets no other drop.
    steady_m_s: float
    #: Whether it comes to the foot of the pane shown in time; the end of what is shown; how many small drops it took along.
    arrives: bool
    end_s: float
    end_way_mm: float
    end_speed_m_s: float
    end_width_mm: float
    end_mm: float
    swallowed: float
    #: Whether it was ever faster than the friction was measured.
    too_fast: bool


@dataclass(frozen=True)
class _Law:
    """The numbers of the equation of motion: ``fill`` is f of ``V = f·w³``; ``hold`` the hold for each metre of width, N/m;
    ``pull`` the weight along the pane for each m³, N; ``water`` s, m; ``drag`` β·η, Pa·s; ``width_m`` the width at the start."""

    fill: float
    hold: float
    pull: float
    water: float
    drag: float
    width_m: float


def _ball_m3(across_mm: float) -> float:
    return math.pi / 6 * (across_mm / 1000) ** 3


def _across_mm(volume_m3: float) -> float:
    return 1000 * math.cbrt(6 * volume_m3 / math.pi)


def _law(pane: Pane) -> _Law:
    skin = SKINS[pane.surface]
    front, back = math.radians(skin.advancing_deg), math.radians(skin.receding_deg)
    mean = (front + back) / 2
    c = math.cos(mean)
    fill = math.pi / 24 * (2 - 3 * c + c**3) / math.sin(mean) ** 3
    return _Law(
        fill=fill,
        hold=SHAPE * TENSION_N_M * (math.cos(back) - math.cos(front)),
        pull=DENSITY_KG_M3 * G_M_S2 * math.sin(math.radians(pane.tilt_deg)),
        water=1e4 * pane.per_cm2 * _ball_m3(SMALL_MM),
        drag=skin.friction * VISCOSITY_PA_S,
        width_m=math.cbrt(_ball_m3(pane.drop_mm) / fill),
    )


def _width_m(law: _Law, way_m: float) -> float:
    """``w² = w₀² + 2·s·y/(3·f)``."""
    return math.sqrt(law.width_m**2 + 2 * law.water * way_m / (3 * law.fill))


def _gain(law: _Law, way_m: float, speed: float) -> float:
    """The acceleration, m/s²."""
    width = _width_m(law, way_m)
    mass = DENSITY_KG_M3 * law.fill * width**3
    drive = law.pull * law.fill * width**3 - width * (law.hold + law.drag * speed)
    return (drive - DENSITY_KG_M3 * law.water * width * speed**2) / mass


def _step(law: _Law, way: float, speed: float) -> tuple[float, float]:
    """One step of classical Runge-Kutta."""
    h = STEP_S
    v1, a1 = speed, _gain(law, way, speed)
    v2, a2 = speed + h / 2 * a1, _gain(law, way + h / 2 * v1, speed + h / 2 * a1)
    v3, a3 = speed + h / 2 * a2, _gain(law, way + h / 2 * v2, speed + h / 2 * a2)
    v4, a4 = speed + h * a3, _gain(law, way + h * v3, speed + h * a3)
    return way + h / 6 * (v1 + 2 * v2 + 2 * v3 + v4), speed + h / 6 * (a1 + 2 * a2 + 2 * a3 + a4)


def _moment(law: _Law, at_s: float, way_m: float, speed: float) -> Moment:
    width = _width_m(law, way_m)
    return Moment(at_s, 1000 * way_m, speed, 1000 * width, _across_mm(law.fill * width**3))


def _runs(law: _Law) -> bool:
    # A drop of the critical size itself stays, however the last bit falls.
    return law.pull * law.fill * law.width_m**2 > law.hold * (1 + 1e-12)


def course(pane: Pane) -> list[Moment]:
    """The drop from rest at every step down to the pane's foot, but for :data:`LONGEST_S` at most; one moment if it stays."""
    law = _law(pane)
    moments = [_moment(law, 0.0, 0.0, 0.0)]
    if not _runs(law):
        return moments
    way, speed, foot = 0.0, 0.0, WAY_MM / 1000
    for step in range(1, round(LONGEST_S / STEP_S) + 1):
        before, slower = way, speed
        way, speed = _step(law, way, speed)
        if way >= foot:
            share = (foot - before) / (way - before)
            moments.append(_moment(law, (step - 1 + share) * STEP_S, foot, slower + share * (speed - slower)))
            break
        moments.append(_moment(law, step * STEP_S, way, speed))
    return moments


def moment(moments: list[Moment], at_s: float) -> Moment:
    """The drop ``at_s`` after it let go, straight between two steps of its :func:`course`."""
    if not (math.isfinite(at_s) and 0 <= at_s <= moments[-1].at_s):
        raise ValueError("a moment from the drop's start to the end of what is shown")
    for a, b in pairwise(moments):
        if at_s <= b.at_s:
            share = (at_s - a.at_s) / (b.at_s - a.at_s)
            return Moment(
                at_s,
                a.way_mm + share * (b.way_mm - a.way_mm),
                a.speed_m_s + share * (b.speed_m_s - a.speed_m_s),
                a.width_mm + share * (b.width_mm - a.width_mm),
                a.drop_mm + share * (b.drop_mm - a.drop_mm),
            )
    return moments[-1]


def _edges_deg(skin: Skin, used: float) -> tuple[float, float]:
    """The angles at the lower and the upper edge of a drop that uses the share ``used`` of its hold."""
    front, back = math.cos(math.radians(skin.advancing_deg)), math.cos(math.radians(skin.receding_deg))
    mean = math.cos(math.radians((skin.advancing_deg + skin.receding_deg) / 2))
    lower, upper = mean - used * (mean - front), mean + used * (back - mean)
    return math.degrees(math.acos(lower)), math.degrees(math.acos(upper))


def figures(pane: Pane) -> RainwindowFigures:
    """The page's numbers for ``pane``."""
    law, skin = _law(pane), SKINS[pane.surface]
    volume = law.fill * law.width_m**3
    weight, hold = law.pull * volume, law.hold * law.width_m
    runs = _runs(law)
    critical = math.sqrt(law.hold / (law.pull * law.fill))
    front, back = _edges_deg(skin, min(1.0, weight / hold))
    upright = weight / math.sin(math.radians(pane.tilt_deg))
    moments = course(pane)
    end = moments[-1]
    return RainwindowFigures(
        critical_mm=_across_mm(law.fill * critical**3),
        critical_width_mm=1000 * critical,
        volume_ul=1e9 * volume,
        width_mm=1000 * law.width_m,
        height_mm=500 * law.width_m * math.tan(math.radians(skin.advancing_deg + skin.receding_deg) / 4),
        weight_un=1e6 * weight,
        hold_un=1e6 * hold,
        runs=runs,
        front_deg=front,
        back_deg=back,
        least_tilt_deg=math.degrees(math.asin(hold / upright)) if hold < upright else None,
        steady_m_s=(weight / law.width_m - law.hold) / law.drag if runs else 0.0,
        arrives=end.way_mm >= WAY_MM,
        end_s=end.at_s,
        end_way_mm=end.way_mm,
        end_speed_m_s=end.speed_m_s,
        end_width_mm=end.width_mm,
        end_mm=end.drop_mm,
        swallowed=(end.drop_mm**3 - pane.drop_mm**3) / SMALL_MM**3 if runs and pane.per_cm2 > 0 else 0.0,
        too_fast=max(m.speed_m_s for m in moments) > MEASURED_M_S,
    )
