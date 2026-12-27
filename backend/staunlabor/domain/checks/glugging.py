"""The glugging bottle, checked: the emptying time against Clanet and Searby's formula and a filmed bottle, the rhythm
against a measured one and worked out by hand, Torricelli's time, and the swirled bottle worked out by hand.

Read on 2026-12-25. Of Clanet and Searby only the abstract; Mayer 2019, Schwefler et al. 2023 and Perez et al. 2026 in
full on the publishers' pages. The formulas of the two *Fluids* papers are written out from the pages' typeset ones.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import glugging_bottle as engine

_CLANET = Source(
    cite="C. Clanet, G. Searby, “On the glug-glug of ideal bottles”, J. Fluid Mech. 510, 145 (2004), abstract",
    url="https://doi.org/10.1017/S002211200400936X",
    quote="Concerning the long time scale T_e, we show that: T_e/T_e0 = (D_0/d)^{5/2}, where T_e0 ≈ 3.0 L/√(g D_0) is the "
    "emptying time of an unrestricted cylinder.",
)
_ORIGIN = Source(
    cite="C. Clanet, G. Searby, “On the glug-glug of ideal bottles”, J. Fluid Mech. 510, 145 (2004), abstract",
    url="https://doi.org/10.1017/S002211200400936X",
    quote="On the short time scale T, we show that the physical origin of the oscillations lies in the compressibility of "
    "the surrounding gas. The period can be written as: T = L/√(γP_0/ρ) Φ(z̄_i/L)",
)
_KENTON = Source(
    cite="Z. A. Kenton, J. A. Neufeld, H. E. Huppert, “Emptying Bottles: A Study of Glugging” (2012), p. 13",
    url="https://www.maths.cam.ac.uk/opportunities/careers-for-mathematicians/summer-research-mathematics/files/Kenton.pdf",
    quote="we can assume the expansion of air is isentropic: P V^γ = P_0 V_0^γ",
)
_SCHWEFLER = "C. Schwefler, P. Nienaber, H. C. Mayer, “The Emptying of a Perforated Bottle”, Fluids 8, 225 (2023)"
_FILMED = Source(
    cite=f"{_SCHWEFLER}, fig. 2",
    url="https://doi.org/10.3390/fluids8080225",
    quote="A bottle with no perforation (d_p = 0) empties through a “glugging” process and, in this case, takes ∼8 s. … "
    "A clear plastic bottle with a height H = 174 mm, D_N = 21.6 mm, D = 62.5 mm, and internal volume of V = 490 mL was "
    "used.",
)
_AIR_LOSS = Source(
    cite=f"{_SCHWEFLER}, §4.4",
    url="https://doi.org/10.3390/fluids8080225",
    quote="The initial contraction uses a loss coefficient K_p, whereas the sudden expansion employs K_p,e = 1. … jetting "
    "data was used to find a value of K_p = 1.2",
)
_PEREZ = "S. Perez, B. Monnet, V. Vidal, S. Joubaud, “Emptying bottles filled with suspensions”, J. Fluid Mech. (2026)"
_PEREZ_URL = (
    "https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/"
    "emptying-bottles-filled-with-suspensions/33213198F0164BC4F715C17719A39B3E"
)
_TUBE = Source(
    cite=f"{_PEREZ}, §2.1",
    url=_PEREZ_URL,
    quote="The ideal bottle consists of a cylindrical vessel with a height of L = 447 mm and a diameter d_0 = 110 mm for a "
    "capacity of approximately 4.25 l.",
)
_SIX = Source(
    cite=f"{_PEREZ}, appendix A",
    url=_PEREZ_URL,
    quote="Oscillations of the pressure variations around the hydrostatic pressure (PA10, φ_0 = 10 %, d30, h_0 = 21 cm, "
    "m_0 = 2.25 kg) … The main frequency of this signal is relatively constant and equal to ≈ 6 Hz during the whole "
    "experiment",
)
_TORRICELLI = Source(
    cite="Wikipedia, “Torricelli's law”, §Discharge and time to empty a cylindrical vessel",
    url="https://en.wikipedia.org/wiki/Torricelli%27s_law",
    quote="The total time T taken to drain all the water and hence empty the vessel is found by setting h(T)=0 and "
    "re-arranging: T = (A/A_A) √(2H/g).",
)
_VORTEX = Source(
    cite="Wikipedia, “Vortex”, §Irrotational vortices",
    url="https://en.wikipedia.org/wiki/Vortex",
    quote="In the absence of external forces, a vortex usually evolves fairly quickly toward the irrotational flow "
    "pattern, where the flow velocity u is inversely proportional to the distance r.",
)

#: The sources' numbers, written out again by hand.
_G = 9.80665
_RHO = 998.2
_SPRING = 1.4 * 101_325.0
#: The laboratory's tube with its 30 mm hole, no neck.
_LAB = engine.Bottle(height_cm=44.7, width_cm=11.0, opening_mm=30.0, neck_cm=0.0)
#: The half-litre bottle, m.
_H, _D, _HOLE, _NECK = 0.16, 0.0625, 0.0216, 0.025


def _setting(b: engine.Bottle) -> dict[str, float | str]:
    return {
        "height_cm": b.height_cm,
        "width_cm": b.width_cm,
        "opening_mm": b.opening_mm,
        "neck_cm": b.neck_cm,
        "core_percent": b.core_percent,
    }


_PAGE = engine.Bottle()

CASES: tuple[Case, ...] = (
    Case(
        key="scaling",
        unit="s",
        # 3.0·0.447/√(9.80665·0.11)·(11/3)^2.5 = 33.2 s.
        expected=lambda: 3.0 * 0.447 / math.sqrt(_G * 0.11) * (0.11 / 0.03) ** 2.5,
        measured=lambda: engine.figures(_LAB).glug_s,
        # Two fits, each rounded to two digits: 3.1 % apart.
        tolerance=0.05,
        sources=(_CLANET, _TUBE),
        setting=_setting(_LAB),
    ),
    Case(
        key="filmed",
        unit="s",
        expected=lambda: 8.0,
        measured=lambda: engine.figures(_PAGE).glug_s,
        # "∼8 s", read to half a second or so.
        tolerance=0.08,
        sources=(_FILMED,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="rhythm",
        unit="Hz",
        expected=lambda: 6.0,
        # 21 cm of water, 23.7 cm of air.
        measured=lambda: 1 / engine.period_s(_LAB, 0.237),
        # "≈ 6 Hz", and a tenth of the mixture beads: this model is 10.5 % slower.
        tolerance=0.15,
        sources=(_SIX, _TUBE),
        setting=_setting(_LAB),
    ),
    Case(
        key="spring",
        unit="s",
        # Half empty: 8 cm of air, 8 cm of water and (6.25/2.16)²·(2.5 + π·2.16/4) cm that count for the neck.
        expected=lambda: (
            2 * math.pi * math.sqrt(_RHO * 0.08 * (0.08 + (_D / _HOLE) ** 2 * (_NECK + math.pi * _HOLE / 4)) / _SPRING)
        ),
        measured=lambda: engine.figures(_PAGE).period_s,
        tolerance=1e-6,
        sources=(_ORIGIN, _KENTON),
        setting=_setting(_PAGE),
        derived=True,
    ),
    Case(
        key="torricelli",
        unit="s",
        # (6.25/2.16)²·√(2·0.16/9.80665) = 1.512 s.
        expected=lambda: (_D / _HOLE) ** 2 * math.sqrt(2 * _H / _G),
        measured=lambda: engine.figures(_PAGE).open_s,
        tolerance=1e-6,
        sources=(_TORRICELLI,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="swirl",
        unit="s",
        # Half the width is a quarter of the opening: 1.512·√(1.25/0.75³ + 2.2·1.204/998.2/0.25²) = 2.62 s.
        expected=lambda: (
            (_D / _HOLE) ** 2 * math.sqrt(2 * _H / _G) * math.sqrt(1.25 / 0.75**3 + 2.2 * 1.204 / _RHO / 0.25**2)
        ),
        measured=lambda: engine.figures(_PAGE).swirl_s,
        tolerance=1e-6,
        sources=(_VORTEX, _TORRICELLI, _AIR_LOSS),
        setting=_setting(_PAGE),
        derived=True,
    ),
)
