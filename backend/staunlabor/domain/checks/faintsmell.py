"""One in a hundred billion, checked: the cork taint that is noticed in one bottle, the propane that would fill a room with its
own smell and the ethyl mercaptan that does, both against NIOSH's milligrams in a cubic metre; one molecule in how many; and
two counts worked by another road, the molecules in one sniff and in the drawn cube (derived).

Read: Nagata's list in the copy of Japan's Ministry of the Environment, whole; the abstracts of Prescott and colleagues (2005) and
of Laing (1983), whose papers are not open; NIOSH's pocket guide; Wikipedia. The expected values are the sources' numbers worked
by hand, never the engine's functions.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import odour_threshold as engine

_NAGATA = "Y. Nagata, “Measurement of Odor Threshold by Triangular Odor Bag Method”, "
_NAGATA_URL = "https://www.env.go.jp/content/900450159.pdf"

_TABLE = Source(
    cite=_NAGATA + "Table 2",
    url=_NAGATA_URL,
    quote="Odor thresholds measured by the triangular odor bag method (ppm,v/v) … Ethyl mercaptane 0.0000087",
)
_PROPANE = Source(
    cite=_NAGATA + "abstract", url=_NAGATA_URL, quote="propane exhibited the highest threshold (1500 ppm)"
)
_WINE = Source(
    cite="J. Prescott, L. Norris, M. Kunst, S. Kim, Food Quality and Preference 16 (4), 345–349 (2005), abstract",
    url="https://researchonline.jcu.edu.au/14021/",
    quote="Detection thresholds (DT) for TCA in wine were also determined using triangle tests. The CRT and DT were 3.1 and "
    "2.1 ppt, respectively.",
)
_SNIFF = Source(
    cite="D. G. Laing, “Natural sniffing gives optimum odour perception for humans”, Perception 12, 99–117 (1983), abstract",
    url="https://doi.org/10.1068/p120099",
    quote="For the 'average' human this occurs with a sniff of inhalation rate 30 1 min-1, volume 200 cm3, and duration 0.4 s.",
)
_PPM_MERCAPTAN = Source(
    cite="NIOSH Pocket Guide to Chemical Hazards, “Ethyl mercaptan”",
    url="https://www.cdc.gov/niosh/npg/npgd0280.html",
    quote="1 ppm = 2.54 mg/m3",
)
_PPM_PROPANE = Source(
    cite="NIOSH Pocket Guide to Chemical Hazards, “Propane”",
    url="https://www.cdc.gov/niosh/npg/npgd0524.html",
    quote="1 ppm = 1.80 mg/m3",
)
_GAS = Source(
    cite="Wikipedia, “Ideal gas law”, §Common forms",
    url="https://en.wikipedia.org/wiki/Ideal_gas_law",
    quote="N is the number of particles (usually atoms or molecules) of the gas.",
)
_AVOGADRO = Source(
    cite="Wikipedia, “Avogadro constant”",
    url="https://en.wikipedia.org/wiki/Avogadro_constant",
    quote="The Avogadro number is an exact number equal to the number of constituent particles in one mole of any substance",
)


def _setting(substance: str, tenths: float, room_m3: float = 50.0) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {"substance": substance, "tenths": tenths, "room_m3": room_m3}


def _shown(substance: str, tenths: float = 4.0) -> engine.SmellFigures:
    return engine.figures(engine.Setup(substance, tenths, 50.0))


def _one_in() -> float:
    """At the threshold, one molecule in how many, in thousand millions."""
    here = _shown("mercaptan")
    return here.times / here.share / 1e9


CASES: tuple[Case, ...] = (
    Case(
        key="bottle",
        unit="ng",
        # 2.1 ng/L · 0.75 L.
        expected=lambda: 2.1 * 0.75,
        measured=lambda: 1e9 * _shown("cork").least_g,
        # The same product by another hand.
        tolerance=1e-9,
        sources=(_WINE,),
        setting=_setting("cork", 8.8),
    ),
    Case(
        key="one_in",
        unit="10⁹",
        # One over 0.0000087 millionths.
        expected=lambda: 1 / 0.0000087e-6 / 1e9,
        measured=_one_in,
        tolerance=1e-9,
        sources=(_TABLE,),
        setting=_setting("mercaptan", 5.96),
    ),
    Case(
        key="warning",
        unit="µg",
        # 0.0000087 ppm · 2.54 mg/m³ · 50 m³.
        expected=lambda: 1000 * 0.0000087 * 2.54 * 50,
        measured=lambda: 1e6 * _shown("mercaptan").least_g,
        # 2.54 is printed to the hundredth.
        tolerance=0.005 / 2.54,
        sources=(_TABLE, _PPM_MERCAPTAN),
        setting=_setting("mercaptan", 5.96),
    ),
    Case(
        key="propane",
        unit="g",
        # 1500 ppm · 1.80 mg/m³ · 50 m³.
        expected=lambda: 1500 * 1.80 * 50 / 1000,
        measured=lambda: _shown("propane").least_g,
        # 1.80 is printed to the hundredth.
        tolerance=0.005 / 1.80,
        sources=(_PROPANE, _PPM_PROPANE),
        setting=_setting("propane", 0.0),
    ),
    Case(
        key="sniff",
        unit="10⁹",
        # p·V/(k·T) with Boltzmann's constant, for 200 cm³ at 25 °C, times the threshold's share.
        expected=lambda: 101_325 * 200e-6 / (1.380649e-23 * 298.15) * 0.0000087e-6 / 1e9,
        measured=lambda: _shown("mercaptan").least_sample / 1e9,
        # The two roads to the same number: rounding only.
        tolerance=1e-9,
        sources=(_TABLE, _SNIFF, _GAS),
        derived=True,
        setting=_setting("mercaptan", 5.96),
    ),
    Case(
        key="cube",
        unit="",
        # 0.1 mg over 62.13 g a mole, in 50 m³; of that a cube of 20 µm.
        expected=lambda: 1e-4 / 62.13 * 6.02214076e23 / 50 * (20e-6) ** 3,
        measured=lambda: _shown("mercaptan").cube_count,
        tolerance=1e-9,
        sources=(_AVOGADRO,),
        derived=True,
        setting=_setting("mercaptan", 4.0),
    ),
)
