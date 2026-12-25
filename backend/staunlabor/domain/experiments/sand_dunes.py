"""The dune that walks: the wind takes sand from its back, the steep front catches it, and the lower dune is the faster.

**The speed** (:func:`speed`). To go on by a metre a dune has to lay a metre of sand on its whole front, ``H`` high. What
the wind brings over the crest, ``q`` cubic metres a year for each metre of width, therefore moves it ``c = q/H`` (Bagnold's
argument, as Andreotti and Claudin tell it, arXiv cond-mat/0201105). Over low dunes the wind carries less; measured on
barchans in southern Peru, ``c = Q/(H₀ + H)`` holds (Andreotti, Claudin and Douady, arXiv cond-mat/0201103, equation 1), with
``Q`` and ``H₀`` from two counts of years. So the model's ``q`` is ``Q·H/(H₀ + H)``. The same
figure has a third count, Hastenrath's own of 1955 to 1958, with a line of its own: at 3 m some 15 m a year against Finkel's
17 to 18. The page names it and does not draw it.

**The shape.** Length, width and horns grow with the height as the same paper's averages from Peru do; the slip face stands at
34° (Kok and others 2012, arXiv 1201.4353). The smooth line of the back (:func:`crossing`) is the page's drawing. The dune
moves as one piece: every height of its front catches what the same height of its back loses.

**A grain's rounds** (:func:`grain`). It lies still in the ground until the back has come to it, is blown over the crest,
slides down the front and is buried again; the model puts it back at its old height, the real avalanche does not.

**The chase** (:func:`figures`, :func:`gap`). Two dunes on one line, each at its own speed, until the rear one's horns touch
the front one's back. What then follows is not computed: ``outcome`` is what computer simulations found by the two volumes'
ratio (reviewed by Kok and others 2012), a barchan's volume going with its width cubed.

**The crescent** (:func:`slices`). A cone of sand cut into slices along the wind, each moving at the speed of its own height
and giving its neighbours nothing: the thought experiment of Andreotti and Claudin.

Left out: how the wind starts the grains and how it flows round a dune; sand that arrives from upwind and is lost from the
horns, so growing and shrinking; changing winds, ripples; the least size of a dune, about a metre ("never lower than, say, 1 m", the same paper), below which it blows away.
"""

from __future__ import annotations

import math
from dataclasses import dataclass

#: ``Q``, m² a year, and ``H₀``, m: Finkel's dunes of 1955 to 1958 and Hastenrath's of 1958 to 1964.
WINDS = {"finkel": (85.0, 1.8), "hastenrath": (425.0, 10.9)}
#: Length and width, m: at no height, and for each metre of it. The horns' length for each metre of height.
LENGTH = (10.8, 5.5)
WIDTH = (8.8, 8.6)
HORNS = 9.1
#: The slip face, degrees.
SLIP_DEG = 34.0
#: The sliders' ends, m, and how far the rear dune's horns are from the front one's back at the start, m.
HEIGHT_M = (1.5, 15.0)
GAP_M = 60.0
#: Up to which share of the front dune's volume the rear one is swallowed, and from which on the two swap roles.
MERGES = 0.07
SWAPS = 0.25
#: The cone cut into slices: its height, m, and how many slices.
PILE_M = 6.0
SLICES = 21
#: What the two curves are drawn through: height, m, and speed, m a year, each point a mean of many dunes, read off figure 8
#: of Andreotti, Claudin and Douady (Finkel's filled and open circles; Hastenrath's open triangles).
FINKEL = (
    (1.0, 30.0),
    (2.0, 22.6),
    (3.0, 18.1),
    (4.0, 15.0),
    (5.0, 13.0),
    (6.0, 11.3),
    (1.0, 32.3),
    (2.0, 22.0),
    (3.0, 16.9),
    (4.0, 14.5),
    (5.0, 12.2),
    (6.0, 11.5),
    (7.0, 9.2),
)
HASTENRATH = (
    (1.6, 33.1),
    (2.0, 30.6),
    (2.55, 27.6),
    (3.0, 29.7),
    (3.55, 31.4),
    (4.0, 29.4),
    (4.55, 26.9),
    (5.0, 25.9),
    (5.5, 21.7),
)


@dataclass(frozen=True)
class Chase:
    """Two dunes on one line: the ``wind``, by whose measurements it is, and the heights of the rear and the front one, m."""

    wind: str = "finkel"
    rear_m: float = 3.0
    front_m: float = 15.0

    def __post_init__(self) -> None:
        if self.wind not in WINDS:
            raise ValueError("the wind is Finkel's or Hastenrath's")
        for value, name in ((self.rear_m, "the rear dune"), (self.front_m, "the front dune")):
            if not (math.isfinite(value) and HEIGHT_M[0] <= value <= HEIGHT_M[1]):
                raise ValueError(f"the height of {name} in metres: {HEIGHT_M[0]:g} to {HEIGHT_M[1]:g}")


@dataclass(frozen=True)
class ChaseFigures:
    """The page's figures, the rear dune's and the front one's: the speed, m a year; the time to go its own length, years;
    the sand over the crest, m³ a year for each metre of width. Then when the rear one has caught up, years, or ``None``; its
    volume over the front one's; and what simulations have such a pair do: ``never``, ``merge``, ``shed`` or ``swap``."""

    rear_speed: float
    front_speed: float
    rear_turnover: float
    front_turnover: float
    rear_sand: float
    front_sand: float
    meets: float | None
    volumes: float
    outcome: str


def speed(wind: str, height: float) -> float:
    """How far a dune (or a slice of one) of this height goes, m a year: ``Q/(H₀ + H)``."""
    carried, cut = WINDS[wind]
    return carried / (cut + height)


def length(height: float) -> float:
    """From the foot of the back to the foot of the slip face, m."""
    return LENGTH[0] + LENGTH[1] * height


def width(height: float) -> float:
    """Across the wind, m."""
    return WIDTH[0] + WIDTH[1] * height


def slip(height: float) -> float:
    """How far the slip face reaches along the ground, m."""
    return height / math.tan(math.radians(SLIP_DEG))


def crossing(height: float, level: float) -> float:
    """Where the back is at ``level``, a share of the height, m from its foot: level at the foot and at the crest."""
    return (length(height) - slip(height)) * (0.5 - math.sin(math.asin(1 - 2 * level) / 3))


def grain(height: float, level: float, travelled: float) -> tuple[float, float]:
    """A grain that began under the crest's line at ``level``, a share of the height, after the dune has ``travelled`` m:
    where it lies, m from the foot of the back, and how far the dune has gone since the grain came to rest there, m."""
    back = crossing(height, level)
    front = length(height) - level * slip(height)
    since = (front - (length(height) - slip(height)) + travelled) % (front - back)
    return front - since, since


def figures(chase: Chase) -> ChaseFigures:
    """The page's figures for ``chase``."""
    rear, front = speed(chase.wind, chase.rear_m), speed(chase.wind, chase.front_m)
    volumes = (width(chase.rear_m) / width(chase.front_m)) ** 3
    meets = GAP_M / (rear - front) if chase.rear_m < chase.front_m else None
    if meets is None:
        outcome = "never"
    elif volumes < MERGES:
        outcome = "merge"
    else:
        outcome = "swap" if volumes > SWAPS else "shed"
    return ChaseFigures(
        rear_speed=rear,
        front_speed=front,
        rear_turnover=length(chase.rear_m) / rear,
        front_turnover=length(chase.front_m) / front,
        rear_sand=rear * chase.rear_m,
        front_sand=front * chase.front_m,
        meets=meets,
        volumes=volumes,
        outcome=outcome,
    )


def gap(chase: Chase, years: float) -> float:
    """From the rear dune's horns to the front one's back after ``years``, m; never less than naught."""
    closing = speed(chase.wind, chase.rear_m) - speed(chase.wind, chase.front_m)
    return max(0.0, GAP_M - closing * years)


def slices(years: float) -> list[tuple[float, float, float]]:
    """The cone's slices after ``years`` of Finkel's wind: each one's distance from the middle, its back and its front
    foot, m, the cone's middle having begun at naught."""
    if not (math.isfinite(years) and years >= 0):
        raise ValueError("the years: naught or more")
    radius = slip(PILE_M)
    found = []
    for k in range(SLICES):
        aside = radius * ((2 * k + 1) / SLICES - 1)
        half = math.sqrt(radius**2 - aside**2)
        gone = years * speed("finkel", PILE_M * (1 - abs(aside) / radius))
        found.append((aside, gone - half, gone + half))
    return found
