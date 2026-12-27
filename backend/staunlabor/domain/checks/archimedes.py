"""Ball, cone and cylinder, checked: the cylinder against the ball and against the cone, the lever's balance, all as Archimedes states
them; and the ball's slice, a part of the ball and the stretched ball against formulas from Wikipedia.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import ball_cone_cylinder as engine

_METHOD = "Archimedes, “Geometrical Solutions Derived from Mechanics” (The Method), translated by J. L. Heiberg and L. G. Robinson, 1909"
_GUTENBERG = "https://www.gutenberg.org/ebooks/7825"

_BALL = Source(
    cite=f"{_METHOD}, Proposition II",
    url=_GUTENBERG,
    quote="a cylinder whose base is equal to the largest circle of the sphere and whose altitude is equal to the diameter of the "
    "circle is one and a half times as large as the sphere",
)
_CONE = Source(
    cite=f"{_METHOD}, greeting to Eratosthenes",
    url=_GUTENBERG,
    quote="a cone and a pyramid are one third the size of that cylinder and prism respectively that have the same base and altitude",
)
_LEVER = Source(
    cite=f"{_METHOD}, Proposition II",
    url=_GUTENBERG,
    quote="the circle produced in the cylinder in its present position will be in equilibrium at the point α with the two circles "
    "produced in the sphere and the cone when they are transferred and so arranged on the scale-beam at the point θ that θ is the "
    "center of gravity of both.",
)
_SLICE = Source(
    cite="Wikipedia, “Cavalieri's principle”, Spheres",
    url="https://en.wikipedia.org/wiki/Cavalieri%27s_principle",
    quote="the plane located y units above the “equator” intersects the sphere in a circle of radius √(r² − y²) and area π(r² − y²).",
)
_CAP = Source(
    cite="Wikipedia, “Spherical cap”, Volume and surface area",
    url="https://en.wikipedia.org/wiki/Spherical_cap",
    quote="V = πh²/3 (3r − h)",
)
_LONG = Source(
    cite="Wikipedia, “Ellipsoid”, Volume",
    url="https://en.wikipedia.org/wiki/Ellipsoid",
    quote="The volume of an ellipsoid is 2/3 the volume of a circumscribed elliptic cylinder",
)

_WHOLE = engine.Setup("slices", 100.0)
_AT_30 = engine.Setup("slices", 30.0)
_AT_25 = engine.Setup("slices", 25.0)
_AT_20 = engine.Setup("lever", 20.0)
_EGG = engine.Setup("slices", 100.0, 150.0)
#: Exact but for the last digits of a float.
_EXACT = 1e-9


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {"way": s.way, "cut_pct": s.cut_pct, "stretch_pct": s.stretch_pct}


def _hung() -> float:
    """The two slices at the lever's far end, per cent of the cylinder's slice."""
    shown = engine.figures(_AT_20)
    return shown.ball_pct + shown.cone_pct


CASES: tuple[Case, ...] = (
    Case(
        key="ball",
        unit="",
        expected=lambda: 1.5,
        measured=lambda: engine.figures(_WHOLE).cylinder_cm3 / engine.figures(_WHOLE).ball_cm3,
        tolerance=_EXACT,
        sources=(_BALL,),
        setting=_setting(_WHOLE),
    ),
    Case(
        key="cone",
        unit="",
        expected=lambda: 3.0,
        measured=lambda: engine.figures(_WHOLE).cylinder_cm3 / engine.figures(_WHOLE).cone_cm3,
        tolerance=_EXACT,
        sources=(_CONE,),
        setting=_setting(_WHOLE),
    ),
    Case(
        key="slice",
        unit="%",
        # The cut is 6 cm above the ball's foot, so 4 cm below its middle.
        expected=lambda: 100 * (10.0**2 - 4.0**2) / 10.0**2,
        measured=lambda: engine.figures(_AT_30).ball_pct,
        tolerance=_EXACT,
        sources=(_SLICE,),
        setting=_setting(_AT_30),
    ),
    Case(
        key="lever",
        unit="%",
        # The cylinder's slice hangs 4 cm from the pivot, the two others 20 cm.
        expected=lambda: 100 * 4.0 / 20.0,
        measured=_hung,
        tolerance=_EXACT,
        sources=(_LEVER,),
        setting=_setting(_AT_20),
    ),
    Case(
        key="cap",
        unit="cm³",
        expected=lambda: math.pi * 5.0**2 / 3 * (3 * 10.0 - 5.0),
        measured=lambda: engine.figures(_AT_25).ball_cm3,
        tolerance=_EXACT,
        sources=(_CAP,),
        setting=_setting(_AT_25),
    ),
    Case(
        key="long",
        unit="cm³",
        expected=lambda: 2 / 3 * math.pi * 10.0**2 * 30.0,
        measured=lambda: engine.figures(_EGG).ball_cm3,
        tolerance=_EXACT,
        sources=(_LONG,),
        setting=_setting(_EGG),
    ),
)
