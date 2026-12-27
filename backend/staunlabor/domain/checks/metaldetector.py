"""The treasure in the sand, checked: the coil's field at the find by the formula for a loop's axis; how long the silver franc's and the
ring-pull's currents last, how strong a magnet the franc becomes, how the signal falls with the depth and how the two francs differ, all
derived from the sources' formulas.

Read on 2026-12-26: the articles of the English Wikipedia, the patent and the data sheets named below, the two preprints' texts on arXiv.
The expected values are the sources' numbers and formulas worked by hand, never the engine's code.
"""

from __future__ import annotations

import math
from dataclasses import asdict

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import metal_detector as engine

_DISC = Source(
    cite="J. Kötzler, G. Nakielski, M. Baumann, R. Behr, F. Goerke and E. H. Brandt, “Universality of frequency and field scaling of the "
    "conductivity measured by ac-susceptibility of a YBCO-film” (1994), eqs. (3a) and (6), Table I: Λ₁ = 0.8768551",
    url="https://arxiv.org/abs/cond-mat/9403091",
    quote="In the Ohmic case, the poles all lie on the positive imaginary axis of the ω plane.",
)
_SCREEN = Source(
    cite="A. T. Dorsey, “Linear Response of Thin Superconductors in Perpendicular Magnetic Fields: An Asymptotic Analysis” (1995), eq. (7.7): "
    "M = 2a³H/(3πd)·m, m = 1 at once after a jump, in Gaussian units",
    url="https://arxiv.org/abs/cond-mat/9501110",
    quote="The magnetic moment of the disk is",
)
_LOOP_L = Source(
    cite="Wikipedia, “Inductance”, the table of self-inductances: a circular loop has L = μ₀r[ln(8r/a) − 2 + Y/4]",
    url="https://en.wikipedia.org/wiki/Inductance",
    quote="Y = 1 when the current is evenly spread over the cross-section of the wire (direct current).",
)
_LR = Source(
    cite="US patent 8 749 240 B1, “Time domain method and apparatus for metal detectors”",
    url="https://patents.google.com/patent/US8749240B1/en",
    quote="Eddy currents tend to be circular in nature and the eddy current path has an associated inherent inductance L and resistance R "
    "so that the response is dominated by the target time constant L/R.",
)
_AXIS = Source(
    cite="Wikipedia, “Biot–Savart law”: B = μ₀IR²/(2(x² + R²)^(3/2)) on the axis of a loop",
    url="https://en.wikipedia.org/wiki/Biot%E2%80%93Savart_law",
    quote="For example, consider the magnetic field of a loop of radius R carrying a current I.",
)
_FRANC = Source(
    cite="Schweizerische Nationalbank, Münzen, die 1-Franken-Münze",
    url="https://www.snb.ch/de/the-snb/mandates-goals/cash/coins",
    quote="Legierung: Kupfer 75% / Nickel 25% Durchmesser: 23,20 mm Gewicht: 4,40 g Dicke: 1,55 mm Randprägung: gerippt",
)
_SILVER_FRANC = Source(
    cite="Wikipedia, “Coins of the Swiss franc”, “1 franc”",
    url="https://en.wikipedia.org/wiki/Coins_of_the_Swiss_franc",
    quote="1875–1967 83.5% silver, from 1968: Cu–Ni (4.4g).",
)
_SILVER = Source(
    cite="H. Föll, Advanced Materials B, University of Kiel, “Some Properties of Ag Based Contact Materials”: 72 to 97 % silver, "
    "28 to 3 % copper: 1.8 to 2.1 µΩ·cm",
    url="https://www.tf.uni-kiel.de/matwis/amat/admat_en/kap_2/illustr/t2_3_2.pdf",
    quote="The next table lists just a few Ag based alloys that are obtained by melting the constituents",
)
_CUPRONICKEL = Source(
    cite="Wikipedia, “Cupronickel”, the table “Properties of some Cu–Ni alloys”: 70–30, 34 µΩ·cm",
    url="https://en.wikipedia.org/wiki/Cupronickel",
    quote="Electrical resistivity μOhm·cm",
)
_TAB = Source(
    cite="Total Materia, SAE 5182: electrical resistivity 0.056 Ω·mm²/m at 0 to 30 °C",
    url="https://www.totalmateria.com/en-us/material/3015040",
    quote="Electrical Resistivity 0.056 Ω∙mm²/m",
)

_MU0 = 4e-7 * math.pi
_SILVER_SETUP = engine.Setup()
_FRANC_SETUP = engine.Setup(find="franc")
_PULL = engine.Setup(find="pull")
_DEEP = engine.Setup(depth_m=0.4)


def _pull_us() -> float:
    """L/R of the ring-pull: 9 mm in radius, 2 mm² of aluminium 5182, reckoned as a round wire."""
    wire = math.sqrt(2e-6 / math.pi)
    inductance = _MU0 * 0.009 * (math.log(8 * 0.009 / wire) - 2 + 1 / 4)
    resistance = 0.056e-6 * 2 * math.pi * 0.009 / 2e-6
    return 1e6 * inductance / resistance


CASES: tuple[Case, ...] = (
    Case(
        key="disc",
        unit="µs",
        expected=lambda: 1e6 * _MU0 * 0.0116 * 0.00155 / (2 * math.pi * 0.8768551 * 2.0e-8),
        measured=lambda: engine.figures(_SILVER_SETUP).tau_us,
        tolerance=1e-9,
        sources=(_DISC, _FRANC, _SILVER_FRANC, _SILVER),
        derived=True,
        setting=asdict(_SILVER_SETUP),
    ),
    Case(
        key="ring",
        unit="µs",
        expected=_pull_us,
        measured=lambda: engine.figures(_PULL).tau_us,
        tolerance=1e-9,
        sources=(_LOOP_L, _LR, _TAB),
        derived=True,
        setting=asdict(_PULL),
    ),
    Case(
        key="metal",
        unit="",
        # The same coin, two metals: 2.0 against 34 µΩ·cm.
        expected=lambda: 34 / 2.0,
        measured=lambda: engine.figures(_SILVER_SETUP).tau_us / engine.figures(_FRANC_SETUP).tau_us,
        tolerance=1e-9,
        sources=(_DISC, _SILVER, _CUPRONICKEL),
        derived=True,
        setting=asdict(_FRANC_SETUP),
    ),
    Case(
        key="field",
        unit="mT",
        expected=lambda: 1e3 * 20 * _MU0 * 2 * 0.125**2 / (2 * (0.15**2 + 0.125**2) ** 1.5),
        measured=lambda: engine.figures(_SILVER_SETUP).field_mt,
        tolerance=1e-9,
        sources=(_AXIS,),
        setting=asdict(_SILVER_SETUP),
    ),
    Case(
        key="moment",
        unit="µA·m²",
        # A field of B teslas is 10⁴·B oersteds; 1 emu is 10⁻³ A·m²; lengths in centimetres.
        expected=lambda: (
            1e6
            * 1e-3
            * 2
            * 1.16**3
            * (1e4 * 20 * _MU0 * 2 * 0.125**2 / (2 * (0.15**2 + 0.125**2) ** 1.5))
            / (3 * math.pi)
        ),
        measured=lambda: engine.figures(_SILVER_SETUP).moment_uam2,
        tolerance=1e-9,
        sources=(_SCREEN, _AXIS),
        derived=True,
        setting=asdict(_SILVER_SETUP),
    ),
    Case(
        key="depth",
        unit="",
        # The field there and back: the axis formula's (R² + x²)^(3/2), squared.
        expected=lambda: ((0.4**2 + 0.125**2) / (0.2**2 + 0.125**2)) ** 3,
        measured=lambda: engine.figures(engine.Setup(depth_m=0.2)).early_uv / engine.figures(_DEEP).early_uv,
        tolerance=1e-9,
        sources=(_AXIS,),
        derived=True,
        setting=asdict(_DEEP),
    ),
)
