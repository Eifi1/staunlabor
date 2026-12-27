"""Throwing to get about, checked: the way home of an exercise in OpenStax's *University Physics* (its numbers, the answer
worked by hand, since the book prints none), a second exercise with four minutes of air, against its printed solution; the total
momentum of all that flies about, against the law of conservation; very many small throws, against the rocket equation;
and the bundle thrown with a single throw's work, against the energy balance of a "pellet" (derived).

No measurement of an astronaut who threw something to get home was found: these cases check the model, not a rescue.

There is no time loop: the page draws the browser port (``simulate/spacethrow.ts``), held to this engine by
``simulate/cases``. The expected values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import space_throw as engine

_CONSERVED = Source(
    cite="Wikipedia, “Momentum”, §Conservation",
    url="https://en.wikipedia.org/wiki/Momentum",
    quote="In a closed system (one that does not exchange any matter with its surroundings and is not acted on by external "
    "forces) the total momentum remains constant.",
)
_EXERCISE = Source(
    cite="W. Moebs, S. J. Ling and J. Sanny, University Physics Volume 1 (OpenStax), chapter 9, additional problem 97",
    url="https://openstax.org/books/university-physics-volume-1/pages/9-additional-problems",
    quote="A 100-kg astronaut finds himself separated from his spaceship by 10 m and moving away from the spaceship at "
    "0.1 m/s. To get back to the spaceship, he throws a 10-kg tool bag away from the spaceship at 5.0 m/s.",
)
_MINUTES = Source(
    cite="Physics Forums, “Can Momentum Save an Astronaut 200m Away from the ISS?”",
    url="https://www.physicsforums.com/threads/can-momentum-save-an-astronaut-200m-away-from-the-iss.722657/",
    quote="She's 200m from the station, at rest relative to it, and has 4 min of air remaining. To get herself back, she "
    "tosses a 10 kg tool kit away from the station at 8 m/s.",
)
_SOLUTION = Source(
    cite="The exercise's printed solution (problem 87), the picture in the first post of the same thread",
    url="https://www.physicsforums.com/attachments/ggzg83u-png.165388/",
    quote="the final speed of the toolbox is v_ta = −8 m/s relative to the astronaut. […] t = x/v_a = 200 m/0.89 m/s = 225 s = "
    "3.75 min",
)
_ROCKET = Source(
    cite="Wikipedia, “Tsiolkovsky rocket equation”, §Limit of finite mass “pellet” expulsion",
    url="https://en.wikipedia.org/wiki/Tsiolkovsky_rocket_equation",
    quote="The rocket equation can also be derived as the limiting case of the speed change for a rocket that expels its "
    "fuel in the form of N pellets consecutively, as N → ∞",
)
_PELLET = Source(
    cite="Wikipedia, “Tsiolkovsky rocket equation”, §Limit of finite mass “pellet” expulsion",
    url="https://en.wikipedia.org/wiki/Tsiolkovsky_rocket_equation",
    quote="Using momentum conservation in the rocket's frame just prior to ejection, u = Δv m/m_p, from which we find "
    "Δv = v_eff m_p/√(m(m + m_p)).",
)

_PAGE = engine.Setup()
#: 100 kg with the bag, which leaves at 5 m/s as seen from the ship: 5 + 0.4/0.9 as seen from him.
_BAG = engine.Setup(astronaut_kg=90.0, tool_kg=10.0, tools=1, throw_m_s=5 + 4 / 9, drift_m_s=0.1, gap_m=10.0)
#: 80 kg without the kit, which leaves at 8 m/s as seen from her, as the printed solution has it.
_KIT = engine.Setup(astronaut_kg=80.0, tool_kg=10.0, tools=1, throw_m_s=8.0, drift_m_s=0.0, gap_m=200.0)


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    return {
        "astronaut_kg": setup.astronaut_kg,
        "tool_kg": setup.tool_kg,
        "tools": setup.tools,
        "throw_m_s": setup.throw_m_s,
        "drift_m_s": setup.drift_m_s,
        "gap_m": setup.gap_m,
        "way": setup.way,
    }


def _momentum() -> float:
    """Hers and the three tools', away from the ship, read off their places 25 and 26 s after the first throw."""
    a, b = engine.place(_PAGE, 25.0), engine.place(_PAGE, 26.0)
    tools = sum(q - p for p, q in zip(a.tools_m, b.tools_m, strict=True))
    return _PAGE.astronaut_kg * (b.gap_m - a.gap_m) + _PAGE.tool_kg * tools


CASES: tuple[Case, ...] = (
    Case(
        key="exercise",
        unit="s",
        # Away from the ship: 100·0.1 = 10·5 − 90·v, v = 40/90; 10 m at that speed.
        expected=lambda: 10 / ((10 * 5 - 100 * 0.1) / 90),
        measured=lambda: engine.figures(_BAG).home_s or 0.0,
        tolerance=1e-9,
        sources=(_EXERCISE, _CONSERVED),
        derived=True,
        setting=_setting(_BAG),
    ),
    Case(
        key="minutes",
        unit="s",
        # The kit leaves her at 8 m/s: 0 = 10·(8 − v) − 80·v, v = 80/90 = 0.89 m/s; 200 m at that speed.
        expected=lambda: 225.0,
        measured=lambda: engine.figures(_KIT).home_s or 0.0,
        tolerance=1e-9,
        sources=(_MINUTES, _SOLUTION),
        setting=_setting(_KIT),
    ),
    Case(
        key="momentum",
        unit="kg·m/s",
        # Before the first throw all 237 kg drift away at 0.1 m/s.
        expected=lambda: (225 + 3 * 4) * 0.1,
        measured=_momentum,
        tolerance=1e-9,
        sources=(_CONSERVED,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="limit",
        unit="m/s",
        # v_eff·ln(m₀/m_f) with 5 m/s, 237 and 225 kg.
        expected=lambda: 5 * math.log(237 / 225),
        measured=lambda: engine.gained(237.0, 12 / 10_000, 10_000, 5.0),
        # Ten thousand throws are not endlessly many: they fall short by some 3 parts in a million.
        tolerance=1e-5,
        sources=(_ROCKET,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="work",
        unit="m/s",
        # One tool: Δv = 5·4/237, so v_eff² · 4 = Δv²·233·237/4 is twice its work; the bundle's v_eff² has the same work on 12 kg.
        expected=lambda: math.sqrt((5 * 4 / 237) ** 2 * 233 * 237 / 4 / 12) * 12 / math.sqrt(225 * 237),
        measured=lambda: engine.figures(_PAGE).same_work_m_s,
        tolerance=1e-9,
        sources=(_PELLET,),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
