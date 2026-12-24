"""Current from a lemon, checked: the table's voltage of zinc and copper, against the
Daniell cell's 1.1018 V; one lemon across 1000 Ω, against the 0.33 V read at the
Inter-University Accelerator Centre, from which the page's inner resistance comes; the
fall of the voltage with dissolved zinc, against Goodisman's slope with its error; three
lemons on a red diode (derived, from the diode's voltage and the inner resistance); the
zinc gone in a day, against Faraday's law; and the lemons a torch bulb takes at least
(derived, from the theorem of maximum power).

J. Goodisman's paper (*J. Chem. Educ.* 78 (2001) 516) was read in full in the copy that
docs.backyardbrains.com keeps of the author's open deposit; the deposit itself
(surface.syr.edu) answered with an empty page. Its text once gives zinc's potential as
−0.86 V where its own Table 1 needs −0.76 V: a slip, and the page takes the table.

There is no time loop: the page draws the browser port (``simulate/voltaic.ts``), held to
this engine by ``engine-cases.json``. The expected values are worked here from the
sources' numbers, never by the engine's functions.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import voltaic_cell as engine

_GOODISMAN_CITE = "J. Goodisman, “Observations on Lemon Cells”, Journal of Chemical Education 78 (2001) 516–518"
_GOODISMAN_URL = "https://doi.org/10.1021/ed078p516"

_DANIELL = Source(
    cite="Wikipedia, “Daniell cell”, §Chemistry",
    url="https://en.wikipedia.org/wiki/Daniell_cell",
    quote="Zn(s) → Zn2+(aq) + 2e− . . (Standard electrode reduction potential −0.7618 V ) … Cu2+(aq) + 2e− → Cu(s) . . "
    "(Standard electrode reduction potential +0.340 V ) … Zn(s) + Cu2+(aq) → Zn2+(aq) + Cu(s) . . (Open-circuit "
    "voltage 1.1018 V )",
)
_TABLE_1 = Source(
    cite=f"{_GOODISMAN_CITE}, p. 516 and Table 1",
    url=_GOODISMAN_URL,
    quote="our first experiments were measurements of the emf ’s of cells formed by dipping two different metals from "
    "Cu, Pb, Zn, Ni, and Fe into a 0.2510 M citric acid solution (4.10% citric acid by weight). … The emf ’s correlate "
    "very poorly with the reduction potential difference … Cu2+/Cu, Zn2+/Zn: 0.914, 1.103",
)
_IUAC = Source(
    cite="Inter-University Accelerator Centre, New Delhi, ExpEYES-17, “Voltage of a lemon cell”, Discussion",
    url="https://iuac.res.in/phoenix/expeyes17/schoolMenu/2.15.html",
    quote="Connect a 1000Ω resistance across the electrodes. … Voltage across the Copper and Zinc terminals is nearly "
    ".9 volts. Connecting the resistor reduces it to 0.33 volts.",
)
_INNER = Source(
    cite="Wikipedia, “Internal resistance”, §Battery",
    url="https://en.wikipedia.org/wiki/Internal_resistance",
    quote="The internal resistance of a battery may be calculated from its open circuit voltage VNL, load voltage VFL, "
    "and the load resistance RL: Rint = (VNL/VFL − 1) RL",
)
_SLOPE = Source(
    cite=f"{_GOODISMAN_CITE}, p. 517",
    url=_GOODISMAN_URL,
    quote="From the ZnSO4 experiment, fitting emf versus ln[Zn2+] to a line (r2 = .985) yields a slope of −0.0130 ± "
    "0.0008; since RT/F = 0.025310 at 21 °C, this corresponds to n = 1.95 ± 0.12. … Similar experiments showed that "
    "varying the concentration of Cu2+ has no effect on the emf.",
)
_NERNST = Source(
    cite="Wikipedia, “Nernst equation”, §General form with chemical activities",
    url="https://en.wikipedia.org/wiki/Nernst_equation",
    quote="For a complete electrochemical reaction (full cell), the equation can be written as "
    "Ecell = E⦵cell − (RT/zF) ln Qr",
)
_LED = Source(
    cite="Wikipedia, “Light-emitting diode”, §Voltage Reference",
    url="https://en.wikipedia.org/wiki/Light-emitting_diode",
    quote="The forward voltage drop (about 1.7 V for a red LED or 1.2V for an infrared)",
)
_KIRCHHOFF = Source(
    cite="Wikipedia, “LED circuit”",
    url="https://en.wikipedia.org/wiki/LED_circuit",
    quote="Ohm's law and Kirchhoff's circuit laws are used to calculate the appropriate resistor value, by subtracting "
    "the LED's Vf from the supply voltage and dividing by the desired operating current.",
)
_FARADAY = Source(
    cite="Wikipedia, “Faraday's laws of electrolysis”, §Mathematical form",
    url="https://en.wikipedia.org/wiki/Faraday%27s_laws_of_electrolysis",
    quote="In the simple case of constant-current electrolysis, Q = It, leading to m = ItM/(Fv)",
)
_ZINC = Source(
    cite="IUPAC, Commission on Isotopic Abundances and Atomic Weights, “Zinc”",
    url="https://www.ciaaw.org/zinc.htm",
    quote="Ar(Zn) = 65.38(2) since 2007",
)
_POWER = Source(
    cite="Wikipedia, “Maximum power transfer theorem”",
    url="https://en.wikipedia.org/wiki/Maximum_power_transfer_theorem",
    quote="to obtain maximum external power from a power source with internal resistance, the resistance of the load "
    "must equal the resistance of the source as viewed from its output terminals.",
)
_PR2 = Source(
    cite="Farnell, data sheet 1804374, “MINIATURE LAMP (PR2) Details”",
    url="https://www.farnell.com/datasheets/1804374.pdf",
    quote="Description PR BULB 2.38V .5A .80CP … Volts 2.38 … Watts 1.19 Amps 0.50",
)

#: The sources' numbers, written out again by hand.
_ZN_V, _CU_V = -0.7618, 0.340
_ONE_V = 0.914
_OHM = 1727.0
_F = 96_485.33212
_DAY_S = 86_400
#: Three lemons on the red diode, A.
_THREE_A = (3 * _ONE_V - 1.7) / (3 * _OHM)


def _setting(**values: float | str) -> dict[str, float | str]:
    """What "Set it up" sets: the page's start, and what the case changes."""
    out: dict[str, float | str] = {
        "left": "zinc",
        "right": "copper",
        "lemons": 1.0,
        "resistance_ohm": _OHM,
        "lamp": "red",
        "hours": 0.0,
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="daniell",
        unit="V",
        # 0.340 V + 0.7618 V = 1.1018 V.
        expected=lambda: _CU_V - _ZN_V,
        measured=lambda: engine.figures(engine.Battery()).table_v,
        tolerance=1e-9,
        sources=(_DANIELL, _TABLE_1),
        setting=_setting(),
    ),
    Case(
        key="loaded",
        unit="V",
        # Read: 0.33 V. The page has 0.914 V · 1000/(1000 + 1727) = 0.3352 V, for its open 0.914 V, not "nearly .9".
        expected=lambda: 0.33,
        measured=lambda: engine.figures(engine.Battery(lamp="resistor")).lamp_v,
        # 0.914 V against 0.9 V: 1.6 % more.
        tolerance=0.02,
        sources=(_IUAC, _INNER, _TABLE_1),
        setting=_setting(lamp="resistor"),
    ),
    Case(
        key="slope",
        unit="V",
        # Measured: −0.0130 ± 0.0008 V for each unit of ln[Zn²⁺]; Nernst with two electrons at 21 °C: −0.01267 V.
        expected=lambda: -0.0130,
        measured=lambda: engine.shift_v(1.0) / math.log(10),
        tolerance=0.0008 / 0.0130,
        sources=(_SLOPE, _NERNST),
        setting=_setting(),
    ),
    Case(
        key="three",
        unit="mA",
        # (2.742 V − 1.7 V)/(5181 Ω) = 0.2011 mA.
        expected=lambda: 1000 * _THREE_A,
        measured=lambda: 1000 * engine.figures(engine.Battery(lemons=3)).current_a,
        tolerance=1e-9,
        sources=(_LED, _KIRCHHOFF, _TABLE_1, _IUAC),
        derived=True,
        setting=_setting(lemons=3.0),
    ),
    Case(
        key="zinc",
        unit="mg",
        # 0.2011 mA · 86 400 s · 65.38 g/mol / (2 · 96 485 C/mol) = 5.887 mg.
        expected=lambda: 1000 * _THREE_A * _DAY_S * 65.38 / (2 * _F),
        measured=lambda: 1e6 * engine.figures(engine.Battery(lemons=3, hours=24.0)).dissolved_kg,
        tolerance=1e-8,
        sources=(_FARADAY, _ZINC),
        setting=_setting(lemons=3.0, hours=24.0),
    ),
    Case(
        key="bulb",
        unit="",
        # 2.38 V · 0.50 A = 1.19 W; one lemon at most (0.914 V)²/(4 · 1727 Ω) = 0.1209 mW: 9841 lemons.
        expected=lambda: math.ceil(2.38 * 0.50 / (_ONE_V**2 / (4 * _OHM))),
        measured=lambda: float(engine.figures(engine.Battery(lemons=12, lamp="bulb")).bulb_lemons or 0),
        tolerance=1e-9,
        sources=(_POWER, _PR2, _TABLE_1, _IUAC),
        derived=True,
        setting=_setting(lemons=12.0, lamp="bulb"),
    ),
)
