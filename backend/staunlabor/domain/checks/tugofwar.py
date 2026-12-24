"""Two on the ice and a rope, checked: where a woman of 58 kg and a man of 78 kg meet,
against a textbook exercise's 4.6 m; that it does not matter who hauls (derived, from the
third law); the two speeds inverse to the masses (derived); the energies, against
English Wikipedia's "doubling the mass ... halves the kinetic energy"; how hard a pull
shoes on wood hold, from OpenStax's table (derived); and a light one on wood who wins
against a heavy one on ice (derived).

The three skaters' exercises are quoted as Physics Forums' askers give them; the
textbooks they are from were not read. What the forum's askers and helpers work out
agrees with the centre of mass worked by hand.

The page draws the browser port (``simulate/tugofwar.ts``), held to this engine by
``engine-cases.json``; the expected values are the sources' numbers worked by hand,
never the engine's functions.
"""

from __future__ import annotations

import math
from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import rope_pull as engine

_WOMAN_AND_MAN = Source(
    cite="Physics Forums, “Center of Mass, Man, Woman, and Frictionless Ice” (an exercise, 7 March 2012)",
    url="https://www.physicsforums.com/threads/center-of-mass-man-woman-and-frictionless-ice.584672/",
    quote="A 58 kg woman and an 78 kg man stand 8.00 m apart on frictionless ice. How far from the woman is their CM? "
    "4.6 m",
)
_CENTER = Source(
    cite="Wikipedia, “Center of mass”, §Linear and angular momentum",
    url="https://en.wikipedia.org/wiki/Center_of_mass",
    quote="The law of conservation of momentum predicts that for any system not subjected to external forces the "
    "momentum of the system will remain constant, which means the center of mass will move with constant velocity. "
    "This applies for all systems with classical internal forces",
)
_ON_ICE = Source(
    cite="Physics Forums, “Calculating Speed in a Tug-of-War on Ice” (two exercises, 16 and 17 February 2008)",
    url="https://www.physicsforums.com/threads/calculating-speed-in-a-tug-of-war-on-ice.215806/",
    quote="James and Ramon are standing 20.0 m apart on the slippery surface of a frozen pond. Ramon has mass 60.0 kg "
    "and James has mass 90.0 kg. … Two people of equal mass, 6 meters apart, attempt a tug of war on frictionless ice. "
    "If they pull on opposite ends of the rope with equal forces, each slides 3 meters to a point midway between them. "
    "Suppose instead that only one person pulls and the other fastens the rope around his or her waist.",
)
_THIRD_LAW = Source(
    cite="W. Moebs, S. J. Ling, J. Sanny, University Physics Volume 1 (OpenStax, 2016), §5.5",
    url="https://openstax.org/books/university-physics-volume-1/pages/5-5-newtons-third-law",
    quote="First, the forces exerted (the action and reaction) are always equal in magnitude but opposite in direction. "
    "Second, these forces are acting on different bodies or systems",
)
_EXPLOSION = Source(
    cite="The Physics Classroom, “Momentum Conservation in Explosions”",
    url="https://www.physicsclassroom.com/class/momentum/Lesson-2/Momentum-Conservation-in-Explosions",
    quote="If the exploding system includes two objects or two parts, this principle can be stated in the form of an "
    "equation as m1 • ∆v1 = m2 • ∆v2",
)
_RECOIL = Source(
    cite="Wikipedia, “Recoil”",
    url="https://en.wikipedia.org/wiki/Recoil",
    quote="For the recoiling gun, this means that for a given rearward momentum, doubling the mass halves the speed and "
    "also halves the kinetic energy of the gun, making it easier to dissipate.",
)
_FRICTION = Source(
    cite="W. Moebs, S. J. Ling, J. Sanny, University Physics Volume 1 (OpenStax, 2016), §6.2, table 6.1 “Approximate "
    "Coefficients of Static and Kinetic Friction”",
    url="https://openstax.org/books/university-physics-volume-1/pages/6-2-friction",
    quote="Shoes on wood 0.9 0.7; Shoes on ice 0.1 0.05; … Steel on ice 0.04 0.02",
)
_TUG = Source(
    cite="Wikipedia (de), “Actio und Reactio”",
    url="https://de.wikipedia.org/wiki/Actio_und_Reactio",
    quote="Im Seil wirkt in jedem Augenblick in beide Richtungen immer die gleiche Kraft, auch bei ruckartigen "
    "Bewegungen. … Wer auf den Erdboden die größere Kraft ausübt und dort die größere Reaktionskraft hervorruft, wird "
    "gewinnen.",
)

_START = engine.Setup()
_COUPLE = replace(_START, left_kg=58.0, right_kg=78.0, gap_m=8.0)
_EQUALS = replace(_START, left_kg=60.0, right_kg=60.0, gap_m=6.0)
_POND = replace(_START, left_kg=60.0, right_kg=90.0, gap_m=20.0)
_WOOD = replace(_START, floor_left="wood", floor_right="wood", pull_n=600.0)
_SHOES = replace(_START, floor_left="wood", floor_right="shoes_ice", pull_n=100.0)


def _speeds() -> float:
    shown = engine.figures(_POND)
    return shown.speed_right / shown.speed_left


def _energies() -> float:
    shown = engine.figures(_START)
    return shown.energy_right_j / shown.energy_left_j


CASES: tuple[Case, ...] = (
    Case(
        key="meet",
        unit="m",
        expected=lambda: 4.6,
        measured=lambda: engine.figures(_COUPLE).path_left_m,
        # The source rounds to a tenth of a metre.
        tolerance=0.05 / 4.6,
        sources=(_WOMAN_AND_MAN, _CENTER),
        setting=asdict(_COUPLE),
    ),
    Case(
        key="waist",
        unit="m",
        # Half of 6 m, as when both pull: the rope pulls on both ends alike.
        expected=lambda: 6 / 2,
        measured=lambda: engine.figures(_EQUALS).path_left_m,
        tolerance=1e-6,
        sources=(_ON_ICE, _THIRD_LAW),
        derived=True,
        setting=asdict(_EQUALS),
    ),
    Case(
        key="speeds",
        unit="",
        # 60·v₁ = 90·v₂.
        expected=lambda: 60 / 90,
        measured=_speeds,
        tolerance=1e-6,
        sources=(_ON_ICE, _EXPLOSION),
        derived=True,
        setting=asdict(_POND),
    ),
    Case(
        key="energies",
        unit="",
        # Twice the mass at the same momentum: half the energy.
        expected=lambda: 1 / 2,
        measured=_energies,
        tolerance=1e-6,
        sources=(_RECOIL,),
        setting=asdict(_START),
    ),
    Case(
        key="grip",
        unit="N",
        # 0.9·80 kg·9.80665 m/s².
        expected=lambda: 0.9 * 80 * 9.80665,
        measured=lambda: engine.figures(_WOOD).hold_right_n,
        tolerance=1e-6,
        sources=(_FRICTION,),
        derived=True,
        setting=asdict(_WOOD),
    ),
    Case(
        key="shoes",
        unit="s",
        # The left one stands (100 N are under 0.9·40·9.80665 = 353 N); the right one gathers
        # speed at (100 − 0.05·80·9.80665)/80 = 0.760 m/s² over all 9 m.
        expected=lambda: math.sqrt(2 * 9 / ((100 - 0.05 * 80 * 9.80665) / 80)),
        measured=lambda: engine.figures(_SHOES).meet_s or 0.0,
        tolerance=1e-6,
        sources=(_FRICTION, _TUG),
        derived=True,
        setting=asdict(_SHOES),
    ),
)
