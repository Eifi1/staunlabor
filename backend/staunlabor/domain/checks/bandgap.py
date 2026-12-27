"""Why copper conducts and glass does not, checked: the levels of six atoms in a row by the chemists' table, the step to the next free level by
the formula for chains, what is left between two bands (derived), silicon's electrons above the gap by a published value, how fast they grow with
warmth by silicon's resistance (derived), and the longest wave silicon takes up by the range of silicon's light sensors.

Read on 2026-12-26: the articles of the English Wikipedia named below. The expected values are the sources' numbers and formulas worked by hand,
never the engine's code.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import band_gap as engine

_HUECKEL_URL = "https://en.wikipedia.org/wiki/H%C3%BCckel_method"
_TABLE = Source(
    cite="Wikipedia, “Hückel method”, the table of simple molecules: hexatriene, E₁ = α + 1.802…β to E₆ = α − 1.802…β",
    url=_HUECKEL_URL,
    quote="1.802..., 1.247..., and 0.445... = 2cos(nπ/7) for n = 1, 2, and 3",
)
_CHAIN = Source(
    cite="Wikipedia, “Hückel method”, “Other successful predictions”: ΔE = −4β sin(π/2(n+1))",
    url=_HUECKEL_URL,
    quote="For linear polyenes, the energy gap is given as:",
)
_BAND = Source(
    cite="Wikipedia, “Tight binding”, “Example: one-dimensional s-band”: ⟨k|H|k⟩ = E₀ − 2Δ cos(ka)",
    url="https://en.wikipedia.org/wiki/Tight_binding",
    quote="Here the tight binding model is illustrated with a s-band model for a string of atoms with a single s-orbital in a straight "
    "line with spacing a and σ bonds between atomic sites.",
)
_GAP = Source(
    cite="Wikipedia, “Electronic band structure”, “Why bands and band gaps occur”",
    url="https://en.wikipedia.org/wiki/Electronic_band_structure",
    quote="Band gaps are essentially leftover ranges of energy not covered by any band, a result of the finite widths of the energy bands.",
)
_CARRIERS = Source(
    cite="Wikipedia, “Charge carrier density”, “Semiconductors”: silicon 9.65·10⁹ per cm³ at 300 K, after P. P. Altermatt and others, "
    "J. Appl. Phys. 93 (2003), doi 10.1063/1.1529297 (not read itself)",
    url="https://en.wikipedia.org/wiki/Charge_carrier_density",
    quote="The following table lists a few values of the intrinsic carrier concentration for intrinsic semiconductors, in order of "
    "increasing band gap.",
)
_RESISTIVITY = Source(
    cite="Wikipedia, “Electrical resistivity and conductivity”, the table for 20 °C: silicon's temperature coefficient −75.0·10⁻³ per K",
    url="https://en.wikipedia.org/wiki/Electrical_resistivity_and_conductivity",
    quote="In general, intrinsic semiconductor resistivity decreases with increasing temperature.",
)
_MOBILITY = Source(
    cite="Wikipedia, “Electron mobility”, “Temperature dependence of mobility”, the table: electrons in silicon ∝ T^−2.4",
    url="https://en.wikipedia.org/wiki/Electron_mobility",
    quote="Thus lattice scattering lowers the carrier mobility more and more at higher temperature.",
)
_SENSOR = Source(
    cite="Wikipedia, “Photodiode”, “Features”; the table of materials: silicon 190–1100 nm",
    url="https://en.wikipedia.org/wiki/Photodiode",
    quote="Spectral response from 190 nm to 1100 nm (silicon), longer wavelengths with other semiconductor materials",
)

#: Where the bands meet the coupling is a quarter of 6 eV.
_SIX = engine.Setup(atoms=6, spacing_nm=0.25)
_EIGHT = engine.Setup(atoms=8, spacing_nm=0.25)
_FULL = engine.Setup(electrons=2)
_SILICON = engine.Setup(gap_ev=1.12, warmth_c=26.85)
_WARMING = engine.Setup(gap_ev=1.12, warmth_c=15.0)


CASES: tuple[Case, ...] = (
    Case(
        key="six",
        unit="eV",
        expected=lambda: 2 * 1.802 * 1.5,
        measured=lambda: engine.figures(_SIX).spread_ev,
        # The table gives four digits: 1.80194.
        tolerance=1e-3,
        sources=(_TABLE,),
        setting=asdict(_SIX),
    ),
    Case(
        key="step",
        unit="eV",
        expected=lambda: 4 * 1.5 * math.sin(math.radians(10)),
        measured=lambda: engine.figures(_EIGHT).step_ev,
        tolerance=1e-9,
        sources=(_CHAIN,),
        setting=asdict(_EIGHT),
    ),
    Case(
        key="left",
        unit="eV",
        expected=lambda: 6 - 2 * (2 * 1.5 * math.exp(-0.5)),
        measured=lambda: engine.figures(_FULL).left_ev,
        tolerance=1e-9,
        sources=(_BAND, _GAP),
        derived=True,
        setting=asdict(_FULL),
    ),
    Case(
        key="silicon",
        unit="1/cm³",
        expected=lambda: 9.65e9,
        measured=lambda: 10 ** engine.figures(_SILICON).carriers_lg,
        # The free electron's mass stands in for silicon's own; that it comes so close is luck (germanium: 2.5 times too many).
        tolerance=0.03,
        sources=(_CARRIERS,),
        setting=asdict(_SILICON),
    ),
    Case(
        key="warm",
        unit="",
        # The resistance falls by e^0.75 although the electrons move less easily when warm: so many more there must be.
        expected=lambda: math.exp(0.075 * 10) * (298.15 / 288.15) ** 2.4,
        measured=lambda: engine.figures(_WARMING).warmer,
        # The coefficient is one for 20 °C, taken for all ten degrees; the holes' own mobility is left out.
        tolerance=0.05,
        sources=(_RESISTIVITY, _MOBILITY),
        derived=True,
        setting=asdict(_WARMING),
    ),
    Case(
        key="edge",
        unit="nm",
        expected=lambda: 1100.0,
        measured=lambda: engine.figures(_SILICON).edge_nm,
        # The sensors' range is a round number.
        tolerance=0.01,
        sources=(_SENSOR,),
        setting=asdict(_SILICON),
    ),
)
