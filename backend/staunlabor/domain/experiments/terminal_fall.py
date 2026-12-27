"""Falling from the tenth floor (the page ``mousefall``): bodies of one shape and very different size fall side by side, a mouse,
one the visitor sets and a horse. The mouse soon falls no faster; the horse is still being sped up when it is down.

The thought is J. B. S. Haldane's ("On Being the Right Size", Harper's Magazine, March 1926): "Divide an animal's length, breadth, and
height each by ten; its weight is reduced to a thousandth, but its surface only to a hundredth. So the resistance to falling in the
case of the small animal is relatively ten times greater than the driving force." He names no experiment for it, and this page
needs none: no animal is dropped, the masses are numbers.

**The end speed** (:func:`end_speed`). The air pushes with ``½·ρ·C·A·v²``; at ``v_end = √(2·m·g/(ρ·C·A))`` that is the weight, and the
body falls no faster (English Wikipedia, "Terminal velocity"). For bodies of one shape and density ``A`` grows as ``m^(2/3)``, so
``v_end`` grows as ``m^(1/6)`` (N. MacKay, arXiv:1210.5067: "l²v² ∼ l³ and thus v ∼ l^(1/2) ∼ m^(1/6)"). The shape is set by one
measured body: a skydiver of 75 kg, belly down, who falls 200 km/h (OpenStax, *College Physics 2e*, §5.2). That a mouse and a horse
are such bodies is **the page's assumption**, and so is that ``C`` does not change with the size. ``spread`` widens or narrows the
visitor's own body.

**The way there** (:func:`speed_after`, :func:`time_for`, :func:`motion`). From rest, ``v = v_end·tanh(g·t/v_end)`` and
``y = v_end²/g·ln cosh(g·t/v_end)`` (Wikipedia, "Free fall"); the time taken out, ``v = v_end·√(1 − e^(−2·g·h/v_end²))``. No time loop.

**What it brings to the ground** (:func:`as_from`). ``v²/2`` joules a kilogram, the same as after a fall without air from
``H·(1 − e^(−h/H))`` metres with ``H = v_end²/(2·g)``. ``H`` is the height no fall through air can outdo, and it grows as ``m^(1/3)``, as
the body's length: that is the page's insight. What a landing does to a body is **not** modelled.

**Left out**: turning and tumbling, fur and tails, wind, the walls of a shaft and the air growing denser on the way down, the
air the body drags along, and everything after the first touch.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

G_M_S2 = 9.81
#: OpenStax's density of the air.
AIR_KG_M3 = 1.21
#: OpenStax's skydiver, spread-eagle: his mass and end speed.
DIVER_KG = 75.0
DIVER_M_S = 200 / 3.6
#: The two that always fall along; the page's choice.
MOUSE_KG = 0.02
HORSE_KG = 500.0
#: "As good as the end speed": this share of it.
NEAR = 0.95

#: What can be asked: lowest and highest.
HEIGHT_M = (3.0, 1000.0)
MASS_KG = (0.002, 1000.0)
SPREAD = (0.3, 3.0)


@dataclass(frozen=True)
class Drop:
    #: How deep it goes down; ten floors of 3 m.
    height_m: float = 30.0
    #: The visitor's own body; 4 kg, a cat's.
    mass_kg: float = 4.0
    #: How much area it turns to the air, against the skydiver's shape at this mass.
    spread: float = 1.0

    def __post_init__(self) -> None:
        for value, (low, high), what in (
            (self.height_m, HEIGHT_M, "the fall is 3 to 1000 m deep"),
            (self.mass_kg, MASS_KG, "the body weighs 0.002 to 1000 kg"),
            (self.spread, SPREAD, "it turns 0.3 to 3 times the usual area to the air"),
        ):
            if not (math.isfinite(value) and low <= value <= high):
                raise ValueError(what)


@dataclass(frozen=True)
class Faller:
    mass_kg: float
    end_m_s: float
    #: How deep it has fallen when it is as good as at its end speed.
    near_m: float
    landing_m_s: float
    time_s: float
    #: From so high it would come down as fast without air.
    as_from_m: float
    #: What each of its kilograms brings to the ground.
    energy_j_kg: float


@dataclass(frozen=True)
class MousefallFigures:
    mouse: Faller
    own: Faller
    horse: Faller
    #: The same fall without air, for every mass.
    bare_m_s: float
    bare_s: float


def drag_area(mass_kg: float, spread: float) -> float:
    """``C·A``, m²: the skydiver's, shrunk or grown with the mass to the power 2/3."""
    diver = 2 * DIVER_KG * G_M_S2 / (AIR_KG_M3 * DIVER_M_S**2)
    return spread * diver * (mass_kg / DIVER_KG) ** (2 / 3)


def end_speed(mass_kg: float, spread: float) -> float:
    """The speed at which the air pushes back with just the weight, m/s."""
    return math.sqrt(2 * mass_kg * G_M_S2 / (AIR_KG_M3 * drag_area(mass_kg, spread)))


def as_from(end_m_s: float, height_m: float) -> float:
    """The height from which a fall without air ends as fast."""
    most = end_m_s**2 / (2 * G_M_S2)
    return -most * math.expm1(-height_m / most)


def speed_after(end_m_s: float, height_m: float) -> float:
    """How fast it is after falling so deep, m/s."""
    return math.sqrt(2 * G_M_S2 * as_from(end_m_s, height_m))


def time_for(end_m_s: float, height_m: float) -> float:
    """How long it takes to fall so deep, s."""
    x = G_M_S2 * height_m / end_m_s**2
    return end_m_s / G_M_S2 * (x + math.log1p(math.sqrt(-math.expm1(-2 * x))))


def motion(end_m_s: float, t_s: float) -> tuple[float, float]:
    """How deep it has fallen after so long, m, and how fast it is then, m/s."""
    x = G_M_S2 * t_s / end_m_s
    return end_m_s**2 / G_M_S2 * (x + math.log1p(math.exp(-2 * x)) - math.log(2)), end_m_s * math.tanh(x)


def bare_motion(t_s: float) -> tuple[float, float]:
    """The same without air."""
    return G_M_S2 * t_s**2 / 2, G_M_S2 * t_s


def faller(mass_kg: float, spread: float, height_m: float) -> Faller:
    end = end_speed(mass_kg, spread)
    same = as_from(end, height_m)
    return Faller(
        mass_kg=mass_kg,
        end_m_s=end,
        near_m=-(end**2) / (2 * G_M_S2) * math.log1p(-(NEAR**2)),
        landing_m_s=speed_after(end, height_m),
        time_s=time_for(end, height_m),
        as_from_m=same,
        energy_j_kg=G_M_S2 * same,
    )


def figures(drop: Drop) -> MousefallFigures:
    """The page's numbers: the mouse, the visitor's body, the horse, and a fall without air."""
    bare_s = math.sqrt(2 * drop.height_m / G_M_S2)
    return MousefallFigures(
        mouse=faller(MOUSE_KG, 1.0, drop.height_m),
        own=faller(drop.mass_kg, drop.spread, drop.height_m),
        horse=faller(HORSE_KG, 1.0, drop.height_m),
        bare_m_s=bare_motion(bare_s)[1],
        bare_s=bare_s,
    )
