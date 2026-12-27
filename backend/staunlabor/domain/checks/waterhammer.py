"""The blow in the water pipe, checked: the wave's speed and the surge in a steel and a plastic main as an engineering page
works them out; the surge of a tap shut slowly, by Michaud's formula; and the highest pressure at the valve of the copper pipe
at Adelaide, as Bergant and others compute it, once with the water whole and once with a gap torn open.

Read on 2026-12-25: SimScale's "What is Water Hammer?" all but its end; Bergant and others (2008) sections 1 to 3; Bergant, Simpson and
Tijsseling (2006) sections 1 and 2; Tijsseling and Anderson (2007) in part; KSB's "Der Druckstoß" pages 8 to 13; Wikipedia's
"Hydraulic shock". The two highest pressures from Adelaide are computed there, not measured: the engine is held to another
model, the second to the same kind with friction in it.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import water_hammer as engine

_SIM = "SimScale, SimWiki, “What is Water Hammer?”"
_SIM_URL = "https://www.simscale.com/docs/simwiki/cfd-computational-fluid-dynamics/what-is-water-hammer/"
_BERGANT = (
    "A. Bergant and others, “Parameters affecting water-hammer wave attenuation, shape and timing — Part 2: Case studies”, "
    "J. Hydraulic Research 46, 382–391 (2008)"
)
_BERGANT_URL = "https://www.win.tue.nl/~atijssel/pdf_files/Bergant-et-al_2008b.pdf"

_SPEED = Source(
    cite=f"{_SIM}, “Worked example”, step 1",
    url=_SIM_URL,
    quote="A 500 m steel water line (DN100, internal diameter 100 mm, wall thickness 4 mm) carries water at 2.0 m/s. … "
    "With K = 2.2 GPa, ρ = 998 kg/m³, E = 200 GPa and c = 1, equation (3) gives: … ≈ 1,315 m/s",
)
_SURGE = Source(
    cite=f"{_SIM}, “Worked example”, step 3",
    url=_SIM_URL,
    quote="The flow stops completely, so Δv = 2.0 m/s: Δp = 998 × 1,315 × 2.0 ≈ 2.62×10⁶ Pa = 26.2 bar",
)
_NO_LENGTH = Source(
    cite=f"{_SIM}, “Water hammer equation”",
    url=_SIM_URL,
    quote="Equation (1) has no pipe length in it. For a fast closure, a long pipe and a short pipe see the same peak "
    "pressure. Length only sets how fast “fast” has to be.",
)
_PLASTIC = Source(
    cite=f"{_SIM}, table 1",
    url=_SIM_URL,
    quote="PVC (E = 3 GPa, e = 5 mm), fast closure … 375 … 7.5 bar … Table 1: Pressure rise for the 500 m DN100 line at "
    "2.0 m/s",
)
_MICHAUD = Source(
    cite=f"{_SIM}, “Slow valve closure”",
    url=_SIM_URL,
    quote="When the closure time t_c is longer than 2L/a, the reflected low-pressure wave gets back to the valve before it "
    "is fully shut and partly cancels the surge. Michaud’s formula is a quick first estimate for a linear decrease in "
    "velocity: Δp ≈ 2ρLv₀/t_c",
)
_RIG = Source(
    cite=f"{_BERGANT}, §1.1",
    url=_BERGANT_URL,
    quote="a straight L = 37.2 m long sloping copper pipeline of D = 22 mm internal diameter and e = 1.6 mm wall thickness "
    "connecting two tanks … The initial discharge in the case studies is Q₀ = 0.076 × 10⁻³ m³/s … and the static head in "
    "tank 2 is H_T2 = 32 m …; however, to obtain liquid column separation, Q₀ = 0.114 × 10⁻³ m³/s … and H_T2 = 22 m … were "
    "used. The valve closure time for all cases is t_c = 0.009 s.",
)
_WHOLE = Source(
    cite=f"{_BERGANT}, §3.2.1",
    url=_BERGANT_URL,
    quote="‘classical model’: H_ve,max = 58.9 m",
)
_TORN = Source(
    cite=f"{_BERGANT}, §3.1",
    url=_BERGANT_URL,
    quote="The actual flow situation concerns a column separation case with a maximum head significantly larger than the "
    "water-hammer head in pure liquid (at the valve - DVCM: H_ve,max = 102.7 m; ‘classical model’: H_ve,max = 62.3 m).",
)

#: A metre of water, bar.
_METRE = engine.RHO * 9.81 / 1e5
#: The bore's section at Adelaide, m².
_SECTION = math.pi * 0.011**2


def _rig(flow_m3_s: float, head_m: float) -> engine.Pipe:
    return engine.Pipe("copper", 37.2, 22.0, 1.6, flow_m3_s / _SECTION, 9.0, head_m * _METRE)


def _figures(pipe: engine.Pipe) -> engine.HammerFigures:
    return engine.figures(pipe, engine.simulate(pipe))


#: The worked example's pipes, at the page's longest length: a fast closure does not depend on it.
_STEEL = engine.Pipe("steel", 50.0, 100.0, 4.0, 2.0, 5.0, 3.0)
_PVC = engine.Pipe("pvc", 50.0, 100.0, 5.0, 2.0, 5.0, 3.0)
_BLINK = engine.Pipe(close_ms=100.0)
_CALM = _rig(0.076e-3, 32.0)
_FAST = _rig(0.114e-3, 22.0)

CASES: tuple[Case, ...] = (
    Case(
        key="speed",
        unit="m/s",
        expected=lambda: 1315.0,
        measured=lambda: _figures(_STEEL).wave_m_s,
        # The source rounds to the metre.
        tolerance=5e-4,
        sources=(_SPEED,),
        setting=asdict(_STEEL),
    ),
    Case(
        key="surge",
        unit="bar",
        expected=lambda: 26.2,
        measured=lambda: _figures(_STEEL).surge_bar,
        # 26.245, which the source gives as 26.2.
        tolerance=0.002,
        sources=(_SURGE, _NO_LENGTH),
        setting=asdict(_STEEL),
    ),
    Case(
        key="plastic",
        unit="bar",
        expected=lambda: 7.5,
        measured=lambda: _figures(_PVC).surge_bar,
        # 7.487, rounded there.
        tolerance=0.002,
        sources=(_PLASTIC,),
        setting=asdict(_PVC),
    ),
    Case(
        key="slow",
        unit="bar",
        # 2 · 998 · 10 · 1.5 / 0.1 = 299 400 Pa; the highest the steps reach over the main.
        expected=lambda: 2 * 998 * 10 * 1.5 / 0.1 / 1e5,
        measured=lambda: _figures(_BLINK).highest_bar - _BLINK.main_bar,
        tolerance=1e-9,
        sources=(_MICHAUD,),
        setting=asdict(_BLINK),
    ),
    Case(
        key="bench",
        unit="bar",
        # 58.9 m of water.
        expected=lambda: 58.9 * _METRE,
        measured=lambda: _figures(_CALM).highest_bar,
        # They take 1319 m/s for the wave, the formula gives 1327.
        tolerance=0.004,
        sources=(_WHOLE, _RIG),
        setting=asdict(_CALM),
    ),
    Case(
        key="torn",
        unit="bar",
        expected=lambda: 102.7 * _METRE,
        measured=lambda: _figures(_FAST).highest_bar,
        # Without friction the spike comes out 7 % higher than with theirs.
        tolerance=0.08,
        sources=(_TORN, _RIG),
        setting=asdict(_FAST),
    ),
)
