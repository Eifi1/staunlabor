"""Twice as heavy, six decibels quieter, checked: the law of the mass by a paper's formula and by the Canadian research council's rule for rooms, the
six decibels, the pitch at which two sheets of steel swing against each other, a hole of a hundredth of a per cent, and the pitch from
which two leaves beat one (derived).

Read on 2026-12-26: the Canadian Building Digest 239 (1985), the proceedings "Construction Details for Air Tightness" (1980), and Doutres
and Atalla's paper (2010) in the authors' own copy.

The expected values are the sources' formulas worked by hand, never the engine's code; the page's numbers are written out again here.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import mass_law as engine

_DIGEST_URL = "https://web.mit.edu/parmstr/Public/NRCan/CanBldgDigests/cbd239_e.html"
_DIGEST = "A. C. C. Warnock, “Factors Affecting Sound Transmission Loss”, Canadian Building Digest 239 (1985)"
_PANEL = Source(
    cite="O. Doutres, N. Atalla, “Acoustic contributions of a sound absorbing blanket placed in a double panel structure”, "
    "J. Acoust. Soc. Am. 128 (2010), doi 10.1121/1.3458845, equation 9: TL = −20 log|2Z₀/(2Z₀ + jωm)|",
    url="https://arxiv.org/abs/1008.0976",
    quote="The normal incidence transmission loss of each panel, TLpj (j=1,2), is simply derived from its surface density msj",
)
_ROOM = Source(
    cite=f"{_DIGEST}, equation 1: TL = 20 log₁₀(mₛ·f) − 48",
    url=_DIGEST_URL,
    quote="where TL is the random incidence transmission loss of the layer; ms is the mass per unit area, kg/m²; and f is the "
    "frequency of the sound wave, Hz.",
)
_DOUBLING = Source(
    cite=f"{_DIGEST}, “Mass Law”",
    url=_DIGEST_URL,
    quote="The mass law equation predicts that each time the frequency of measurement or the mass per unit area of a single layer "
    "wall is doubled, the transmission loss increases by about 6 dB.",
)
_STEEL = Source(
    cite=f"{_DIGEST}, figure 2; table 1: steel 7.7 kg/m² per mm",
    url=_DIGEST_URL,
    quote="Effect of air space on ideal double walls with 0.5 mm steel on each face, sound absorbing material in the cavity and no "
    "rigid mechanical connections between the faces. A has an airspace of 100 mm, a resonance dip at 135 Hz, and an STC of 29",
)
_SPRING = Source(
    cite=f"{_DIGEST}, “Double Layer Assemblies”",
    url=_DIGEST_URL,
    quote="In a double layer wall or floor the air trapped between the two layers acts as a spring and a resonance, called the "
    "mass-air-mass resonance, occurs",
)
_HOLE = Source(
    cite="“Construction Details for Air Tightness”, Proceedings No. 3 of the Division of Building Research, National Research "
    "Council of Canada (1980)",
    url="https://aivc.org/sites/default/files/airbase_556.pdf",
    quote="an opening equal to one one-hundredth of one per cent of the area of the separating element can reduce its sound "
    "transmission class by 10 dB",
)

#: Written out again: air's 1.2 kg/m³ times 343 m/s.
_AIR = 411.6
_PAGE = engine.Setup()
_TWICE = engine.Setup(mass_kg_m2=115.0)
_SHEETS = engine.Setup(mass_kg_m2=7.7, leaves=2, gap_mm=100.0, tone_hz=135.0)
#: A wall that takes 50 dB when tight, and 0.25 mm of 2.5 m.
_LEAKY = engine.Setup(mass_kg_m2=80.0, slit_mm=0.25)
#: √2 times 169.1 Hz.
_EVEN = engine.Setup(mass_kg_m2=25.0, leaves=2, gap_mm=20.0, tone_hz=239.2)


CASES: tuple[Case, ...] = (
    Case(
        key="mass",
        unit="dB",
        # jωm/2Z₀ is 877.7 times j.
        expected=lambda: 20 * math.log10(math.hypot(1, 2 * math.pi * 500 * 230 / (2 * _AIR))),
        measured=lambda: engine.figures(_PAGE).loss_db,
        tolerance=1e-9,
        sources=(_PANEL,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="rooms",
        unit="dB",
        expected=lambda: 20 * math.log10(230 * 500) - 48,
        measured=lambda: engine.figures(_PAGE).loss_db,
        # The rule is for sound from all sides, the page's falls straight on: 5.7 dB more.
        tolerance=0.12,
        sources=(_ROOM,),
        setting=asdict(_PAGE),
    ),
    Case(
        key="double",
        unit="dB",
        expected=lambda: 20 * math.log10(2),
        measured=lambda: engine.figures(_TWICE).gain_db,
        # The 1 in the formula, beside 438.9².
        tolerance=1e-5,
        sources=(_DOUBLING, _PANEL),
        setting=asdict(_TWICE),
    ),
    Case(
        key="steel",
        unit="Hz",
        expected=lambda: 135.0,
        measured=lambda: engine.figures(_SHEETS).resonance_hz or 0.0,
        # Read off a curve by the digest's author, to 5 Hz.
        tolerance=0.02,
        sources=(_STEEL,),
        setting=asdict(_SHEETS),
    ),
    Case(
        key="hole",
        unit="dB",
        expected=lambda: 10.0,
        measured=lambda: engine.figures(_LEAKY).wall_db - engine.figures(_LEAKY).loss_db,
        # The source says 10 dB and not for which wall; this one takes 49.7 dB when tight.
        tolerance=0.03,
        sources=(_HOLE,),
        setting=asdict(_LEAKY),
    ),
    Case(
        key="even",
        unit="dB",
        # What one leaf of 25 kg takes from the tone.
        expected=lambda: 20 * math.log10(math.hypot(1, math.pi * 239.2 * 25 / _AIR)),
        measured=lambda: engine.figures(_EVEN).loss_db,
        # The step leaves out the sound the leaves send back and the wool.
        tolerance=0.02,
        sources=(_SPRING, _PANEL),
        derived=True,
        setting=asdict(_EVEN),
    ),
)
