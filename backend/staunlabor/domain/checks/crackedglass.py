"""The glass that hot water cracks, checked: the greatest pull at the outside under hot water and at the inside under cold, against the two
formulas Lu and Fleck give for a plate; when the pull under hot water is greatest, against their fit; how many times as large a jump
borosilicate glass bears as soda-lime glass, against Bradt and Martens; and what a spoon's bare heat capacity takes from a glassful (derived).

Read on 2026-12-28: Lu and Fleck 1998 (the paper, from Fleck's own site), Schott's two data sheets, Wikipedia's table of specific heats, the
Scientific American podcast's transcript. Bradt and Martens's article itself stands behind a bot check and was not read: its two temperature
jumps are quoted from that transcript. The soda-lime glass's values are those the page ``glasstear`` read in Aronen's thesis; on this day the
thesis's server gave no file.

Lu and Fleck's plate is shocked from both sides and ``2H`` thick; the wall, which loses nothing to the air, is one half of it. Their formulas
are fits, so the tolerances are the fits' errors. The expected values are worked here from the sources' numbers, never by the engine's code.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import thermal_shock as engine

_PAPER = "T. J. Lu and N. A. Fleck, “The Thermal Shock Resistance of Solids”, Acta Materialia 46, 4755 (1998)"
_PAPER_URL = "https://www.fleckmech.org/papers/96.pdf"
_HOT = Source(
    cite=f"{_PAPER}, Eq. (10b)",
    url=_PAPER_URL,
    quote="to an excellent approximation, the maximum stress developed at the centre in hot shock is given by "
    "σ̄max(0,t*) = 0.3085 / (1 + (2/Bi))",
)
_COLD = Source(
    cite=f"{_PAPER}, Eq. (10a)",
    url=_PAPER_URL,
    quote="The maximum surface stress in cold shock is adequately described by the relation "
    "σ̄max(±H,t*) = {1.5 + 3.25/Bi − 0.5e^(−16/Bi)}⁻¹",
)
_WHEN = Source(
    cite=f"{_PAPER}, Eq. (11b)",
    url=_PAPER_URL,
    quote="the time for the centre of the plate to attain the maximum tensile stress under hot shock is approximated by "
    "t̄* = κz t*/H² = 0.115 + 0.45/(1 + 2.25Bi)",
)
_GLASS = Source(
    cite="A. Aronen, “Modelling of Deformations and Stresses in Glass Tempering”, thesis, Tampere University of Technology (2012), "
    "table 2.2 (EN 572-1)",
    url="https://trepo.tuni.fi/bitstream/10024/115007/1/aronen.pdf",
    quote="Density 2500 kg/m3 … Young’s modulus E 70 GPa … Poisson’s ratio 0.2 … Thermal expansion coefficient 9 10-6 1/K … "
    "Specific heat cp 720 J/kgK … Thermal conductivity k 1 W/mK",
)
_BORO = Source(
    cite="Schott, “Duran”, technical data",
    url="https://psec.uchicago.edu/glass/schott_DURAN_datasheet.pdf",
    quote="Coefficient of mean linear thermal expansion α (20°C;300°C) acc. to ISO 7991 … 3.3 … Density ρ at 25°C … 2.23 … "
    "Modulus of elasticity E (Young's modulus) … 63 … Poisson's ratio µ … 0.2 … Thermal conductivity λw at 90°C … 1.2",
)
_JUMPS = Source(
    cite="Scientific American, “Newer Cookware Shatters More Easily” (12 September 2012), on R. C. Bradt and R. L. Martens",
    url="https://www.scientificamerican.com/podcast/episode/newer-cookware-shatters-more-easily-12-09-12/",
    quote="Researchers calculated that a rapid temperature change of just 100 degrees Fahrenheit could fracture the new glass—compared to "
    "330 degrees for the old stuff.",
)
_HEATS = Source(
    cite="Wikipedia, “Table of specific heat capacities”",
    url="https://en.wikipedia.org/wiki/Table_of_specific_heat_capacities",
    quote="Steel solid 0.466 … Water liquid 4.181",
)

#: The pull a degree of hindered stretching makes in soda-lime glass, MPa per K.
_PER_DEGREE = 9e-6 * 70_000 / (1 - 0.2)


def _figures(s: engine.Setup) -> engine.GlassFigures:
    return engine.figures(s, engine.shock(s))


def _setting(s: engine.Setup) -> dict[str, float | str]:
    return {
        "wall_mm": s.wall_mm,
        "glass_c": s.glass_c,
        "water_c": s.water_c,
        "transfer": s.transfer,
        "strength_mpa": s.strength_mpa,
        "kind": s.kind,
        "spoon": "in" if s.spoon else "out",
    }


_PAGE = engine.Setup()
_ICY = engine.Setup(glass_c=100.0, water_c=20.0)
_BOROSILICATE = engine.Setup(kind="boro")
_SPOON = engine.Setup(spoon=True)

CASES: tuple[Case, ...] = (
    Case(
        key="hot",
        unit="MPa",
        # Bi = 1000 · 0.008 / 1 = 8, a jump of 80 K.
        expected=lambda: _PER_DEGREE * 80 * 0.3085 / (1 + 2 / 8),
        measured=lambda: _figures(_PAGE).peak_mpa,
        tolerance=0.01,
        sources=(_HOT, _GLASS),
        setting=_setting(_PAGE),
    ),
    Case(
        key="cold",
        unit="MPa",
        expected=lambda: _PER_DEGREE * 80 / (1.5 + 3.25 / 8 - 0.5 * math.exp(-16 / 8)),
        measured=lambda: _figures(_ICY).peak_mpa,
        tolerance=0.03,
        sources=(_COLD, _GLASS),
        setting=_setting(_ICY),
    ),
    Case(
        key="when",
        unit="s",
        expected=lambda: (0.115 + 0.45 / (1 + 2.25 * 8)) * 0.008**2 * 2500 * 720 / 1.0,
        measured=lambda: _figures(_PAGE).peak_s,
        # The fit runs a tenth early here; the pull is flat about its greatest, so the pull itself hardly notices.
        tolerance=0.12,
        sources=(_WHEN, _GLASS),
        setting=_setting(_PAGE),
    ),
    Case(
        key="ratio",
        unit="",
        # Both in degrees Fahrenheit, so the unit falls out; the assumed strength falls out of the engine's as well.
        expected=lambda: 330 / 100,
        measured=lambda: _figures(_BOROSILICATE).bears_k / _figures(_PAGE).bears_k,
        tolerance=0.1,
        sources=(_JUMPS, _GLASS, _BORO),
        setting=_setting(_BOROSILICATE),
    ),
    Case(
        key="spoon",
        unit="K",
        expected=lambda: 80 * 30 * 0.466 / (200 * 4.181 + 30 * 0.466),
        measured=lambda: _figures(_SPOON).spoon_k,
        tolerance=1e-6,
        sources=(_HEATS,),
        setting=_setting(_SPOON),
        derived=True,
    ),
)
