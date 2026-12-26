"""The long spanner, checked: two bolts tightened by a published table and the share of their strength it uses; the stretch of the bolt, the load
that opens the joint and the torque that snaps the bolt derived.

Read on 2026-12-26: Pfeiffer Vacuum's vacuum handbook, table 3.10; the FVA Workbench's documentation on bolted joints (equation 230); R. T.
Barrett, *Fastener Design Manual* (NASA RP-1228, 1990); The Engineering ToolBox on metric bolts and on bolt stretching; English Wikipedia's "Bolted
joint" and "Screw".

The expected values are the sources' numbers and formulas worked by hand, never the engine's code; the thread's sizes are written out again.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bolt_preload as engine

_PFEIFFER = (
    "https://www.pfeiffer-vacuum.com/global/de/knowledge/vacuum-technology/mechanical-components-in-vacuum/connections"
)
_JOINT = "https://en.wikipedia.org/wiki/Bolted_joint"
_NASA = "https://ntrs.nasa.gov/citations/19900009424"
_BOLTS = "https://www.engineeringtoolbox.com/metric-bolts-minimum-ultimate-tensile-proof-loads-d_2026.html"
_SMALL = Source(
    cite="Pfeiffer Vacuum, Vakuumhandbuch, Tabelle 3.10: Anziehdrehmoment [Nm] and Vorspannkraft [kN], each for µ = 0.10, 0.12, 0.14",
    url=_PFEIFFER,
    quote="M8, 8.8 21.6 24.6 27.3 19.1 18.8 18.1",
)
_LARGE = Source(
    cite="Pfeiffer Vacuum, Vakuumhandbuch, Tabelle 3.10: Anziehdrehmoment [Nm] and Vorspannkraft [kN], each for µ = 0.10, 0.12, 0.14",
    url=_PFEIFFER,
    quote="M12, 8.8 73 84 93 44.1 43.0 41.9",
)
_NINETY = Source(
    cite="Pfeiffer Vacuum, Vakuumhandbuch, the note under Tabelle 3.10",
    url=_PFEIFFER,
    quote="mit Regelgewinde bei einer 90 %igen Ausnutzung der 0,2%-Dehngrenze",
)
_HOOKE = Source(
    cite="The Engineering ToolBox, “Bolt Stretching and Tensile Stress”: dl = F L / E A",
    url="https://www.engineeringtoolbox.com/bolt-stretching-d_1164.html",
    quote="Bolt stretching according Hook's Law can be calculated as",
)
_AREA = Source(
    cite="The Engineering ToolBox, “Metric Bolt Strength”: thread, pitch, nominal stress area (mm²)",
    url=_BOLTS,
    quote="M8 1.25 36.6",
)
_SEPARATION = Source(
    cite="Wikipedia, “Bolted joint”, section “Formulas”: F_ec = F_p / (1 − C), C = k_b / (k_b + k_c)",
    url=_JOINT,
    quote="Separation of the clamped parts occurs when the force at the clamped surfaces is zero",
)
_STIFF = Source(
    cite="R. T. Barrett, “Fastener Design Manual”, NASA Reference Publication 1228 (1990), section “Fatigue (Cyclic) Loading of Bolts”",
    url=_NASA,
    quote="(R = 5.0 for steel bolt and flanges)",
)
_BOTH = Source(
    cite="FVA Workbench documentation, “root bolt connection”, step R7, equation 230: pull and twist joined",
    url="https://doc.fva-service.de/90/en/root-bolt-connection.html",
    quote="The assembly preload permitted for the bolt selected is calculated as",
)
_CLASS = Source(
    cite="Wikipedia, “Screw”, section “Mechanical classifications”",
    url="https://en.wikipedia.org/wiki/Screw",
    quote="High-strength steel bolts have property class 8.8, which is 800\u00a0MPa ultimate strength and 0.8*800=640\u00a0MPa yield strength or above.",
)
_FACTOR = Source(
    cite="R. T. Barrett, “Fastener Design Manual”, NASA Reference Publication 1228 (1990), section “Alternative Torque Formula”",
    url=_NASA,
    quote="A popular formula for quick bolt torque calculations is T = KFd",
)

#: Written out again: an M8 thread's middle and stress diameters, mm, and tan(φ + ρ) at a friction of 0.12.
_MIDDLE, _CORE = 8 - 0.649519052838329 * 1.25, 8 - 0.9382 * 1.25
_RAMP, _ROUGH = 1.25 / (math.pi * _MIDDLE), 0.12 * 2 / math.sqrt(3)
_SLOPE = (_RAMP + _ROUGH) / (1 - _RAMP * _ROUGH)
#: Torque for each newton of clamping force, N·mm.
_ARM = _MIDDLE / 2 * _SLOPE + 0.625 * 0.12 * 8


def _setting(setup: engine.Setup) -> dict[str, float | str]:
    """What the page's "Set it up" sets."""
    return {
        "size": setup.size,
        "grade": setup.grade,
        "friction": setup.friction,
        "hand_n": setup.hand_n,
        "spanner_cm": setup.spanner_cm,
        "load_kn": setup.load_kn,
    }


def _snaps() -> float:
    """800 MPa of pull and twist together, back to the torque, N·m."""
    force = math.pi / 4 * _CORE**2 * 800 / math.sqrt(1 + 3 * (1.5 * _MIDDLE / _CORE * _SLOPE) ** 2)
    return force * _ARM / 1000


_PAGE = engine.Setup()
_BARE = engine.Setup(load_kn=0.0)
# 21.6 and 93 N·m.
_M8 = engine.Setup(friction=0.10, hand_n=135.0, spanner_cm=16.0, load_kn=0.0)
_M12 = engine.Setup(size=12, friction=0.14, hand_n=310.0, spanner_cm=30.0, load_kn=0.0)


CASES: tuple[Case, ...] = (
    Case(
        key="table",
        unit="kN",
        expected=lambda: 19.1,
        measured=lambda: engine.figures(_M8).clamp_kn,
        # The table reckons with the ring under a real head, a little wider than 1.25·d; the page gets 19.3.
        tolerance=0.015,
        sources=(_SMALL,),
        setting=_setting(_M8),
    ),
    Case(
        key="twelve",
        unit="kN",
        expected=lambda: 41.9,
        measured=lambda: engine.figures(_M12).clamp_kn,
        # The table's forces have three figures.
        tolerance=0.002,
        sources=(_LARGE,),
        setting=_setting(_M12),
    ),
    Case(
        key="ninety",
        unit="",
        expected=lambda: 0.90,
        measured=lambda: engine.figures(_M8).used,
        # As for the force itself, which the page has 1.2 % higher.
        tolerance=0.015,
        sources=(_NINETY,),
        setting=_setting(_M8),
    ),
    Case(
        key="stretch",
        unit="mm",
        expected=lambda: 1000 * 22.5 / _ARM * 40 / (210_000 * math.pi / 4 * _CORE**2),
        measured=lambda: engine.figures(_PAGE).stretch_mm,
        tolerance=1e-9,
        sources=(_HOOKE, _AREA, _FACTOR),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="opens",
        unit="kN",
        # C = 1/(1 + 5).
        expected=lambda: 22.5 / _ARM / (1 - 1 / 6),
        measured=lambda: engine.figures(_PAGE).open_kn,
        tolerance=1e-9,
        sources=(_SEPARATION, _STIFF, _FACTOR),
        derived=True,
        setting=_setting(_PAGE),
    ),
    Case(
        key="snaps",
        unit="N·m",
        expected=_snaps,
        measured=lambda: engine.figures(_BARE).snap_nm,
        tolerance=1e-9,
        sources=(_BOTH, _CLASS, _FACTOR),
        derived=True,
        setting=_setting(_BARE),
    ),
)
