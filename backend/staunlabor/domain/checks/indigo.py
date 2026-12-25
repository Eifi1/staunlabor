"""Dyeing with indigo, checked: four long dips against a measured fabric, and its lightness; a minute in the air and the metres of
yarn that hang there, from a dyeing machine's patent; the white that wear lays bare, and the air a gram of dye needs.

The expected values are the sources' printed ones or worked out here, never the engine's.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import indigo_vat as engine

_FABRIC = Source(
    cite="Y. Shin, A. Cho and D. I. Yoo, “Natural Indigo Dyeing of Cotton Fabric: One-step reduction/dyeing process”, Textile "
    "Coloration and Finishing 22-2, 2010, Table 2",
    url="https://koreascience.kr/article/JAKO201028542318998.pdf",
    quote="Effect of repeat dyeing on K/S value and color characters(40℃, 30min, indigo dye 4g/L, sodium hydrosulfite 4g/L) … "
    "Repeat time … K/S value (660nm) … L* … 1 … 5.29 … 46.39 … 4 … 7.18 … 40.73",
)
_MACHINE = "https://patents.google.com/patent/US5337586A/en"
_AIRING = Source(
    cite="US patent 5 337 586, “Oxidation intensifier for continuous warp-chain indigo dyeing machines”",
    url=_MACHINE,
    quote="The average time recommended for perfect oxidation is about 60 seconds, i.e. after the initial dyeing/squeezing, the "
    "yarn must remain exposed to the air for 60 seconds before being reimmersed in the second dyeing vat",
)
_LENGTH = Source(
    cite="US patent 5 337 586, “Oxidation intensifier for continuous warp-chain indigo dyeing machines”",
    url=_MACHINE,
    quote="about 30-35 meters per minute, hence based on a machine with eight dyeing vats, the yarn involved in passing through the various oxidation units "
    "reaches a considerable length, i.e. is 35 meters×8 oxidation units=280 meters.",
)
_RING = Source(
    cite="US patent 11 578 457, “Fabric with enhanced response characteristics for laser finishing”, on its Figure 18",
    url="https://patents.google.com/patent/US11578457B2/en",
    quote="some of the measured ring dye thicknesses are 91, 108, and 92 microns.",
)
_INDIGO = Source(
    cite="English Wikipedia, “Indigo dye”, infobox",
    url="https://en.wikipedia.org/wiki/Indigo_dye",
    quote="262.27 g/mol",
)
_AIR = Source(
    cite="English Wikipedia, “Atmosphere of Earth”",
    url="https://en.wikipedia.org/wiki/Atmosphere_of_Earth",
    quote="dry air contains 78.08% nitrogen, 20.95% oxygen, 0.93% argon, 0.04% carbon dioxide",
)

_PAGE = engine.Vat()
_LONG = engine.Vat(dips=4, dip_s=1800.0)
#: So weak a vat that four short dips come to the fabric's K/S of 5.29.
_LIGHT = engine.Vat(dips=4, bath_g_l=1.59)
_WORN = engine.Vat(wear_um=110.0)


def _setting(vat: engine.Vat) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "dips": vat.dips,
        "dip_s": vat.dip_s,
        "air_s": vat.air_s,
        "bath_g_l": vat.bath_g_l,
        "ring_um": vat.ring_um,
        "wear_um": vat.wear_um,
    }


def _times_once(vat: engine.Vat) -> float:
    found = engine.figures(vat)
    return found.shade / found.shade_once


CASES: tuple[Case, ...] = (
    Case(
        key="long_dips",
        unit="",
        expected=lambda: 7.18 / 5.29,
        measured=lambda: _times_once(_LONG),
        # One number, how fast the vat dissolves the blue, is fitted to the four readings; the fourth is met within 2.1 %.
        tolerance=0.025,
        sources=(_FABRIC,),
        setting=_setting(_LONG),
    ),
    Case(
        key="lightness",
        unit="",
        expected=lambda: 46.39,
        measured=lambda: engine.figures(_LIGHT).lightness,
        # The band has three fitted numbers for the twelve readings of the table; this one is met within 2 %.
        tolerance=0.025,
        sources=(_FABRIC,),
        setting=_setting(_LIGHT),
    ),
    Case(
        key="minute",
        unit="s",
        expected=lambda: 60.0,
        measured=lambda: engine.figures(_PAGE).blue_s,
        # "About": and it depends on how deep the dye sits, which the patent does not say.
        tolerance=0.12,
        sources=(_AIRING,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="metres",
        unit="m",
        expected=lambda: 280.0,
        # 35 metres pass in a minute, the upper end of the patent's 30 to 35.
        measured=lambda: 35 / 60 * engine.figures(_PAGE).air_total_s,
        tolerance=1e-6,
        sources=(_LENGTH,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="bare",
        unit="",
        # Half the chord, over half the yarn: the core's radius 100 µm, cut 90 µm from the middle.
        expected=lambda: math.sqrt(100**2 - 90**2) / 200,
        measured=lambda: engine.figures(_WORN).bare,
        tolerance=1e-6,
        sources=(_RING,),
        setting=_setting(_WORN),
        derived=True,
    ),
    Case(
        key="air",
        unit="L",
        # A gram's moles, each with a mole of oxygen: R·T/P litres of it, at 25 °C and 1 atm, in 0.2095 of air.
        expected=lambda: 1 / 262.27 * 0.082057 * 298.15 / 0.2095,
        measured=lambda: engine.figures(_PAGE).air_l_kg / (_PAGE.dips * engine.PICKUP_L_KG * _PAGE.bath_g_l),
        # The page's mole of gas is rounded to 24.47 L, 0.02 % more.
        tolerance=0.0005,
        sources=(_INDIGO, _AIR),
        setting=_setting(_PAGE),
        derived=True,
    ),
)
