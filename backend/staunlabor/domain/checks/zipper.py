"""The zip, checked: the teeth's pitch against the ten to an inch of Wikipedia's "Zipper"; what a brass chain must hold across and how hard a
coil's slider may run, against the table of the US government's purchase description A-A-55634. Three cases are derived: the widest bend that
lets a tooth through, from the length of an arc; what closing takes against a pull across, and what that pull drives the slider open with, from
the balance on a wedge's faces with friction.

Read on 2026-12-28: Wikipedia's "Zipper", "Wedge", "Inclined plane" and "Circular arc" in part; Sundback's patents 1,060,378 and 1,219,881 in
Google's reading of the scans; A-A-55634 (1998), the definitions and Table V. **Not read:** ASTM D2061 and D2062, the tests behind the table (sold
only), so the page does not say how wide a piece of chain is pulled.

The expected values are the sources' numbers or worked by hand from them, never the engine's closed forms.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import zip_fastener as engine

_TABLE_URL = "https://cdn.shopify.com/s/files/1/0532/1883/6666/files/A-A-55634_Spec_Sheet.pdf"
_TABLE_CITE = "US General Services Administration, Commercial Item Description A-A-55634, “Zippers (Fasteners, Slide Interlocking)” (1998), Table V, a dealer's copy"
_INCLINE = "https://en.wikipedia.org/wiki/Inclined_plane"

_PITCH = Source(
    cite="Wikipedia, “Zipper”, §History",
    url="https://en.wikipedia.org/wiki/Zipper",
    quote="Sundbäck increased the number of fastening elements from four per inch (about one every 6.4 mm) to ten or eleven (around every 2.5 mm)",
)
_HOLDS = Source(
    cite=f"{_TABLE_CITE}, A",
    url=_TABLE_URL,
    quote="Fastener Sizes … 1-2, 3-4, 5-7, 8, 9, 10 … Strength Tests:(lbs. min.) A. Crosswise Breaking Strength of Chain: Individual Element "
    "Fasteners, (IEF) Brass, Nickel 60 70 130 190 200 225",
)
_RUNS = Source(
    cite=f"{_TABLE_CITE}, F",
    url=_TABLE_URL,
    quote="F.Operating Force Tests: (Maximum in Pounds) Slider on Chain … CEF 2.0 2.0 2.0 2.5 2.5 3.5",
)
_POUND = Source(
    cite="Wikipedia, “Pound (force)”, §Product of avoirdupois pound and standard gravity",
    url="https://en.wikipedia.org/wiki/Pound_(force)",
    quote="1 lbf = 1 lb × 0.45359237 kg/lb × gn = 0.45359237 kg × 9.80665 m/s² = 4.4482216152605 N.",
)
_ARC = Source(
    cite="Wikipedia, “Circular arc”, §Length",
    url="https://en.wikipedia.org/wiki/Circular_arc",
    quote="The length (more precisely, arc length) of an arc of a circle with radius r and subtending an angle θ (measured in radians) with the "
    "circle center — i.e., the central angle — is L = θ r.",
)
_MEMBER = Source(
    cite="G. Sundback, “Separable Fastener”, US patent 1,219,881 (1917), claim 1",
    url="https://patents.google.com/patent/US1219881A/en",
    quote="interlocking members secured at one end thereto in staggered relation, each member having at the free end a rounded recess on one side "
    "and a corresponding projection on the opposite side",
)
_WEDGE = Source(
    cite="Wikipedia, “Wedge”, introduction",
    url="https://en.wikipedia.org/wiki/Wedge",
    quote="For a wedge, this is given by 1/tanα, where α is the tip angle.",
)
_ANGLE = Source(
    cite="Wikipedia, “Inclined plane”, §Terminology",
    url=_INCLINE,
    quote="is the maximum angle at which a load can rest motionless on an inclined plane due to friction without sliding down. This angle is equal "
    "to the arctangent of the coefficient of static friction μs between the surfaces.",
)
_APART = Source(
    cite="G. Sundback, “Separable Fastener”, US patent 1,060,378 (1913)",
    url="https://patents.google.com/patent/US1060378A/en",
    quote="The operation of unlocking is effected by pulling the upper ends of the chains apart, causing the slider to slide down on the chains "
    "simultaneously",
)

#: A pound-force, N, worked out again; the pull across, N, the slider's angle and the friction coefficient of the page.
_LBF = 0.45359237 * 9.80665
_SIDE = 20.0
_ANGLE_DEG = 25.0
_MU = 0.2


def _widest_by_hand() -> float:
    """Two neighbours 2.54 mm apart on the tape stand at the angle ``θ = 2.54/R``. At the knobs, 3 mm further out, the arc is ``θ·(R + 3)``, and it
    must hold two thicknesses of 1.2 mm and a knob of 0.5 mm: 2.9 mm. The difference of the two arcs, 3·θ, gives θ, and θ gives R."""
    theta = (2 * 1.2 + 0.5 - 2.54) / 3.0
    return 2.54 / theta


def _along_n(friction: float) -> float:
    """The force along the zip on both walls: each presses with ``N``, whose part across less friction's is the pull; ``friction`` is negative
    where the slider runs open and friction holds it back."""
    a = math.radians(_ANGLE_DEG)
    press = _SIDE / (math.cos(a) - friction * math.sin(a))
    return 2 * press * (math.sin(a) + friction * math.cos(a))


def _setting(**values: float | str) -> dict[str, float | str]:
    """What "Set it up" sets: the page's start, and what the case changes."""
    out: dict[str, float | str] = {
        "bend_mm": 8.0,
        "knob_mm": 0.5,
        "reach_mm": 3.0,
        "angle_deg": _ANGLE_DEG,
        "side_n": _SIDE,
        "closed_mm": 20.0,
        "size": "5",
        "kind": "brass",
        "missing": "none",
    }
    out.update(values)
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="pitch",
        unit="mm",
        expected=lambda: 25.4 / 10,
        # Two neighbours stand at the angle P/R: turned back into the tape between them.
        measured=lambda: math.radians(engine.figures(engine.Setup()).tilt_deg) * 8.0,
        tolerance=1e-9,
        sources=(_PITCH,),
        setting=_setting(),
    ),
    Case(
        key="holds",
        unit="N",
        # 130 lbf: 578.27 N.
        expected=lambda: 130 * _LBF,
        measured=lambda: engine.figures(engine.Setup()).holds_n,
        tolerance=1e-9,
        sources=(_HOLDS, _POUND),
        setting=_setting(),
    ),
    Case(
        key="runs",
        unit="N",
        # 2 lbf: 8.896 N.
        expected=lambda: 2 * _LBF,
        measured=lambda: engine.figures(engine.Setup(kind="coil")).runs_n,
        tolerance=1e-9,
        sources=(_RUNS, _POUND),
        setting=_setting(kind="coil"),
    ),
    Case(
        key="bend",
        unit="mm",
        # 0.36 mm over 3 mm: 0.12 rad; 2.54 mm / 0.12 = 21.17 mm.
        expected=_widest_by_hand,
        measured=lambda: engine.figures(engine.Setup()).widest_mm,
        tolerance=1e-9,
        sources=(_ARC, _MEMBER),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="close",
        unit="N",
        expected=lambda: _along_n(_MU),
        measured=lambda: engine.figures(engine.Setup()).close_n,
        tolerance=1e-9,
        sources=(_WEDGE, _ANGLE),
        derived=True,
        setting=_setting(),
    ),
    Case(
        key="drift",
        unit="N",
        expected=lambda: _along_n(-_MU),
        measured=lambda: engine.figures(engine.Setup()).drift_n,
        tolerance=1e-9,
        sources=(_APART, _WEDGE, _ANGLE),
        derived=True,
        setting=_setting(),
    ),
)
