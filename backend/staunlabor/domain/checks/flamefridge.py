"""The fridge without a motor, checked: Carnot's limit between three temperatures, worked out by hand (derived), and that a
machine at that limit makes no entropy (derived); the 0.2 of small absorption fridges, against the German Wikipedia; the range which
Najjaran and others measured on one unit; ammonia's pressure where it condenses, between the points of the page's table, against
the NIST WebBook's own value there; and the ammonia that evaporates in an hour (derived).

The page's share of the limit, 0.08, is chosen to give that 0.2, so ``small`` shows the choice and predicts nothing. ``unit`` is no
prediction either: the paper's boiler was at 150 to 200 °C and its evaporator at 0.1 to −26.7 °C at one heat input, and the middles
of both, rounded, are set here. The task's reference, the English Wikipedia's "Absorption refrigerator", has neither formula nor figure for
the yield, but the ring's 14 to 16 atmospheres "putting the dew point of ammonia at about 35 °C"; the NIST has 13.5 bar there.

There is no route: the page asks the port (``simulate/flamefridge.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import absorption_fridge as engine

_IIT = (
    "IIT Kharagpur, “Refrigeration and Air Conditioning”, lesson 14 (Vapour Absorption Refrigeration Systems), § 14.3"
)
_IIT_URL = "https://archive.nptel.ac.in/content/storage2/courses/112105129/pdf/RAC%20Lecture%2014.pdf"
_LIMIT = Source(
    cite=_IIT,
    url=_IIT_URL,
    quote="the ideal COP of VARS system is equal to the product of efficiency of a Carnot heat engine operating between Tg and "
    "To and COP of a Carnot refrigeration system operating between To and Te",
)
_REVERSIBLE = Source(
    cite=_IIT,
    url=_IIT_URL,
    quote="An ideal vapour absorption refrigeration system is totally reversible (i.e., both internally and externally "
    "reversible). For a completely reversible system the total entropy change (system+surroundings) is zero",
)
_SMALL = Source(
    cite="Wikipedia (de), “Absorptionskältemaschine”, §Kleinanlagen",
    url="https://de.wikipedia.org/wiki/Absorptionsk%C3%A4ltemaschine",
    quote="Die erforderliche thermische Leistung liegt bei üblichen Kühlschränken um etwa 120 Watt. "
    "Der Wirkungsgrad (COP) dieser Kleinanlagen liegt bei ca. 0,2.",
)
_UNIT = Source(
    cite="A. Najjaran, J. Freeman, A. Ramos, C. N. Markides, “Experimental performance analysis of an ammonia-water diffusion "
    "absorption refrigeration cycle”, HEFAT 2017, conclusion",
    url="https://repository.up.ac.za/items/a4bbe450-0057-4a52-b734-94d70b0a56f7",
    quote="varied in the range 300-700 W at generator temperatures of 150-200 °C. A cooling output in the range 79-104 W was "
    "obtained, corresponding to COP in the range 0.11-0.26.",
)
_NIST = "https://webbook.nist.gov/cgi/fluid.cgi?ID=C7664417&Action=Page"
_NIST_CITE = (
    "NIST Chemistry WebBook, SRD 69, “Thermophysical Properties of Fluid Systems”, ammonia, saturation properties"
)
_DEW = Source(cite=_NIST_CITE, url=_NIST, quote="Temperature (C) 37.000, Pressure (bar) 14.292")
_HEATS = Source(
    cite=_NIST_CITE,
    url=_NIST,
    quote="Temperature (C) -10.000, Enthalpy (v, kJ/kg) 1595.9; Temperature (C) 35.000, Enthalpy (l, kJ/kg) 511.56",
)

_PAGE = engine.Fridge()
_IDEAL = engine.Fridge(share=1.0)
_MIDDLE = engine.Fridge(hot_c=175.0, room_c=24.0, cold_c=-13.0, heat_w=400.0)
_WARM = engine.Fridge(room_c=27.0)


def _setting(f: engine.Fridge) -> dict[str, float | str]:
    return {"hot_c": f.hot_c, "room_c": f.room_c, "cold_c": f.cold_c, "heat_w": f.heat_w, "share": f.share}


CASES: tuple[Case, ...] = (
    Case(
        key="limit",
        unit="",
        # (175 − 25)/448.15 · 263.15/(25 + 10).
        expected=lambda: 150 / 448.15 * 263.15 / 35,
        measured=lambda: engine.figures(_IDEAL).ratio,
        tolerance=1e-9,
        sources=(_LIMIT,),
        derived=True,
        setting=_setting(_IDEAL),
    ),
    Case(
        key="reversible",
        unit="W/K",
        # What goes to the room takes along as much entropy as came in at the two other places.
        expected=lambda: 0.0,
        measured=lambda: engine.figures(_IDEAL).entropy_w_k,
        tolerance=1e-9,
        sources=(_REVERSIBLE,),
        derived=True,
        setting=_setting(_IDEAL),
    ),
    Case(
        key="small",
        unit="",
        expected=lambda: 0.2,
        measured=lambda: engine.figures(_PAGE).ratio,
        # "ca. 0,2"; the share of 0.08 is rounded.
        tolerance=0.02,
        sources=(_SMALL,),
        setting=_setting(_PAGE),
    ),
    Case(
        key="unit",
        unit="",
        # The middle of 0.11 to 0.26.
        expected=lambda: 0.185,
        measured=lambda: engine.figures(_MIDDLE).ratio,
        # The whole range, 0.075 to either side.
        tolerance=0.075 / 0.185,
        sources=(_UNIT,),
        setting=_setting(_MIDDLE),
    ),
    Case(
        key="pressure",
        unit="bar",
        expected=lambda: 14.292,
        measured=lambda: engine.figures(_WARM).total_bar,
        tolerance=1e-3,
        sources=(_DEW,),
        setting=_setting(_WARM),
    ),
    Case(
        key="ammonia",
        unit="g/h",
        # 120 W · 0.08 · 2.5165 = 24.16 W; each gram takes 1595.9 − 511.56 J.
        expected=lambda: 3600 * 120 * 0.08 * (150 / 448.15 * 263.15 / 35) / (1595.9 - 511.56),
        measured=lambda: engine.figures(_PAGE).ammonia_g_h,
        tolerance=1e-9,
        sources=(_HEATS, _LIMIT),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
