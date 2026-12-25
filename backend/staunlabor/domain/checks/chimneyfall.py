"""The falling chimney, checked: where the bending is greatest and when the end of a hinged stick outruns a stone, by
the papers' formulas; the time loop's last speed against the height the column's middle has lost; and two towers that
were photographed as they broke, one of loose wooden blocks and one of masonry.

Read on 2026-12-24: Varieschi and Kamiya from arXiv's file of physics/0210033v2, the Santa Barbara demonstration from
its web page. Bartlett's photographs are taken as Varieschi and Kamiya read them; his own article was not read.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import falling_chimney as engine

_URL = "https://arxiv.org/abs/physics/0210033"
_CITE = "G. Varieschi, K. Kamiya, “Toy models for the falling chimney”, Am. J. Phys. 71 (2003), arXiv:physics/0210033"

_MOMENT = Source(
    cite=f"{_CITE}, §III, eq. (14)",
    url=_URL,
    quote="or, in a non-dimensional form Nb/(mgH) = −¼ sin θ (r/H)(1 − r/H)² … We can see that, for any angle, the "
    "bending moment is obviously zero at the bottom and at the top of the chimney, while it assumes its maximum "
    "absolute value at exactly one third of the height H.",
)
_ENERGY = Source(
    cite=f"{_CITE}, §II, eq. (4)",
    url=_URL,
    quote="gives the angular velocity θ̇² = 3 (g/H)(1 − cos θ), assuming that the chimney starts moving from rest and "
    "is initially in the vertical direction.",
)
_STRESS = Source(
    cite=f"{_CITE}, §III, eq. (16)",
    url=_URL,
    quote="σL/T a²/(mg) = −½ (1 − r/H) [(5 + 3 r/H) cos θ − 3 (1 + r/H)] ± (3/2)(H/a) sin θ (r/H)(1 − r/H)²",
)
_BLOCKS = Source(
    cite=f"{_CITE}, §IV",
    url=_URL,
    quote="We made a tower by simply stacking 24 wooden toy blocks of cubic shape, for a total height H = 0.76 m, mass "
    "m = 0.32 kg and a ratio H/a = 24 … The picture clearly shows the “rupture” due to bending of the structure at "
    "exactly half the height, r/H = 0.50, and for a small angle θ ≲ 10°",
)
_BARTLETT = Source(
    cite=f"{_CITE}, §III, on the photographs in A. A. Bartlett's article",
    url=_URL,
    quote="For example the photos in the paper by Bartlett refer to chimneys with H/a ≃ 10, breaking at about "
    "θ ≃ 20° − 25° and for r/H ≃ 0.47",
)
_STICK = Source(
    cite="University of California, Santa Barbara, Physics Lecture Demonstrations, 28.37 “Hinged stick and falling ball”",
    url="https://web.physics.ucsb.edu/~lecturedemonstrations/Composer/Pages/28.37.html",
    quote="We see that for a certain range of angles, then, the vertical component of acceleration of the end of the "
    "stick can exceed g. This happens when (3/2)g cos²θ > g, or when cos²θ > 2/3. This condition is met for all "
    "angles smaller than about 35 degrees. (cos⁻¹ √(2/3) = 35.3 degrees.)",
)

#: The source's stick: 35.3° above the level is 54.7° from the upright, as the page counts.
_EDGE_DEG = 90 - math.degrees(math.acos(math.sqrt(2 / 3)))
_STICK_SETTING = engine.Chimney(height_m=1.0, slender=40.0, strength_kpa=4000.0, tilt_deg=_EDGE_DEG)
_WHOLE = engine.Chimney(strength_kpa=4000.0)
_TOWER = engine.Chimney(height_m=0.76, slender=24.0, strength_kpa=0.0, tilt_deg=0.5)
#: The strength at which the page's chimney breaks in the middle of the photographs' 20° to 25°.
_MASONRY = engine.Chimney(strength_kpa=350.0)


def _setting(c: engine.Chimney, show: str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the column and the moment of its fall that is shown."""
    return {
        "height_m": c.height_m,
        "slender": c.slender,
        "strength_kpa": c.strength_kpa,
        "tilt_deg": c.tilt_deg,
        "show": show,
    }


def _break_share(c: engine.Chimney) -> float:
    return engine.fall(c).break_share or 0.0


def _break_deg(c: engine.Chimney) -> float:
    return math.degrees(engine.fall(c).break_rad or 0.0)


CASES: tuple[Case, ...] = (
    Case(
        key="third",
        unit="",
        # ¼ · 1/3 · (2/3)² = 1/27 of m·g·H, lying level.
        expected=lambda: 1 / 27,
        measured=lambda: engine.bending(1 / 3, math.pi / 2),
        tolerance=1e-12,
        sources=(_MOMENT,),
        setting=_setting(_WHOLE, "end"),
    ),
    Case(
        key="stick",
        unit="",
        # 3/2 · cos²(35.26°) = 1: the stick's end gains speed downwards exactly as a stone does.
        expected=lambda: 1.0,
        measured=lambda: engine.top_drop(_STICK_SETTING, engine.lean(_STICK_SETTING)),
        tolerance=1e-12,
        sources=(_STICK,),
        setting=_setting(_STICK_SETTING, "start"),
    ),
    Case(
        key="speed",
        unit="m/s",
        # H·θ' = √(3·g·H·cos 5°) = 38.3 m/s for 50 m, from eq. (4) with a start that leans.
        expected=lambda: math.sqrt(3 * 9.80665 * 50 * math.cos(math.radians(5))),
        measured=lambda: engine.fall(_WHOLE).top_m_s,
        # The time loop against the closed form.
        tolerance=1e-6,
        sources=(_ENERGY,),
        derived=True,
        setting=_setting(_WHOLE, "end"),
    ),
    Case(
        key="blocks",
        unit="",
        # The photographed tower of loose blocks: half its height.
        expected=lambda: 0.50,
        measured=lambda: _break_share(_TOWER),
        # One block of 24 is 4 % of the height, 8 % of this value; the photograph says no finer.
        tolerance=0.08,
        sources=(_BLOCKS,),
        setting=_setting(_TOWER, "break"),
    ),
    Case(
        key="blocks_lean",
        unit="°",
        # Nothing holds the blocks: 1.5·n·sin θ·x(1 − x) = cos θ first at x = ½, tan θ = 8/(3·24), θ = 6.34°.
        expected=lambda: math.degrees(math.atan(8 / (3 * 24))),
        measured=lambda: _break_deg(_TOWER),
        # The hand's sum leaves out what the turning adds, 1.5·(1 + x)·(cos θ₀ − cos θ), about a hundredth.
        tolerance=0.02,
        sources=(_STRESS, _BLOCKS),
        derived=True,
        setting=_setting(_TOWER, "break"),
    ),
    Case(
        key="photo",
        unit="",
        # Masonry chimneys photographed as they broke, 0.47 of the height up.
        expected=lambda: 0.47,
        measured=lambda: _break_share(_MASONRY),
        # Read off photographs; the model's square solid column breaks 11 % lower at the middle of their leans.
        tolerance=0.15,
        sources=(_BARTLETT, _STRESS),
        setting=_setting(_MASONRY, "break"),
    ),
)
