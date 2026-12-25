"""Coming home from space, checked: the drag coefficient of half a ball against the one Allen and Eggers take for a
sphere; the hardest braking and the speed at the greatest heat, on a path straight down, against their formulas; the
greatest heat flow there against Sutton's and Graves's own coefficient for air and Allen's and Eggers's path (derived);
the braking of Stardust's capsule against the 34 g a NASA paper gives, and of Vostok's ball against the 8 g Wikipedia
gives.

The page takes Sutton's and Graves's relation as a paper of 2026 writes it out for a speed and a density; their own
report has it for a pressure and an enthalpy, and the derived case starts from there. The two reports' formulas are read
from the scans, whose text layers lose the signs; the quotes write them out again.

The page draws the browser port (``simulate/heatshield.ts``), held to this engine by ``simulate/cases``; what is
measured here is the engine's :func:`figures`, the numbers the page shows.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import reentry_heating as engine

_ALLEN = (
    "H. J. Allen, A. J. Eggers, “A study of the motion and aerodynamic heating of ballistic missiles entering the "
    "earth's atmosphere at high supersonic speeds”, NACA Report 1381 (1958)"
)
_URL_ALLEN = "https://ntrs.nasa.gov/citations/19930091020"

_SPHERE = Source(
    cite=f"{_ALLEN}, p. 2",
    url=_URL_ALLEN,
    quote="For a sphere the drag coefficient may be taken as unity, based on the frontal area for all Mach numbers "
    "greater than about 1.4.",
)
_NEWTON = Source(
    cite="L. Neal, NASA TN D-1606 (1963), p. 7",
    url="https://ntrs.nasa.gov/citations/19630003686",
    quote="The impact theory, based on pure momentum consideration, assumes that the local pressure coefficient is "
    "given by the expression Cp = 2 sin²δ, where δ is the local flow deflection angle.",
)
_BRAKING = Source(
    cite=f"{_ALLEN}, summary and equation 17",
    url=_URL_ALLEN,
    quote="A curious finding is that the maximum deceleration is independent of physical characteristics of a missile "
    "(e. g., mass, size, and drag coefficient) and is determined only by entry speed and flight-path angle, provided "
    "this deceleration occurs before impact. … −(dV/dt)₂/g = βV_E² sin θ_E/(2ge)",
)
_HOTTEST = Source(
    cite=f"{_ALLEN}, equations 47 and 48",
    url=_URL_ALLEN,
    quote="which occurs at the altitude y₃ = (1/β) ln [3C_Dρ₀A/(βm sin θ_E)] corresponding to the velocity "
    "V₃ = V_E e^(−1/6) ≅ 0.85 V_E",
)
_FLOW = Source(
    cite="K. Sutton, R. A. Graves, “A general stagnation-point convective-heating equation for arbitrary gas mixtures”, "
    "NASA TR R-376 (1971), equation 33 and table II",
    url="https://ntrs.nasa.gov/citations/19720003329",
    quote="As presented in references 16, 25, 28, and 44, the heat-transfer coefficient K is defined as "
    "K = q̇_w √(R/p_s) / (h_s − h_w) … 0.2320 O2-0.7680 N2 (air): K, kg/s-m^3/2-atm^1/2, .1113",
)
_STARDUST = Source(
    cite="P. N. Desai, R. A. Mitcheltree, F. M. Cheatwood, “Sample Returns Missions in the Coming Decade” (2000), "
    "NTRS 20000109794",
    url="https://ntrs.nasa.gov/citations/20000109794",
    quote="To minimize the heating environment, a fairly shallow entry flight-path angle of -8.2° is utilized. The "
    "peak deceleration during the entry is approximately 34 g's.",
)
_SHAPE = Source(
    cite="R. A. Mitcheltree and others, “Aerodynamics of Stardust Sample Return Capsule” (NTRS 20040105538)",
    url="https://ntrs.nasa.gov/citations/20040105538",
    quote="The forebody geometry of the SRC is a 60-degree half-angle sphere-cone with nose radius equal to 0.2286 m, "
    "shoulder radius of 0.01905 m, and overall diameter of 0.8128 m.",
)
_ENTRY = Source(
    cite="P. N. Desai and others, “Entry, Descent, and Landing Operations Analysis for the Stardust Entry Capsule” "
    "(NTRS 20090004445)",
    url="https://ntrs.nasa.gov/citations/20090004445",
    quote="Four hours prior to entry, the 45.8 kg capsule was spun-up to 13.5 rpm and separated from the main "
    "spacecraft. … interface (radius of 6503.14 km) for the inertial entry velocity and inertial flight-path angle for "
    "the Stardust were 12.9 km/s and –8.2 deg, respectively.",
)
_VOSTOK = Source(
    cite="Wikipedia, “Vostok (spacecraft)”, the re-entry module",
    url="https://en.wikipedia.org/wiki/Vostok_(spacecraft)",
    quote="The craft consisted of a spherical descent module (mass 2.46 tonnes, diameter 2.3 metres) … "
    "Ballistic reentry acceleration: 8 g (78 m/s²) … Even then, the cosmonaut experienced 8 to 9g.",
)

#: Stardust's hardest braking and Vostok's, in weights.
STARDUST_G = 34.0
VOSTOK_G = 8.0

#: The sources' numbers written out again: the height over which the air thins to 1/e, m, and a weight's pull.
_H, _G = 7160.0, 9.80665
#: Vostok's ball: half a ball is the front of one.
_BALL = engine.Body(nose_share=0.5)
_DOWN = engine.Body(nose_share=0.5, path_deg=90.0)
_SAMPLE = engine.Body(
    nose_share=0.2286 / 0.8128, cone_deg=60.0, diameter_m=0.8128, mass_kg=45.8, speed_km_s=12.9, path_deg=8.2
)


def _figures(body: engine.Body) -> engine.HeatshieldFigures:
    return engine.figures(body, engine.fly(body))


def _straight_down() -> float:
    """``K·√(p/R)·v²/2`` with the pressure ``p = ρv²`` in atmospheres and the wall cold; at the hottest moment, straight
    down, ``ρ = B/(3H)`` and ``v = V·e^(−1/6)``."""
    density = 2460 / (math.pi * 1.15**2) / (3 * _H)
    speed = 7800 * math.exp(-1 / 6)
    return 0.1113 * math.sqrt(density * speed**2 / 101_325 / 1.15) * speed**2 / 2


def _setting(body: engine.Body) -> dict[str, float | str]:
    """What "Set it up" sets."""
    return {
        "nose_share": body.nose_share,
        "cone_deg": body.cone_deg,
        "diameter_m": body.diameter_m,
        "mass_kg": body.mass_kg,
        "speed_km_s": body.speed_km_s,
        "path_deg": body.path_deg,
    }


CASES: tuple[Case, ...] = (
    Case(
        key="ball",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: _figures(_BALL).drag,
        # A hundredth: the page's narrow cone of 10 degrees still shows a hair's breadth behind the half ball.
        tolerance=0.01,
        sources=(_SPHERE, _NEWTON),
        setting=_setting(_BALL),
    ),
    Case(
        key="steep",
        unit="g",
        # 7800² / (2 · e · 7160 · 9.80665) = 159.4 weights.
        expected=lambda: 7800**2 / (2 * math.e * _H * _G),
        measured=lambda: _figures(_DOWN).most_g,
        # A twentieth: the formula leaves out the earth's pull, which makes the page's body a little faster.
        tolerance=0.05,
        sources=(_BRAKING,),
        setting=_setting(_DOWN),
    ),
    Case(
        key="hottest",
        unit="m/s",
        # 7800 · e^(−1/6) = 6603 m/s.
        expected=lambda: 7800 * math.exp(-1 / 6),
        measured=lambda: _figures(_DOWN).peak_m_s,
        # Three hundredths: the earth's pull again, and a step of a tenth of a second is 0.7 km here.
        tolerance=0.03,
        sources=(_HOTTEST,),
        setting=_setting(_DOWN),
    ),
    Case(
        key="flow",
        unit="W/m²",
        expected=_straight_down,
        measured=lambda: _figures(_DOWN).peak_w_m2,
        # Six hundredths: the earth's pull again, and the flow goes with the speed's third power.
        tolerance=0.06,
        sources=(_FLOW, _HOTTEST),
        derived=True,
        setting=_setting(_DOWN),
    ),
    Case(
        key="stardust",
        unit="g",
        expected=lambda: STARDUST_G,
        measured=lambda: _figures(_SAMPLE).most_g,
        # Fifteen hundredths: Newton's drag, an air of one scale height and an earth that does not turn.
        tolerance=0.15,
        sources=(_STARDUST, _ENTRY, _SHAPE),
        setting=_setting(_SAMPLE),
    ),
    Case(
        key="vostok",
        unit="g",
        expected=lambda: VOSTOK_G,
        measured=lambda: _figures(_BALL).most_g,
        # Fifteen hundredths: the source has 8 and "8 to 9"; its path's angle is not given, the page takes 1.5 degrees.
        tolerance=0.15,
        sources=(_VOSTOK,),
        setting=_setting(_BALL),
    ),
)
