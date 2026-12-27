"""The cart pulls back, checked: OpenStax's professor with her cart, twice; the pull a rolling cart needs, by Wikipedia's example; and,
derived, the push at which the hooves slip on ice and the time to a walk by the momentum.

The professor is the page's model with other numbers: 24 N on a cart of 19 kg are 0.129 of its weight. That the traces pull the horse as hard
as the cart is built in, and so is no case.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import horse_and_cart as engine

_BOOK = "OpenStax, College Physics 2e"
_PROFESSOR = Source(
    cite=f"{_BOOK}, §4.4, Example 4.3",
    url="https://openstax.org/books/college-physics-2e/pages/4-4-newtons-third-law-of-motion-symmetry-in-forces",
    quote="Her mass is 65.0 kg, the cart’s is 12.0 kg, and the equipment’s is 7.0 kg. Calculate the acceleration produced when the professor "
    "exerts a backward force of 150 N on the floor. All forces opposing the motion, such as friction on the cart’s wheels and air "
    "resistance, total 24.0 N.",
)
_HANDS = Source(
    cite=f"{_BOOK}, §4.4, Example 4.4",
    url=_PROFESSOR.url,
    quote="It is interesting that this force is significantly less than the 150-N force the professor exerted backward on the floor. Not all "
    "of that 150-N force is transmitted to the cart; some of it accelerates the professor.",
)
_TOW = Source(
    cite="Wikipedia, Rolling resistance",
    url="https://en.wikipedia.org/wiki/Rolling_resistance",
    quote="means that it would only take 0.01 pounds to tow a vehicle weighing one pound. For a 1000-pound vehicle, it would take 1000 times "
    "more tow force, i.e. 10 pounds.",
)
_GRIP = Source(
    cite=f"{_BOOK}, §5.1, Table 5.1 (static, kinetic)",
    url="https://openstax.org/books/college-physics-2e/pages/5-1-friction",
    quote="Shoes on ice 0.1 0.05",
)
_LAW = Source(
    cite="Isaac Newton, The Mathematical Principles of Natural Philosophy, translated by Andrew Motte (1846), Law II",
    url="https://en.wikisource.org/wiki/Page:Newton%27s_Principia_(1846).djvu/89",
    quote="The alteration of motion is ever proportional to the motive force impressed; and is made in the direction of the right line in "
    "which that force is impressed.",
)
_WALK = Source(
    cite="Wikipedia, Horse gait",
    url="https://en.wikipedia.org/wiki/Horse_gait",
    quote="The walk is a four-beat gait that averages about 7 kilometres per hour (4.3 mph).",
)

#: The professor's push, herself, and her cart with 24 N against it.
_CART = engine.Setup(push_n=150.0, horse_kg=65.0, cart_kg=19.0, rolling=24 / (19 * 9.80665))
_POUND_KG = 0.45359237
_TOWED = engine.Setup(push_n=100.0, cart_kg=1000 * _POUND_KG, rolling=0.01)
_ICE = engine.Setup(push_n=680.0, ground="ice")


def _setting(at: engine.Setup) -> dict[str, float | str]:
    return {
        "push_n": at.push_n,
        "ground": at.ground,
        "horse_kg": at.horse_kg,
        "cart_kg": at.cart_kg,
        "rolling": at.rolling,
    }


def _steady_n() -> float:
    steady = engine.figures(_TOWED).steady
    return steady.trace_n if steady else 0.0


CASES: tuple[Case, ...] = (
    Case(
        key="professor",
        unit="m/s²",
        expected=lambda: 1.5,
        measured=lambda: engine.figures(_CART).accel_m_s2,
        tolerance=1e-6,
        sources=(_PROFESSOR,),
        setting=_setting(_CART),
    ),
    Case(
        key="hands",
        unit="N",
        expected=lambda: 53.0,
        measured=lambda: engine.figures(_CART).first.trace_n,
        # The book rounds 28.5 N to 29 before it adds 24.
        tolerance=0.01,
        sources=(_HANDS, _PROFESSOR),
        setting=_setting(_CART),
    ),
    Case(
        key="tow",
        unit="N",
        expected=lambda: 10 * _POUND_KG * 9.80665,
        measured=_steady_n,
        tolerance=1e-6,
        sources=(_TOW,),
        setting=_setting(_TOWED),
    ),
    Case(
        key="slip",
        unit="N",
        expected=lambda: 0.1 * 700 * 9.80665,
        measured=lambda: engine.figures(_ICE).grip_n,
        tolerance=1e-6,
        sources=(_GRIP,),
        setting=_setting(_ICE),
        derived=True,
    ),
    Case(
        key="walk",
        unit="s",
        expected=lambda: (700 + 1000) * (7 / 3.6) / (1000 - 0.04 * 1000 * 9.80665),
        measured=lambda: engine.figures(engine.Setup()).walk_s or 0.0,
        tolerance=1e-6,
        sources=(_LAW, _WALK),
        setting=_setting(engine.Setup()),
        derived=True,
    ),
)
