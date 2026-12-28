"""The wall that is suddenly gone, checked: the front's and the dip's speed without friction, the depth where the wall stood and the water that
runs through there, against Ritter's solution as R. F. Dressler states it; the depth at a pole on the way, against the Coastal Wiki's equation
1; and the front held back by the ground, against the equations of H. Chanson's model in the Coastal Wiki's appendix.

The task named Wikipedia's "Dam break" and "Shallow water equations". The first is a redirect to "Dam failure", which has no word on the
water's motion; the second has the equations and nothing on dams. Dressler's paper of 1952 (public, read whole) and the Coastal Wiki's "Dam
break flow" have what the task said from memory: ``2√(g·h)``, ``4/9``, and friction at the tip. Ritter's paper of 1892 and Chanson's of 2009
were not read; both are quoted through these two.

The expected values are the sources' formulas worked by hand, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import dam_break as engine

_URL_WIKI = "https://www.coastalwiki.org/wiki/Dam_break_flow"
_URL_DRESSLER = "https://nvlpubs.nist.gov/nistpubs/jres/049/3/V49.N03.A08.pdf"
_CITE_DRESSLER = (
    "R. F. Dressler, “Hydraulic Resistance Effect Upon the Dam-Break Functions”, Journal of Research of the National Bureau of Standards "
    "49 (1952) 217, §2"
)

_WAVES = Source(
    cite=_CITE_DRESSLER,
    url=_URL_DRESSLER,
    quote="This defines the parabolic surface profile for any fixed t, with the negative wave propagating upstream at velocity −√(gY) and "
    "the forward wave advancing at velocity 2√(gY).",
)
_SITE = Source(
    cite=_CITE_DRESSLER,
    url=_URL_DRESSLER,
    quote="This profile always intersects the line x = 0 at height y = (4/9)Y with u = (2/3)H, giving the constant discharge rate "
    "Q = uy = (8/27)(H³/g).",
)
_FRONT = Source(
    cite="Coastal Wiki, “Dam break flow”, §Frictionless dam-break flow: analytical solution",
    url=_URL_WIKI,
    quote="According to this solution, the tip of the positive surge advances at high speed (supercritical flow) given by u_s = 2c₀, where "
    "c₀ = √(gh₀) and g is the gravitational acceleration.",
)
_PROFILE = Source(
    cite="Coastal Wiki, “Dam break flow”, §Frictionless dam-break flow: analytical solution, equation 1",
    url=_URL_WIKI,
    quote="The shape of the positive and negative surge is a concave-up parabola, h(x,t) = h₀, x < −c₀t; (h₀/9)(2 − x/(c₀t))², "
    "−c₀t < x < 2c₀t; 0, x > 2c₀t",
)
_FLOW = Source(
    cite="Coastal Wiki, “Dam break flow”, §Frictionless dam-break flow: analytical solution, equation 3",
    url=_URL_WIKI,
    quote="the discharge through the breach per unit width is given by q = (8/27) h₀ √(gh₀).",
)
_TIP = Source(
    cite="Coastal Wiki, “Dam break flow”, §Appendix: Analytical expression frictional dam-break flow, equation A7",
    url=_URL_WIKI,
    quote="This yields the expressions x_s = ((3/2)u_f − 1) t + (2 − u_f)⁴/(32 c_D u_f²), (2 − u_f)³ = 24 c_D u_f² t.",
)
_UNITS = Source(
    cite="Coastal Wiki, “Dam break flow”, §Appendix: Analytical expression frictional dam-break flow",
    url=_URL_WIKI,
    quote="Non-dimensionless hydrodynamic parameters are defined as follows: h → h/h₀, x → x/h₀, u → u/c₀, t → t√(g/h₀).",
)

#: The numbers written out again by hand: gravity, the lake's depth and √(g·h₀).
_G = 9.81
_DEPTH = 20.0
_C = math.sqrt(_G * _DEPTH)
#: The tip's speed at which the friction case is worked by hand, its drag, and the time that belongs to it: 1 = 24·0.005·T, T = 25/3.
_U_F = 1.0
_DRAG = 0.005
_T = (2 - _U_F) ** 3 / (24 * _DRAG * _U_F**2)
_T_S = _T * math.sqrt(_DEPTH / _G)


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's lake without friction ten seconds after the break, and what the case changes."""
    return {"depth_m": _DEPTH, "drag": 0.0, "place_m": 150.0, "t_s": 10.0, **values}


def _smooth(place_m: float = 150.0) -> engine.Setup:
    return engine.Setup(_DEPTH, 0.0, place_m)


CASES: tuple[Case, ...] = (
    Case(
        key="front",
        unit="m/s",
        # 2·√(9.81 · 20) = 28.01 m/s.
        expected=lambda: 2 * _C,
        measured=lambda: engine.moment(_smooth(), 10.0).front_m_s,
        # The same root by another hand.
        tolerance=1e-9,
        sources=(_WAVES, _FRONT),
        setting=_setting(),
    ),
    Case(
        key="dip",
        unit="m",
        # √(9.81 · 20) · 5 s = 70.0 m, behind the wall; the water is not yet at the pole, so the status line names the dip.
        expected=lambda: -_C * 5.0,
        measured=lambda: engine.moment(_smooth(), 5.0).dip_m,
        tolerance=1e-9,
        sources=(_WAVES,),
        setting=_setting(t_s=5.0),
    ),
    Case(
        key="wall",
        unit="m",
        # 4/9 · 20 m = 8.89 m, ten seconds after the break as at the first moment.
        expected=lambda: 4 / 9 * _DEPTH,
        measured=lambda: engine.depth_at(_smooth(), 0.0, 10.0),
        tolerance=1e-9,
        sources=(_SITE,),
        setting=_setting(),
    ),
    Case(
        key="flow",
        unit="m²/s",
        # 8/27 · 20 m · 14.007 m/s = 83.0 m²/s.
        expected=lambda: 8 / 27 * _DEPTH * _C,
        measured=lambda: engine.figures(_smooth()).flow_m2_s,
        tolerance=1e-9,
        sources=(_SITE, _FLOW),
        setting=_setting(),
    ),
    Case(
        key="pole",
        unit="m",
        # 20/9 · (2 − 100/(14.007 · 5))² = 0.728 m.
        expected=lambda: _DEPTH / 9 * (2 - 100.0 / (_C * 5.0)) ** 2,
        measured=lambda: engine.moment(_smooth(100.0), 5.0).place_depth_m,
        tolerance=1e-9,
        sources=(_PROFILE,),
        setting=_setting(place_m=100.0, t_s=5.0),
    ),
    Case(
        key="friction",
        unit="m",
        # u_f = 1: T = 1/(24 · 0.005) = 8.333, x_s = 0.5 · 8.333 + 1/(32 · 0.005) = 10.417, times 20 m: 208.3 m after 11.9 s.
        expected=lambda: _DEPTH * ((1.5 * _U_F - 1) * _T + (2 - _U_F) ** 4 / (32 * _DRAG * _U_F**2)),
        measured=lambda: engine.moment(engine.Setup(_DEPTH, _DRAG), _T_S).front_m,
        # The page finds u_f by halving, down to rounding.
        tolerance=1e-9,
        sources=(_TIP, _UNITS),
        setting=_setting(drag=_DRAG, t_s=_T_S),
    ),
)
