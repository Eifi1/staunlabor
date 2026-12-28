"""One gram of antimatter, checked: the energy of a gram with a gram; the photons of an electron and a positron; what a year of CERN's Antimatter
Factory holds; the lamp that all of CERN's antimatter could run; the gamma rays of a proton and an antiproton; and the part that neutrinos carry off
(derived).

S. K. Borowski's report (NASA TM-107030), from which Wikipedia has the neutrinos' part, is no longer at its address and was not read.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import annihilation_energy as engine

_WIKI = "https://en.wikipedia.org/wiki/Antimatter"
_KILOGRAM = Source(
    cite="English Wikipedia, “Antimatter”, section “Fuel”",
    url=_WIKI,
    quote="The reaction of 1 kg of antimatter with 1 kg of matter would produce 1.8×10^17 J (180 petajoules) of energy (by the mass–energy "
    "equivalence formula, E = mc2)",
)
_PHOTONS = Source(
    cite="English Wikipedia, “Annihilation”, section “Electron–positron annihilation”",
    url="https://en.wikipedia.org/wiki/Annihilation",
    quote="Each of the photons then has an energy of about 0.511 MeV.",
)
_CERN = "https://home.cern/science/physics/antimatter"
_RATE = Source(
    cite="CERN, “Antimatter”, “How much antimatter can we produce?” (read on 2026-12-28)",
    url=_CERN,
    quote="When operating, it delivers approximately 400 million antiprotons per hour to experiments studying antimatter, of which the experiments "
    "are able to capture about 10%.",
)
_YEAR = Source(
    cite="CERN, “Antimatter”, “How much energy is released in annihilation?” (read on 2026-12-28)",
    url=_CERN,
    quote="All the antiprotons produced by the Antimatter Factory running non-stop throughout a whole year would equate to about 500 Joules of "
    "energy, enough to light a 100 W light bulb for five seconds.",
)
_EVER = Source(
    cite="CERN, “Making antimatter”, Angels & Demons – The science behind the story (2011), as archived on 24 December 2024",
    url="https://web.archive.org/web/20241224050707/https://angelsanddemons.web.cern.ch/node/19.html",
    quote="The total amount of antimatter produced in CERN’s history is less than 10 nanograms - containing only enough energy to power a 60 W "
    "light bulb for 4 hours.",
)
_GAMMA = Source(
    cite="English Wikipedia, “Antimatter propulsion spacecraft”, section “Radiation damage”",
    url="https://en.wikipedia.org/wiki/Antimatter_rocket",
    quote="A proton-antiproton annihilation propulsion system transforms 39% of the propellant mass into an intense high-energy flux of gamma "
    "radiation.",
)
_PIONS = Source(
    cite="E. Klempt, C. Batty, J.-M. Richard, “The antinucleon–nucleon interaction at low energy: annihilation dynamics”, Physics Reports 413, 197 "
    "(2005), eq. 5.3",
    url="https://arxiv.org/abs/hep-ex/0501020",
    quote="nπ = 4.98 ± 0.13 , nπ± = 3.05 ± 0.04 , nπ0 = 1.93 ± 0.12 .",
)
_NEUTRINOS = Source(
    cite="English Wikipedia, “Antimatter”, section “Fuel”, after S. K. Borowski (1987)",
    url=_WIKI,
    quote="the total fraction of their energy converted to neutrinos by one route or another would be about 0.22 + (2/3)⋅0.78 = 0.74",
)

#: What the factory delivers in a year without a break, as a power of ten of a gram: 5.9 pg.
_YEAR_POWER = math.log10(4e8 * 8766 * 1.67262e-24)


def _setting(power: float, kind: str = "positrons", turned: float = 33.0) -> dict[str, float | str]:
    return {"power": power, "kind": kind, "turned_pct": turned}


def _figures(power: float, kind: str = "positrons", turned: float = 33.0) -> engine.AntimatterFigures:
    return engine.figures(engine.Setup(power, kind, turned))


CASES: tuple[Case, ...] = (
    Case(
        key="gram",
        unit="J",
        # A thousandth of the kilogram's 1.8·10¹⁷ J.
        expected=lambda: 1.8e14,
        measured=lambda: _figures(0.0).energy_j,
        # The source rounds to two figures.
        tolerance=0.003,
        sources=(_KILOGRAM,),
        setting=_setting(0.0),
    ),
    Case(
        key="photon",
        unit="MeV",
        expected=lambda: 0.511,
        measured=lambda: _figures(0.0).meeting_mev / 2,
        tolerance=1e-4,
        sources=(_PHOTONS,),
        setting=_setting(0.0),
    ),
    Case(
        key="year",
        unit="J",
        expected=lambda: 500.0,
        # 527 J in the antiprotons' own mass; as much again comes from the matter they meet.
        measured=lambda: _figures(_YEAR_POWER, "antihydrogen").energy_j / 2,
        # The source says "about 500", from "approximately 400 million" an hour.
        tolerance=0.06,
        sources=(_YEAR, _RATE),
        setting=_setting(_YEAR_POWER, "antihydrogen"),
    ),
    Case(
        key="lamp",
        unit="h",
        expected=lambda: 4.0,
        # 100 % of it as electricity: 899 kJ in the antimatter's own mass, at 60 W for 4.16 h.
        measured=lambda: _figures(-8.0, "positrons", 100.0).electric_j / 2 / 60 / 3600,
        # The source gives whole hours.
        tolerance=0.05,
        sources=(_EVER,),
        setting=_setting(-8.0, "positrons", 100.0),
    ),
    Case(
        key="gamma",
        unit="%",
        expected=lambda: 39.0,
        measured=lambda: 100 * _figures(0.0, "antihydrogen").gamma_j / _figures(0.0, "antihydrogen").energy_j,
        # The source gives whole per cent; ours is 38.8.
        tolerance=0.01,
        sources=(_GAMMA, _PIONS),
        setting=_setting(0.0, "antihydrogen"),
    ),
    Case(
        key="neutrinos",
        unit="%",
        # 3.05 of 4.98 pions are charged, and 0.74 of their energy goes into neutrinos: 45.3 %.
        expected=lambda: 100 * 3.05 / 4.98 * 0.74,
        measured=lambda: 100 * _figures(0.0, "antihydrogen").neutrinos_j / _figures(0.0, "antihydrogen").energy_j,
        tolerance=1e-6,
        sources=(_PIONS, _NEUTRINOS),
        derived=True,
        setting=_setting(0.0, "antihydrogen"),
    ),
)
