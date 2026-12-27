"""The suitcase on the belt, checked: the motor's work for the crate of a much discussed exercise, 432 J; the heat, the time and the
rubbed way of the page's suitcase by the formulas of a lesson; the belt's way, twice the suitcase's; and the heat of four belts
in steps, worked out belt by belt (derived).

The task named Wikipedia's "Conveyor belt" and "Kinetic friction"; neither says a word about the half. The crate's 432 J is the
answer the exercise gives, quoted by the reader who asked about it; the thread's replies derive it. The luggage belts in steps come
from two US patents, which name speeds and no energies.

There is no time loop: the page draws the browser port (``simulate/conveyor.ts``), held to this engine by ``simulate/cases``; what is
measured here is the engine's :func:`figures`. The expected values are worked by hand.
"""

from __future__ import annotations

from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import friction_belt as engine

_THREAD_URL = (
    "https://www.physicsforums.com/threads/why-is-the-work-done-double-its-expected-value-conveyer-belt.1052446/"
)
_THREAD = "Physics Forums, “Why is the work done double its expected value? (conveyer belt)” (2023)"
_LESSON_URL = "https://www.varsitytutors.com/practice/lessons/physics/dynamic-equilibrium-conveyor-belt"
_LESSON = "Varsity Tutors, “Dynamic Equilibrium on a Conveyor Belt”, §4"

_CRATE = Source(
    cite=f"{_THREAD}, #1",
    url=_THREAD_URL,
    quote="A 300kg crate is dropped vertically onto a conveyer belt moving at constant speed of 1.20m/s under the action of "
    "motor. If coefficient of kinetic friction is 0.400 find work done my the motor. … My calculations show that the answer "
    "should be equal to work done on crate to make it reach the same velocity which is equal to 216 J but the answer given is "
    "432 J",
)
_TWICE = Source(
    cite=f"{_THREAD}, #4",
    url=_THREAD_URL,
    quote="In reaching the belt speed, v, the crate had an average speed of v/2. So the belt has travelled twice as far against "
    "the frictional force as the crate has been pushed by it.",
)
_BELT_FRAME = Source(
    cite=f"{_THREAD}, #7",
    url=_THREAD_URL,
    quote="I saw a crate moving at horizontal speed ##v## drop on the crate, slide for a while and then come to rest. I conclude "
    "that its kinetic energy was entirely converted into thermal energy that raised the temperature of the rubbing surfaces.",
)
_HEAT = Source(
    cite=_LESSON,
    url=_LESSON_URL,
    quote="the energy dissipated as heat equals exactly ½mv b ² — the same as the kinetic energy gained by the object. This "
    "means the belt's motor must supply twice the kinetic energy delivered to the object, with half going to useful kinetic "
    "energy and half to thermal energy.",
)
_WAYS = Source(
    cite=_LESSON,
    url=_LESSON_URL,
    quote="Time to Reach Equilibrium t_eq = v_b / (μ_k × g) … d_obj = ½ × μ_k × g × t_eq² | d_belt = v_b × t_eq | "
    "Δs = d_belt − d_obj = v_b² / (2 × μ_k × g)",
)
_FRICTION = Source(
    cite="OpenStax, University Physics Volume 1, § 6.2 Friction, table 6.1",
    url="https://openstax.org/books/university-physics-volume-1/pages/6-2-friction",
    quote="Rubber on dry concrete 1.0 0.7 Rubber on wet concrete 0.5-0.7 0.3-0.5 Wood on wood 0.5 0.3",
)
_STEPS = Source(
    cite="US patent 6,471,039 B1, “Conveyor system and a method for operating same”, Background art",
    url="https://patents.google.com/patent/US6471039B1/en",
    quote="The luggage is accelerated stepwise from a handling speed of, e.g., 0.5 m/s to a conveying speed of, e.g., 7.6 m/s "
    "via a number of acceleration sections, e.g., six, situated in series, where a following section runs with a higher, constant "
    "speed than the preceding section.",
)

_G = 9.80665
_PAGE = engine.Drop()
_CRATE_DROP = engine.Drop(mass_kg=300.0, speed_m_s=1.2, friction=0.4)
_ROUGH = replace(_PAGE, speed_m_s=3.0, friction=0.7)
_SMOOTH = replace(_PAGE, friction=0.1)
_FOUR = replace(_PAGE, belts=4)


def _setting(drop: engine.Drop) -> dict[str, float | str]:
    """What "Set it up" sets."""
    return {key: float(value) for key, value in asdict(drop).items()}


CASES: tuple[Case, ...] = (
    Case(
        key="crate",
        unit="J",
        # The answer given: 432 J, which is 300 kg · (1.2 m/s)².
        expected=lambda: 432.0,
        measured=lambda: engine.figures(_CRATE_DROP).motor_j,
        tolerance=1e-9,
        sources=(_CRATE, _TWICE),
        setting=_setting(_CRATE_DROP),
    ),
    Case(
        key="heat",
        unit="J",
        # ½ · 20 kg · (2 m/s)² = 40 J.
        expected=lambda: 0.5 * 20 * 2**2,
        measured=lambda: engine.figures(_PAGE).heat_j,
        tolerance=1e-9,
        sources=(_HEAT, _BELT_FRAME),
        setting=_setting(_PAGE),
    ),
    Case(
        key="time",
        unit="s",
        # 3 m/s / (0.7 · 9.80665 m/s²) = 0.437 s.
        expected=lambda: 3 / (0.7 * _G),
        measured=lambda: engine.figures(_ROUGH).slide_s,
        tolerance=1e-9,
        sources=(_WAYS, _FRICTION),
        setting=_setting(_ROUGH),
    ),
    Case(
        key="rub",
        unit="m",
        # (2 m/s)² / (2 · 0.3 · 9.80665 m/s²) = 0.680 m.
        expected=lambda: 2**2 / (2 * 0.3 * _G),
        measured=lambda: engine.figures(_PAGE).rub_m,
        tolerance=1e-9,
        sources=(_WAYS, _FRICTION),
        setting=_setting(_PAGE),
    ),
    Case(
        key="twice",
        unit="m",
        # The suitcase moves ½ · 0.1 · 9.80665 · (2.039 s)² = 2.04 m, the belt twice that: 4.08 m.
        expected=lambda: 2 * 0.5 * 0.1 * _G * (2 / (0.1 * _G)) ** 2,
        measured=lambda: engine.figures(_SMOOTH).belt_m,
        tolerance=1e-9,
        sources=(_TWICE, _WAYS),
        setting=_setting(_SMOOTH),
    ),
    Case(
        key="steps",
        unit="J",
        # Four steps of 0.5 m/s: 4 · ½ · 20 kg · (0.5 m/s)² = 10 J.
        expected=lambda: sum(0.5 * 20 * (after - was) ** 2 for was, after in ((0, 0.5), (0.5, 1), (1, 1.5), (1.5, 2))),
        measured=lambda: engine.figures(_FOUR).heat_j,
        tolerance=1e-9,
        sources=(_HEAT, _STEPS),
        derived=True,
        setting=_setting(_FOUR),
    ),
)
