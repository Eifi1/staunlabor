"""Falling twice, braking twice, checked: the top speed of F. Baumgartner's jump from 39 km against the 377.1 m/s of his
GPS; the time of A. H. Starnes's fall from 31,400 to 2100 feet against the 116.0 s of his table; the top speed of M. W.
Boynton's fall from 42,000 feet against the 400 to 425 feet a second observed; the first 300 m of a fall against Guerster
and Walter's closed form for even air; the landing speed against Webster's formula; and the pull of a canopy that is open at
once, against the ratio of the two drag areas (derived).

The first three are measured jumps, and the model leaves out how the jumpers turned and that two of them left a flying
aeroplane: they are held to a few hundredths, not to digits. What a source's fit gives (the drag areas of Starnes and
Boynton) is said at each. Webster's report was read as pictures of its pages, its printed text being unreliable.
The expected values are the sources' numbers and formulas worked here by hand, never the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import parachute_jump as engine

_FT = 0.3048
_LB = 0.45359237
_G = 9.80665

_CITE_PLOS = (
    "M. Guerster, U. Walter, “Aerodynamics of a highly irregular body at transonic speeds—Analysis of STRATOS flight "
    "data”, PLoS ONE 12 (2017) e0187798"
)
_URL_PLOS = "https://doi.org/10.1371/journal.pone.0187798"
_CITE_NACA = "A. P. Webster, “Free-falls and parachute descents in the standard atmosphere”, NACA TN 1315 (1947)"
_URL_NACA = "https://ntrs.nasa.gov/citations/19930082042"

_FLIGHT = Source(
    cite=f"{_CITE_PLOS}, §III",
    url=_URL_PLOS,
    quote="Felix jumped from the capsule at an altitude of 38969.4 m. At 50.0 s into flight and at an altitude of "
    "28833 m he obtained his maximum vertical velocity of 377.1 ms−1 equaling Mach 1.25. His free fall lasted down to "
    "an altitude of 2566.8 m where he pulled the drag chute.",
)
_SUIT = Source(
    cite=f"{_CITE_PLOS}, eqs. (16) and (17)",
    url=_URL_PLOS,
    quote="Ax=12.8ft2=1.19m2 Ay=8.6ft2=0.804m2 Az=5.6ft2=0.525m2 … The total mass of Felix and the fully dress-up suit "
    "was determined to be m=267.1lbs=121.2kg",
)
_CD = Source(
    cite=f"{_CITE_PLOS}, eq. (26)",
    url=_URL_PLOS,
    quote="CD=0.60 for Ma≤0.6, CD=0.60+0.55(Ma−0.6)2 for 0.6≤Ma≤1.1, CD=0.74−0.32(Ma−1.1) for 1.1≤Ma≤1.25",
)
_CLOSED = Source(
    cite=f"{_CITE_PLOS}, eqs. (2) and (6)",
    url=_URL_PLOS,
    quote="1/vt²≔½ CDρA⊥/(mg) … v(h)=vt√(1−(1−v0²/vt²)exp[2g/vt²(h−h0)]) for vt=const",
)
_STARNES = Source(
    cite=f"{_CITE_NACA}, pp. 9–10",
    url=_URL_NACA,
    quote="The observed altitudes and times after the jump are given in the following table for the free-fall of Arthur "
    "H. Starnes from 31,400 to 2100 feet where the parachute was opened … 31,400 [ft] 0 [sec] … 2,100 [ft] 116.0 [sec] "
    "… Since the total weight of the jumper was 286 pounds, CDS = 5.005",
)
_BOYNTON = Source(
    cite=f"{_CITE_NACA}, p. 10",
    url=_URL_NACA,
    quote="At Wilmington Air Base, Lieutenant Colonel M. W. Boynton left an airplane flying horizontally at 42,000 feet "
    "and free-fell to 1100 feet (reference 5). His weight with full equipment was 240 pounds. The total time of the "
    "fall was observed by stop watch to be 151 to 153 seconds. His maximum velocity was observed to be 400 to 425 feet "
    "per second which was reached at 25 seconds after leaving the airplane. … For a weight of 240 pounds, k is "
    "estimated as 10.382 from table II.",
)
_DESCENT = Source(
    cite=f"{_CITE_NACA}, eq. (12) and the table of drag coefficients, pp. 12–13",
    url=_URL_NACA,
    quote="For the terminal velocity at sea level, equation (3) becomes VT = (2W/CDSρ0)^1/2 … Drag Coefficients … "
    "28-foot nylon … Mean 0.688 – 0.814 … The mean-observed-descent times give the following average drag "
    "coefficients: … 28-foot nylon, 0.750",
)
_AIR = Source(
    cite="Wikipedia, “U.S. Standard Atmosphere”, §1962 version (the same at sea level in 1976)",
    url="https://en.wikipedia.org/wiki/U.S._Standard_Atmosphere",
    quote="Pressure, P = … 101325 Pa … Temperature, T = … 288.15 K … Density, ρ = … 1.2250 kg/m3",
)
_BARO = Source(
    cite="Wikipedia, “Barometric formula”, §Model equations",
    url="https://en.wikipedia.org/wiki/Barometric_formula",
    quote="g0′ = the gravitational acceleration in units of geopotential height = 9.80665 m/s². … [b = 0:] 0 km, "
    "101 325 Pa, 288.15 K, -6.5 K/km",
)
_TERMINAL = Source(
    cite="Wikipedia, “Terminal velocity”, §Physics",
    url="https://en.wikipedia.org/wiki/Terminal_velocity",
    quote="without considering buoyancy effects, terminal velocity is given by V_t= √(2 m g/(ρ A C_d))",
)

#: Starnes's drag area as Webster fitted it to the slope of his table, and Boynton's from the k he estimated from it.
_STARNES_CDA = 5.005 * _FT**2
_BOYNTON_CDA = 2 * 240 / 10.382**2 * _FT**2
_PAGE = engine.Jump()
_CANOPY_M2 = 0.75 * math.pi * 8.5**2 / 4


def _measured(jump: engine.Jump) -> engine.ParachuteFigures:
    return engine.fall(jump)[1]


def _setting(jump: engine.Jump) -> dict[str, float | str]:
    return {
        "height_m": jump.height_m,
        "mass_kg": jump.mass_kg,
        "area_m2": jump.area_m2,
        "opening_m": jump.opening_m,
        "inflate_s": jump.inflate_s,
        "canopy_m": jump.canopy_m,
    }


def _even_air() -> float:
    """300 m of fall with the air's density halfway, 850 m up: the barometric formula and the source's (2) and (6)."""
    share = 1 - 0.0065 * 850 / 288.15
    density = 1.2250 * share ** (_G * 28.9644 / (8314.32 * 0.0065) - 1)
    steady2 = 2 * 90 * _G / (density * 0.60 * 1.0)
    return math.sqrt(steady2 * (1 - math.exp(-2 * _G * 300 / steady2)))


_STARNES_JUMP = engine.Jump(31_400 * _FT, 286 * _LB, _STARNES_CDA / 0.60, 2100 * _FT)
_BOYNTON_JUMP = engine.Jump(42_000 * _FT, 240 * _LB, _BOYNTON_CDA / 0.60, 1100 * _FT)
_SHORT_JUMP = engine.Jump(height_m=1000.0, opening_m=700.0)
_AT_ONCE = engine.Jump(inflate_s=0.0)

CASES: tuple[Case, ...] = (
    Case(
        key="stratos",
        unit="m/s",
        expected=lambda: 377.1,
        measured=lambda: _measured(engine.STRATOS).top_m_s,
        # His attitude is not in the model: flat on his belly all the way gives 351 m/s, head first 419.
        tolerance=0.02,
        sources=(_FLIGHT, _SUIT, _CD),
        setting=_setting(engine.STRATOS),
    ),
    Case(
        key="boynton",
        unit="m/s",
        # The middle of 400 and 425 feet a second; they lie 3 % either side.
        expected=lambda: 412.5 * _FT,
        measured=lambda: _measured(_BOYNTON_JUMP).top_m_s,
        # The observation's 3 %, and a drag area estimated from another man's fall.
        tolerance=0.08,
        sources=(_BOYNTON,),
        setting=_setting(_BOYNTON_JUMP),
    ),
    Case(
        key="starnes",
        unit="s",
        expected=lambda: 116.0,
        measured=lambda: _measured(_STARNES_JUMP).free_s,
        # In his table the first ten seconds cover less than half of what a fall without any air would.
        tolerance=0.08,
        sources=(_STARNES,),
        setting=_setting(_STARNES_JUMP),
    ),
    Case(
        key="closed",
        unit="m/s",
        expected=_even_air,
        measured=lambda: _measured(_SHORT_JUMP).opening_m_s,
        # The closed form takes one density for 300 m; the model's grows by 3 % on the way.
        tolerance=0.01,
        sources=(_CLOSED, _BARO),
        setting=_setting(_SHORT_JUMP),
    ),
    Case(
        key="landing",
        unit="m/s",
        # W = m·g, the canopy's 0.75 · 56.7 m² and the body's 0.60 m², which hangs in the wind as well.
        expected=lambda: math.sqrt(2 * 90 * _G / (1.2250 * (_CANOPY_M2 + 0.60))),
        measured=lambda: _measured(_PAGE).landing_m_s,
        # The air thickens on the way down, so he lands a trace faster than the last steady speed.
        tolerance=0.001,
        sources=(_DESCENT, _AIR),
        setting=_setting(_PAGE),
    ),
    Case(
        key="at_once",
        unit="",
        # At a steady speed the body's 0.60 m² carries the weight; the open canopy adds 42.6 m² at the same speed.
        expected=lambda: (_CANOPY_M2 + 0.60) / 0.60,
        measured=lambda: _measured(_AT_ONCE).peak_load,
        # Not to 1e-6: the air already pushes with 1.014 of his weight, since the air thickens faster than he slows down.
        tolerance=0.02,
        sources=(_TERMINAL,),
        derived=True,
        setting=_setting(_AT_ONCE),
    ),
)
