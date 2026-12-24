"""The mobile, checked: where the thread of a rod with 2 g and 4 g has to be, against the law of the
lever (Wikipedia, "Lever"); the top thread of a mobile built up from the bottom, as the mobile maker
Marco Mahler describes it (derived: the lever's law rod after rod); how far a rod tilts under one gram
more, from the definition of the centre of mass and its place below the support (derived); the same gram
at the top rod with a bail twice as high (derived); a rod that has a weight of its own (derived); and
the rest of a tilted rod as the lowest place its weights can take (derived, searched for).

The task's references (Wikipedia's "Mobile (sculpture)", "Lever", "Center of mass") were read and hold;
none has a tilt as a formula, so all but the first case are derived and say so. Not read: a worked
example on Calder's mobiles in a Leipzig mechanics course and a NASA puzzle (neither server answered),
and an article in *Leonardo* on mobiles (behind a bot challenge).

There is no time loop: the page draws the browser port (``simulate/mobile.ts``), held to this engine
by ``engine-cases.json``. The expected values are worked by hand, never by the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mobile_balance as engine

_LEVER = Source(
    cite="Wikipedia, “Lever”, §Force and levers",
    url="https://en.wikipedia.org/wiki/Lever",
    quote="where F1 is the input force to the lever and F2 is the output force. The distances a and b are the "
    "perpendicular distances between the forces and the fulcrum. Since the moments of torque must be balanced, "
    "T1=T2. So, F1a=F2b.",
)
_MOBILE = Source(
    cite="Wikipedia, “Mobile (sculpture)”",
    url="https://en.wikipedia.org/wiki/Mobile_(sculpture)",
    quote="It consists of a number of rods, from which weighted objects or further rods hang. The objects hanging "
    "from the rods balance each other, so that the rods remain more or less horizontal. Each rod hangs from only one "
    "string, which gives it the freedom to rotate about the string.",
)
_MAHLER = Source(
    cite="M. Mahler, “How to Build / Make Mobiles / Kinetic Sculptures”",
    url="https://www.marcomahler.com/?p=1430",
    quote="The trick is that you build the mobile from bottom to top. Start with connecting the first two elements at "
    "the bottom of the mobile and find the balance point between them. Then you connect the next upper element to that "
    "balance point, and again, find the balance point between the new element and the first two elements and so on.",
)
_CALDER = Source(
    cite="A. Calder, quoted from C. Cate, “Calder Made Easy”, Horizon 9, no. 1 (1972), by M. Mahler, “How to Build / "
    "Make Mobiles / Kinetic Sculptures”",
    url="https://www.marcomahler.com/?p=1430",
    quote="I begin with the smallest and work up. Once I know the balance point for this first pair of discs, I anchor "
    "it by a hook to another arm, where it acts as one end of another pair of scales, and so on up. It’s a kind of "
    "ascending scale of weights and counterweights.",
)
_CENTRE = Source(
    cite="Wikipedia, “Center of mass”, §A system of particles",
    url="https://en.wikipedia.org/wiki/Center_of_mass",
    quote="For a system of particles Pi, i=1,...,n, the center of mass is defined as R = Σ mi ri / Σ mi, where mi "
    "denotes the masses of the particles and ri denotes the positions",
)
_BELOW = Source(
    cite="Wikipedia, “Center of mass”, §Center of gravity, caption",
    url="https://en.wikipedia.org/wiki/Center_of_mass",
    quote="Diagram of an educational toy that balances on a point: The center of mass (C) settles below its support (P).",
)
_GALILEO = Source(
    cite="Museo Galileo, Florence, “Sensitivity of a balance”",
    url="https://catalogue.museogalileo.it/indepth/SensitivityBalance.html",
    quote="The balance beam is most sensitive when its center of gravity lies slightly below its rotation axis. If the "
    "center lies too far below the suspension point, the balance is too stable and therefore has low sensitivity",
)
_LOWEST = Source(
    cite="Wikipedia, “Mechanical equilibrium”, §Potential energy stability test",
    url="https://en.wikipedia.org/wiki/Mechanical_equilibrium",
    quote="The potential energy is at a local minimum. This is a stable equilibrium.",
)

#: The page's mobile and its rods' lengths, written out again by hand.
_PAGE = engine.Mobile()
_ROD_1, _ROD_2, _ROD_3, _ROD_4 = 40.0, 18.0, 24.0, 12.0


def _setting(rod: int, **values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's level mobile, the rod whose numbers stand beside
    it, and what the case changes."""
    out: dict[str, float | str] = {
        **{f"leaf_{name}": grams for name, grams in zip("abcde", (2.0, 4.0, 2.0, 3.0, 1.0), strict=True)},
        **{f"thread_{k}": cm for k, cm in enumerate((20.0, 12.0, 16.0, 3.0), start=1)},
        "bail_cm": 6.0,
        "rod_g_per_cm": 0.0,
        "rod": float(rod),
    }
    out.update(values)
    return out


def _lowest_deg() -> float:
    """The tilt at which 5 g at the left end and 4 g at the right end of rod 3 hang lowest together,
    held 16 cm from the left end and 6 cm above it: the interval of angles cut in thirds until only the
    lowest place is left."""

    def height(angle: float) -> float:
        left = 16.0 * math.sin(angle) - 6.0 * math.cos(angle)
        right = -(_ROD_3 - 16.0) * math.sin(angle) - 6.0 * math.cos(angle)
        return 5.0 * left + 4.0 * right

    low, high = -math.pi / 2, math.pi / 2
    for _ in range(80):
        third = (high - low) / 3
        if height(low + third) < height(high - third):
            high -= third
        else:
            low += third
    return math.degrees((low + high) / 2)


CASES: tuple[Case, ...] = (
    Case(
        key="lever",
        unit="cm",
        # 2 g · a = 4 g · b with a + b = 18 cm: a = 12 cm.
        expected=lambda: _ROD_2 * 4 / (2 + 4),
        measured=lambda: engine.figures(_PAGE).rods[1].level_cm,
        tolerance=1e-9,
        sources=(_LEVER, _MOBILE),
        setting=_setting(2),
    ),
    Case(
        key="bottom_up",
        unit="cm",
        # 1, 2, 3, 4 and 5 g: 3 g hang on the left of the top rod, 12 g on the right: 40 · 12/15 = 32 cm.
        expected=lambda: _ROD_1 * (3 + (4 + 5)) / ((1 + 2) + (3 + (4 + 5))),
        measured=lambda: engine.figures(engine.Mobile(leaves_g=(1.0, 2.0, 3.0, 4.0, 5.0))).rods[0].level_cm,
        tolerance=1e-9,
        sources=(_MAHLER, _CALDER, _LEVER),
        derived=True,
        setting=_setting(1, leaf_a=1.0, leaf_b=2.0, leaf_c=3.0, leaf_d=4.0, leaf_e=5.0),
    ),
    Case(
        key="gram",
        unit="°",
        # (2 g · 9 cm − 3 g · 3 cm)/5 g = 1.8 cm beside the thread, 6 cm below it: 16.7°.
        expected=lambda: math.degrees(math.atan((2 * (_ROD_4 - 3) - 3 * 3) / 5 / 6)),
        measured=lambda: engine.figures(engine.Mobile(leaves_g=(2.0, 4.0, 2.0, 3.0, 2.0))).rods[3].tilt_deg,
        tolerance=1e-9,
        sources=(_CENTRE, _BELOW),
        derived=True,
        setting=_setting(4, leaf_e=2.0),
    ),
    Case(
        key="bail",
        unit="°",
        # 1 g · 20 cm, shared among 13 g, 12 cm below the thread's point: 7.3° instead of 14.4°.
        expected=lambda: math.degrees(math.atan(1 * 20 / 13 / 12)),
        measured=lambda: (
            engine.figures(engine.Mobile(leaves_g=(2.0, 4.0, 2.0, 3.0, 2.0), bail_cm=12.0)).rods[0].tilt_deg
        ),
        tolerance=1e-9,
        sources=(_GALILEO, _CENTRE, _BELOW),
        derived=True,
        setting=_setting(1, leaf_e=2.0, bail_cm=12.0),
    ),
    Case(
        key="heavy_rod",
        unit="cm",
        # Rod 2 weighs 1.8 g, at its middle: (4 · 18 + 1.8 · 9)/7.8 = 11.3 cm instead of 12 cm.
        expected=lambda: (4 * _ROD_2 + 0.1 * _ROD_2 * _ROD_2 / 2) / (2 + 4 + 0.1 * _ROD_2),
        measured=lambda: engine.figures(engine.Mobile(rod_g_per_cm=0.1)).rods[1].level_cm,
        tolerance=1e-9,
        sources=(_CENTRE,),
        derived=True,
        setting=_setting(2, rod_g_per_cm=0.1),
    ),
    Case(
        key="lowest",
        unit="°",
        # The lowest place of 5 g and 4 g: −41.6°, found by search; near a lowest place heights
        # differ only by the square of the angle, so the search is good to about 1e-8.
        expected=_lowest_deg,
        measured=lambda: engine.figures(engine.Mobile(leaves_g=(2.0, 4.0, 5.0, 3.0, 1.0))).rods[2].tilt_deg,
        tolerance=1e-6,
        sources=(_LOWEST, _CENTRE),
        derived=True,
        setting=_setting(3, leaf_c=5.0),
    ),
)
