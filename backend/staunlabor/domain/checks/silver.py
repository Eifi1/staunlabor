"""The silver spoon on kitchen foil, checked: the silver a charge gives back, against Faraday's equation as a museum study uses it;
the cell's voltage, against the rule for standard potentials; and four derived cases: the pores left where the sulphur was, the
aluminium that pays for the electrons, the sulphur in the water, and the current of a laboratory's reduction of a measured
layer.

No source read gives a measured share of pores, a measured time for a known layer on foil, or the charge of a known natural
layer: the coulometric papers that may have them (Palomar's post-print at HAL, a report at DTIC) refused the reader, and were
left alone. So the four derived cases check the bookkeeping, not nature, and say so.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import silver_tarnish as engine

_URL_TABLE = "https://en.wikipedia.org/wiki/Standard_electrode_potential_(data_page)"
_MADRID = (
    "B. Ramírez Barat and others, “The Tarnishing of Silver in Museum Collections: A Study at the National "
    "Archaeological Museum (Spain)”, Heritage 9 (2026) 11, section 2.5"
)

_FARADAY = Source(
    cite=_MADRID,
    url="https://www.mdpi.com/2571-9408/9/1/11",
    quote="From the reduction time, the amount of reduced silver was calculated using Faraday's equation: … Q is the "
    "charge consumed (I·t), where I is the current in amperes … t is the time required for complete reduction of the "
    "corrosion products, in seconds;",
)
_CONSTANT = Source(
    cite=_MADRID,
    url="https://www.mdpi.com/2571-9408/9/1/11",
    quote="applying a constant current density of 125 µA/cm2",
)
_RULE = Source(
    cite="Wikipedia, “Galvanic cell”, §Cell voltage",
    url="https://en.wikipedia.org/wiki/Galvanic_cell",
    quote="The standard potential of the cell is equal to the more positive Eo value minus the more negative Eo value.",
)
_SULPHIDE_ROW = Source(
    cite="Wikipedia, “Standard electrode potential (data page)”, silver sulphide",
    url=_URL_TABLE,
    quote="Ag2S(s) + 2 e– ⇌ 2 Ag(s) + S2− −0.69 2",
)
_ALUMINIUM_ROW = Source(
    cite="Wikipedia, “Standard electrode potential (data page)”, aluminium hydroxide",
    url=_URL_TABLE,
    quote="Al(OH)3(s) + 3 e– ⇌ Al(s) + 3 OH− −2.31 3",
)
_SULPHIDE = Source(
    cite="Wikipedia, “Silver sulfide”, §Properties",
    url="https://en.wikipedia.org/wiki/Silver_sulfide",
    quote="Molar mass 247.80 g·mol−1 … Density 7.234 g/cm3 (25 °C)",
)
_SILVER = Source(
    cite="Wikipedia, “Silver”, the element's table",
    url="https://en.wikipedia.org/wiki/Silver",
    quote="107.87±0.01 (abridged) … Density (at 20 °C) 10.503 g/cm3",
)
_ALUMINIUM = Source(
    cite="Wikipedia, “Aluminium”, the element's table",
    url="https://en.wikipedia.org/wiki/Aluminium",
    quote="26.982±0.001 (abridged)",
)
_ANTWERP = "O. Schalm and others, Surface and Interface Analysis 50 (2018) 32–42 (the authors' version), section 4.1"
_URL_ANTWERP = "https://repository.uantwerpen.be/docman/irua/4670a9/146237_2018_10_21.pdf"
_POROUS = Source(
    cite=_ANTWERP,
    url=_URL_ANTWERP,
    quote="Since at low temperature and in dry environment there is no possibility for silver atom to rearrange on a "
    "macroscale in a matter of seconds, the sudden drop in molar volume must lead into a porous metallic film.",
)
_LAYER = Source(
    cite=_ANTWERP,
    url=_URL_ANTWERP,
    quote="It can be seen how the corrosion leads to a roughening of the surface and to a creation of a silver "
    "sulphide layer of about 220 nm.",
)

#: The sources' numbers, written out again by hand.
_F = 96_485.33212331
_M = 247.80
_AG = 107.87
_AL = 26.982
_RHO = 7.234
_RHO_AG = 10.503
#: The page's layer, 200 nm on 100 cm², weighed: 14.468 mg.
_LAYER_MG = _RHO * 200e-7 * 100 * 1000
#: How long 125 µA/cm² take for 220 nm: 991 s.
_LAB_MIN = 2 * _F * _RHO * 220e-7 / _M / 125e-6 / 60
_LAB = engine.Spoon(layer_nm=220.0, minutes=_LAB_MIN)
_PAGE = engine.figures(engine.Spoon(), 5.0)


def _setting(**values: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the page's spoon on the foil, its layer gone, and what the case changes."""
    out: dict[str, float | str] = {"way": "foil", "layer_nm": 200.0, "area_cm2": 100.0, "minutes": 5.0}
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="faraday",
        unit="mg",
        # m = Q·M/(n·F) with the study's 107.9 g/mol, one electron an atom and 96 485 C/mol: 12.60 mg.
        expected=lambda: _PAGE.charge_c * 107.9 / 96_485 * 1000,
        measured=lambda: _PAGE.silver_mg,
        # The study's rounded molar mass is 0.028 % above 107.87.
        tolerance=0.0004,
        sources=(_FARADAY,),
        setting=_setting(),
    ),
    Case(
        key="volts",
        unit="V",
        expected=lambda: -0.69 - (-2.31),
        measured=lambda: _PAGE.volts,
        tolerance=1e-9,
        sources=(_RULE, _SULPHIDE_ROW, _ALUMINIUM_ROW),
        setting=_setting(),
    ),
    Case(
        key="pores",
        unit="%",
        # 1 − 7.234·(2·107.87/247.80)/10.503 = 40.0 %.
        expected=lambda: 100 * (1 - _RHO * 2 * _AG / _M / _RHO_AG),
        measured=lambda: 100 * _PAGE.pores,
        tolerance=1e-6,
        sources=(_POROUS, _SULPHIDE, _SILVER),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="aluminium",
        unit="mg",
        # Two aluminium to three silver sulphides: 2/3 · 14.468/247.80 · 26.982 = 1.050 mg.
        expected=lambda: 2 / 3 * _LAYER_MG / _M * _AL,
        measured=lambda: _PAGE.aluminium_mg,
        tolerance=1e-6,
        sources=(_SULPHIDE_ROW, _ALUMINIUM_ROW, _SULPHIDE, _ALUMINIUM),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="sulphur",
        unit="mg",
        # What is not silver: 14.468 mg · (247.80 − 215.74)/247.80 = 1.872 mg.
        expected=lambda: _LAYER_MG * (_M - 2 * _AG) / _M,
        measured=lambda: _PAGE.sulphur_mg,
        tolerance=1e-6,
        sources=(_SULPHIDE, _SILVER),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="laboratory",
        unit="mA",
        # 125 µA on each of 100 cm².
        expected=lambda: 125e-3 * 100,
        measured=lambda: engine.figures(_LAB, _LAB_MIN).current_ma,
        tolerance=1e-6,
        sources=(_CONSTANT, _LAYER, _FARADAY, _SULPHIDE),
        derived=True,
        setting=_setting(layer_nm=220.0, minutes=_LAB_MIN),
    ),
)
