"""The tower the wind has drawn, checked: how much larger the wind's bending moment is than the width of an exponential
tower, against Weidman and Pinelis's scale ``2p₀/γ²``; how far above every cut its wind acts, against their rule for the
tangents; how fast the page's exponential widens, against their fit to the real tower; the real tower's width at the foot,
from its panels' heights and inclinations; and, derived, what straight legs carry by their lean and the force of
Eiffel's growing wind on them.

One paper carries the sourced cases: P. Weidman, I. Pinelis, "Model equations for the Eiffel Tower profile: historical
perspective and new results", C. R. Mécanique 332 (2004) 571–584, read in full in the open archive of the Académie des
sciences. Eiffel's own lecture of 1885 was read only in the paper's translation. In the paper's Table 2 the names "upper"
and "lower" do not fit the panels they stand beside; the fit to the whole tower, used here, is not touched by that.

There is no time loop: the page draws the browser port (``simulate/towershape.ts``), held to this engine by
``engine-cases.json``; what is measured here is the engine's :func:`figures`, the numbers the page shows. The expected
values are worked out from the sources, never by the engine's sums.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import tower_shape as engine

_URL = "https://comptes-rendus.academie-sciences.fr/mecanique/articles/10.1016/j.crme.2004.02.021/"
_CITE = "P. Weidman, I. Pinelis, “Model equations for the Eiffel Tower profile”, C. R. Mécanique 332 (2004) 571–584"

_SCALE = Source(
    cite=f"{_CITE}, §4, equation (19)",
    url=_URL,
    quote="Indeed, for the exponential profile given in Eq. (18) valid for x0 = −∞, one finds M(x) = (2p0/γ²) A e^(γx) "
    "showing that the scale relating the wind moment distribution to the tower shape is exactly 2p0/γ².",
)
_WINDS = Source(
    cite=f"{_CITE}, §4.1, translating G. Eiffel, Société des Ingénieurs Civils de France, Bulletin 38 (1885), p. 350",
    url=_URL,
    quote="As for the intensity, we have admitted two hypotheses: the first supposes that the wind over the whole height "
    "of the tower results in a constant force of 300 kilograms per meter squared; the other is that this intensity "
    "grows from the base, where it is 200 kilograms, to the summit, where it attains 400 kilograms.",
)
_RULE = Source(
    cite=f"{_CITE}, §4, translating G. Eiffel (1885), p. 347",
    url=_URL,
    quote="it is enough, in order to eliminate the use of the trellis members, to give the uprights a curve such that "
    "the tangents to the uprights, brought to points located at the same height, always meet at the crossing point of "
    "the resultant of the stress exerted by the wind on the section of the pier above the points being discussed.",
)
_ONLY = Source(
    cite=f"{_CITE}, §4, equation (18)",
    url=_URL,
    quote="Thus the only solution satisfying the nonlinear integral differential equation, based on an analysis of its "
    "differential analogue, is f(x) = A e^(γx)",
)
_FIT = Source(
    cite=f"{_CITE}, Table 2",
    url=_URL,
    quote="Constants A, exponents γ and coefficients of determination R² for least-squares exponential fits of the form "
    "(18) to the entire tower … Fig. 3, entire (panels 1–29): A 4.2547, γ 0.00892, R² 0.9932",
)
_PANELS = Source(
    cite=f"{_CITE}, §2 and Table 1",
    url=_URL,
    quote="The panels are numbered from bottom to top, with heights, inclinations, and profile coordinates given in "
    "Table 1. … The vertical heights h and inclination angles of individual panels numbered from the ground up were "
    "kindly supplied by Yannick Bourse of the Société Nouvelle d'Exploitation de la Tour Eiffel.",
)

#: The page's own tower: 10 m wide at the top, 107 m at the foot, 269.776 m high; standard gravity.
_TOP = 10.0
_BASE = 107.0
_HIGH = 269.776
_G0 = 9.80665
#: The exponential between the two widths: its curve on the page's slider, and the paper's γ, 1/m.
_BOW = math.log(_BASE / _TOP)
_GAMMA = _BOW / _HIGH
#: Table 1 from the top: how many panels follow one another, their inclination (degrees, minutes, seconds), and heights.
_INCLINED = (
    ((90, 0, 0), (11.280,)),
    ((87, 12, 31), (5.833, 6.165, 6.517, 6.888, 7.280, 7.695, 8.133, 8.596, 9.086, 9.603)),
    ((86, 51, 24), (10.000,)),
    ((85, 41, 18), (10.000, 10.500)),
    ((84, 35, 2), (10.500,)),
    ((84, 6, 24), (10.600,)),
    ((82, 25, 29), (10.700, 11.300)),
    ((77, 7, 52), (4.900, 10.000)),
    ((76, 54, 10), (10.200,)),
    ((75, 48, 33), (11.000,)),
    ((74, 30, 10), (11.000,)),
    ((72, 19, 36), (11.000,)),
    ((68, 21, 27), (7.000,)),
    ((65, 48, 48), (11.000, 11.000, 11.000, 11.000)),
)


def _foot_width() -> float:
    """Twice 5 m and what every panel's inclination adds over its height, m."""
    half = 5.0
    for (degrees, minutes, seconds), heights in _INCLINED:
        half += sum(heights) / math.tan(math.radians(degrees + minutes / 60 + seconds / 3600))
    return 2 * half


def _straight_share() -> float:
    """What straight legs carry at the foot: the wind's centre above it over the height where the legs would meet."""
    grows = (_BASE - _TOP) / _HIGH
    centre = (_TOP * _HIGH**2 / 2 + grows * _HIGH**3 / 6) / (_TOP * _HIGH + grows * _HIGH**2 / 2)
    return centre / (_BASE / grows)


def _growing_force() -> float:
    """200 to 400 kg on a square metre of the straight tower: 200 all over and as much again at the summit, N."""
    grows = (_BASE - _TOP) / _HIGH
    even = _TOP * _HIGH + grows * _HIGH**2 / 2
    falling = _TOP * _HIGH / 2 + grows * _HIGH**2 / 6
    return 200 * _G0 * (even + falling)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: straight legs in the even wind, cut at the foot, and what the case changes."""
    out: dict[str, float | str] = {
        "shape": "own",
        "top_m": _TOP,
        "base_m": _BASE,
        "bow": 0.0,
        "tip": 0.0,
        "wind": "even",
        "level_m": 0.0,
    }
    out.update(values)
    return out


def _measured(**changes: float | str | bool) -> engine.TowerFigures:
    return engine.figures(engine.Tower(**{"level_m": 0.0, **changes}))  # type: ignore[arg-type]


CASES: tuple[Case, ...] = (
    Case(
        key="scale",
        unit="N·m",
        # γ = ln(10.7)/269.776 m = 0.008786 a metre; 2 · 2942 Pa/γ² · 53.5 m = 4.078·10⁹ N·m.
        expected=lambda: 2 * 300 * _G0 / _GAMMA**2 * _BASE / 2,
        measured=lambda: _measured(bow=_BOW, tip=True).moment_nm,
        # The engine sums sixty stretches, the source has the closed form.
        tolerance=1e-9,
        sources=(_SCALE, _WINDS),
        setting=_setting(bow=_BOW, tip=1.0),
    ),
    Case(
        key="meeting",
        unit="m",
        # f = f'·(x − x̄) with f = A·e^(γx): the wind acts 1/γ = 113.8 m above the cut, at 100 m as anywhere.
        expected=lambda: 1 / _GAMMA,
        measured=lambda: _measured(bow=_BOW, tip=True, level_m=100.0).centre_m,
        tolerance=1e-9,
        sources=(_RULE, _ONLY),
        setting=_setting(bow=_BOW, tip=1.0, level_m=100.0),
    ),
    Case(
        key="fit",
        unit="1/m",
        expected=lambda: 0.00892,
        measured=lambda: _measured().wind_bow / engine.HEIGHT_M,
        # The paper fits all thirty corners, the page joins the two ends: 0.00879, 1.5 % less.
        tolerance=0.02,
        sources=(_FIT,),
        setting=_setting(bow=_BOW, tip=1.0),
    ),
    Case(
        key="panels",
        unit="m",
        # 10 m at the top, and 2 · height/tan(inclination) for each of the 29 panels: 106.92 m.
        expected=_foot_width,
        measured=lambda: _measured(shape="eiffel").width_m,
        # The table's half widths are rounded to the millimetre, its inclinations to the second.
        tolerance=1e-4,
        sources=(_PANELS,),
        setting=_setting(shape="eiffel"),
    ),
    Case(
        key="straight",
        unit="",
        # The wind acts 97.6 m above the foot, the legs would meet at 297.6 m: 0.328.
        expected=_straight_share,
        measured=lambda: _measured().lean_share,
        tolerance=1e-9,
        sources=(_RULE,),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="growing",
        unit="N",
        # 200 kg on 15,782 m², and 0 to 200 more on it from the foot to the summit: 42.2 MN.
        expected=_growing_force,
        measured=lambda: _measured(wind="growing").force_n,
        tolerance=1e-9,
        sources=(_WINDS,),
        derived=True,
        setting=_setting(wind="growing"),
    ),
)
