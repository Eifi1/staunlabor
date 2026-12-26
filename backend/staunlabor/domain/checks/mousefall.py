"""Falling from the tenth floor, checked: a skydiver's 10 seconds and his speed head first against two sources, Haldane's factor of
ten, a mathematician's rough 30 miles an hour for a mouse; the mouse's fall from the tenth floor worked out again over the time,
and the horse's energy against the mouse's.

A cat's 60 miles an hour (Whitney and Mehlhaff's, as The Straight Dope reports it) is **not** a case: this page gives a cat of 4 kg
123 km/h, 27 % more. The page says so.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import terminal_fall as engine

_FREE_FALL = Source(
    cite="Wikipedia, “Free fall”, §Uniform gravitational field with air resistance",
    url="https://en.wikipedia.org/wiki/Free_fall",
    quote="Using the figure of 56 m/s for the terminal velocity of a human, one finds that after 10 seconds he will have fallen "
    "348 metres and attained 94% of terminal velocity",
)
_HEAD_FIRST = Source(
    cite="P. P. Urone, R. Hinrichs, College Physics 2e (OpenStax, 2022), §5.2 “Drag Forces”",
    url="https://openstax.org/books/college-physics-2e/pages/5-2-drag-forces",
    quote="This means a skydiver with a mass of 75 kg achieves a maximum terminal velocity of about 350 km/h while traveling in a "
    "headfirst position, minimizing the area and his drag. In a spread-eagle position, that terminal velocity may decrease to about "
    "200 km/h as the area increases.",
)
_HALDANE = Source(
    cite="J. B. S. Haldane, “On Being the Right Size”, Harper's Magazine (March 1926)",
    url="https://www.cs.utexas.edu/~witchel/380L/papers/right-size.html",
    quote="Divide an animal's length, breadth, and height each by ten; its weight is reduced to a thousandth, but its surface only "
    "to a hundredth. So the resistance to falling in the case of the small animal is relatively ten times greater than the driving "
    "force.",
)
_MACKAY = Source(
    cite="N. MacKay, “Of Bombs and Boats and Mice and Men: A random tour through some scaling laws” (2012), part IV",
    url="https://arxiv.org/abs/1210.5067",
    quote="at terminal velocity, with air resistance balancing gravity, we have l²v² ∼ l³ and thus v ∼ l^(1/2) ∼ m^(1/6). If the "
    "bear's terminal velocity is roughly 150mph, then that of the mouse is roughly 30mph.",
)
_MOTION = Source(
    cite="Wikipedia, “Free fall”, §Uniform gravitational field with air resistance",
    url="https://en.wikipedia.org/wiki/Free_fall",
    quote="The object's speed versus time can be integrated over time to find the vertical position as a function of time: "
    "y = y₀ + (v∞²/g) ln cosh(gt/v∞).",
)


def _setting(height: float, mass: float, spread: float = 1.0) -> dict[str, float | str]:
    return {"height_m": height, "mass_kg": mass, "spread": spread}


def _mouse_m_s() -> float:
    """200 km/h shrunk by (0.02/75)^(1/6); the time for 30 m from arcosh, the speed after it from tanh."""
    end = 200 / 3.6 * (0.02 / 75) ** (1 / 6)
    seconds = end / 9.81 * math.acosh(math.exp(9.81 * 30 / end**2))
    return end * math.tanh(9.81 * seconds / end)


def _pages_mouse_m_s() -> float:
    """The page's own clock: the mouse's speed at the moment it is down."""
    mouse = engine.figures(engine.Drop()).mouse
    return engine.motion(mouse.end_m_s, mouse.time_s)[1]


def _ends(small_kg: float, large_kg: float) -> float:
    """How many times faster the larger one falls at last, squared."""
    return (engine.end_speed(large_kg, 1.0) / engine.end_speed(small_kg, 1.0)) ** 2


CASES: tuple[Case, ...] = (
    Case(
        key="diver",
        unit="s",
        expected=lambda: 10.0,
        measured=lambda: engine.figures(engine.Drop(348.0, 75.0)).own.time_s,
        # The source reckons with 56 m/s, the page with 200 km/h, 55.6 m/s.
        tolerance=0.005,
        sources=(_FREE_FALL,),
        setting=_setting(348, 75),
    ),
    Case(
        key="head_first",
        unit="km/h",
        expected=lambda: 350.0,
        measured=lambda: engine.figures(engine.Drop(1000.0, 75.0, 0.32)).own.end_m_s * 3.6,
        # 0.32 is the source's area times its coefficient, 0.18 m² × 0.70, over the page's 0.394 m²; "about", so 2 %.
        tolerance=0.02,
        sources=(_HEAD_FIRST,),
        setting=_setting(1000, 75, 0.32),
    ),
    Case(
        key="haldane",
        unit="",
        expected=lambda: 10.0,
        measured=lambda: _ends(0.5, 500.0),
        tolerance=1e-9,
        sources=(_HALDANE,),
        setting=_setting(914, 0.5),
    ),
    Case(
        key="mouse_mph",
        unit="km/h",
        expected=lambda: 30 * 1.609344,
        measured=lambda: engine.figures(engine.Drop(100.0, 0.02)).mouse.end_m_s * 3.6,
        # Twice "roughly" in the source, and it starts from a bear, this page from a skydiver.
        tolerance=0.08,
        sources=(_MACKAY,),
        setting=_setting(100, 0.02),
    ),
    Case(
        key="tenth_floor",
        unit="km/h",
        # 14.09 m/s at the end, 3.11 s for 30 m: 13.73 m/s.
        expected=lambda: _mouse_m_s() * 3.6,
        measured=lambda: _pages_mouse_m_s() * 3.6,
        # The same formulas by another hand.
        tolerance=1e-9,
        sources=(_MOTION,),
        derived=True,
        setting=_setting(30, 4),
    ),
    Case(
        key="energy",
        unit="",
        # 25 000 times the mass, the energy of each kilogram as its cube root.
        expected=lambda: (500 / 0.02) ** (1 / 3),
        measured=lambda: _ends(0.02, 500.0),
        tolerance=1e-9,
        sources=(_MACKAY,),
        derived=True,
        setting=_setting(1000, 4),
    ),
)
