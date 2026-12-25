"""Three views of one heart, checked: a lead that lies along the arrow and one at right angles to it against Klabunde's words;
I + III = II against Malmivuo and Plonsey's equation 15.2; the direction read back from two leads against the formula of
Novosel, Noll and Lüscher; the two arms' cables swapped (derived from Wikipedia's words); and how long the made-up spike lasts
against Wikipedia's 80 to 100 ms.

The beat itself is chosen, so no case holds its sizes to a measurement. The task named Wikipedia's "Electrocardiography" and
"Einthoven's triangle"; the projection, the formula and the four stages of the ventricles come from the three others.

There is no time loop: the page draws the browser port (``simulate/ecg.ts``), held to this engine by ``simulate/cases``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import electrocardiogram as engine

_BOOK = "https://www.bem.fi/book/15/15.htm"
_TRIANGLE = "https://en.wikipedia.org/wiki/Einthoven%27s_triangle"

_LIMBS = Source(
    cite="R. E. Klabunde, “Electrocardiogram Standard Limb Leads (Bipolar)”, Cardiovascular Physiology Concepts",
    url="https://cvphysiology.com/arrhythmias/a013a",
    quote="With this system, a wave of depolarization traveling at +60° produces the greatest positive deflection in lead II. A "
    "wave of depolarization oriented +90° relative to the heart produces equally positive deflections in leads II and III. In "
    "this latter example, lead I shows no net deflection because the wave of depolarization is heading perpendicular to the 0° "
    "(lead I) axis",
)
_SHADOW = Source(
    cite="J. Malmivuo and R. Plonsey, “Bioelectromagnetism”, chapter 15.1 (Limb leads)",
    url=_BOOK,
    quote="With these assumptions, the voltages measured by the three limb leads are proportional to the projections of the "
    "electric heart vector on the sides of the lead vector triangle",
)
_KIRCHHOFF = Source(
    cite="J. Malmivuo and R. Plonsey, “Bioelectromagnetism”, chapter 15.1, equation 15.2",
    url=_BOOK,
    quote="According to Kirchhoff's law these lead voltages have the following relationship: V I + V III = V II (15.2) hence "
    "only two of these three leads are independent.",
)
_READ = Source(
    cite="D. Novosel, G. Noll, T. F. Lüscher, “Corrected formula for the calculation of the electrical heart axis”, Croat Med J "
    "40 (1999) 77–79, abstract",
    url="https://pubmed.ncbi.nlm.nih.gov/9933900/",
    quote="formula that uses leads I and II: EA= Arctan ((2*II-I)/(Sqr(3)*I))",
)
_SWAPPED = Source(
    cite="Wikipedia, “Einthoven's triangle”, §Using Einthoven's triangle to identify lead misplacements",
    url=_TRIANGLE,
    quote="If the arm electrodes are reversed, lead I changes polarity, causing lead II and lead III to switch.",
)
_ANGLES = Source(
    cite="Wikipedia, “Einthoven's triangle”, §Lead placements",
    url=_TRIANGLE,
    quote="This results in a 0-degree angle of orientation. … This results in a +60 degree angle of orientation. … This results "
    "in a +120 degree angle of orientation.",
)
_LASTS = Source(
    cite="Wikipedia, “QRS complex”",
    url="https://en.wikipedia.org/wiki/QRS_complex",
    quote="In adults, the QRS complex normally lasts 80 to 100 ms",
)


def _cos(degrees: float) -> float:
    return math.cos(math.radians(degrees))


def _read(one: float, two: float) -> float:
    """Novosel's formula, on the side of the circle where the lead I has its sign."""
    read = math.degrees(math.atan((2 * two - one) / (math.sqrt(3) * one)))
    return read if one > 0 else read + 180


def _figures(axis_deg: float, cables: engine.Cables = "right") -> engine.Figures:
    return engine.figures(engine.Setup(axis_deg, cables))


CASES: tuple[Case, ...] = (
    Case(
        key="along",
        unit="",
        expected=lambda: 1.0,
        measured=lambda: _figures(60.0).shares[1],
        tolerance=1e-9,
        sources=(_LIMBS, _SHADOW),
        setting={"axis_deg": 60.0, "cables": "right"},
    ),
    Case(
        key="across",
        unit="",
        expected=lambda: 0.0,
        measured=lambda: _figures(90.0).shares[0],
        # Compared as such: up and down cancel to the last bits.
        tolerance=1e-9,
        sources=(_LIMBS,),
        setting={"axis_deg": 90.0, "cables": "right"},
    ),
    Case(
        key="sum",
        unit="",
        # The shadows on the leads I (0°) and III (120°), added.
        expected=lambda: _cos(20.0 - 0.0) + _cos(20.0 - 120.0),
        measured=lambda: _figures(20.0).shares[1],
        tolerance=1e-9,
        sources=(_KIRCHHOFF, _ANGLES),
        setting={"axis_deg": 20.0, "cables": "right"},
    ),
    Case(
        key="read",
        unit="°",
        # The shadows on the leads I (0°) and II (60°) into the formula.
        expected=lambda: _read(_cos(-25.0 - 0.0), _cos(-25.0 - 60.0)),
        measured=lambda: _figures(-25.0).read_deg,
        tolerance=1e-9,
        sources=(_READ, _ANGLES),
        setting={"axis_deg": -25.0, "cables": "right"},
    ),
    Case(
        key="swapped",
        unit="°",
        # Lead I with its sign turned, and what is lead III in the place of II.
        expected=lambda: _read(-_cos(60.0 - 0.0), _cos(60.0 - 120.0)),
        measured=lambda: _figures(60.0, "arms").read_deg,
        tolerance=1e-9,
        sources=(_SWAPPED, _READ),
        setting={"axis_deg": 60.0, "cables": "arms"},
        derived=True,
    ),
    Case(
        key="lasts",
        unit="ms",
        # The middle of 80 to 100 ms; the tolerance is the way to either end.
        expected=lambda: 90.0,
        measured=lambda: float(_figures(60.0).spike_ms),
        tolerance=10 / 90,
        sources=(_LASTS,),
        setting={"axis_deg": 60.0, "cables": "right"},
    ),
)
