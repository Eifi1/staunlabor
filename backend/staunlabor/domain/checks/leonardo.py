"""Leonardo's bridge, checked: the force on the middle crossbar against
Aummonier et al.'s recurrence for the flat bridge, an odd and an even number of
crossbars; what the far bank takes against the law of the lever; and the span
and the height of a school kit's bridge against the kit's own figures.

What is measured is what the page shows: the engine's ``forces`` and
``geometry`` for the bridge the case sets. The expected values are worked here
from the sources' formulas: the recurrence's ``F·(N + 1)/4`` and ``F·N/4``, the
lever's ``a/b``, the kit's printed centimetres.
"""

from __future__ import annotations

from dataclasses import asdict, replace

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.checks._hand import G
from staunlabor.domain.experiments import leonardo_bridge as engine

_PAPER = (
    "J. Aummonier, J.-E. Windeck, T. Burkhard, B. Levêque, C. J. Combescure, “A recurrence formula in reciprocal "
    "frame structures: the Da Vinci bridge”, C. R. Mécanique 353 (2025), 543–554"
)
_PAPER_URL = "https://doi.org/10.5802/crmeca.294"

_ODD = Source(
    cite=f"{_PAPER}, §2.3.2, Table 2",
    url=_PAPER_URL,
    quote="In odd cases, the load is applied as a point load to the center of the central transversal beam. … "
    "Altogether, these results yield the following recurrence formulae also referenced in Table 2: "
    "A_N = B_N = F (N − 1)/8, C_N = F (N + 1)/4.",
)
_EVEN = Source(
    cite=f"{_PAPER}, §2.3.1, Table 1",
    url=_PAPER_URL,
    quote="In the even case, the load is evenly split in two and applied symmetrically to the center of the two "
    "transversal central beams. … Together with the initialization, these results yield the following recurrence "
    "formulae, also presented in Table 1: A_N = FN/8 and B_N = FN/4.",
)
_FLAT = Source(
    cite=f"{_PAPER}, §2.1 Model and hypothesis",
    url=_PAPER_URL,
    quote="The influence of the thickness of the beams on the out-of-plane orientation of the beams is neglected, "
    "along with its influence on the orientation of the reaction forces. As such, the reaction forces are supposed "
    "to all be aligned with the direction z. … Finally, the transversal beams are supposed to be crossing the "
    "longitudinal beams at their centers.",
)
_LEVER = Source(
    cite="Wikipedia, “Lever”, §Law of the lever",
    url="https://en.wikipedia.org/wiki/Lever#Law_of_the_lever",
    quote="If a and b are distances from the fulcrum to points A and B and the force F_A applied to A is the input "
    "and the force F_B applied at B is the output, the ratio of the velocities of points A and B is given by a/b, "
    "so the ratio of the output force to the input force, or mechanical advantage, is given by: "
    "MA = F_B/F_A = a/b.",
)
_KIT = Source(
    cite="Winkler Schulbedarf, Leonardo-Bogenbrücke, Werkpackung Nr. 102396, Bauanleitung, S. 1",
    url="https://www.winklerschulbedarf.com/Documents/Anleitungen_Werkpackungen/PDF_Ger/102396.pdf",
    quote="Materialliste: 11 Lindenholzleisten 240 x 15 x 10 mm 5 Buchenrundstäbe Ø 6 x 160 mm 5 Fichtenleisten "
    "160 x 15 x 5 mm … Das vorliegende Modell entsteht mit wenig Aufwand aus 10 Lindenholzleisten und 5 Querstäben "
    "und hat eine Spannweite von ca. 60 cm bei einer Bogenhöhe von ca. 15 cm. … Lege zwei Längsleisten (L1) parallel "
    "nebeneinander und in der Mitte darüber eine Querleiste (Q1). … Hebe die zwei Längsleisten (L1) an und schiebe "
    "am Ende eine Querleiste (Q2) darunter.",
)

#: Aummonier et al.'s bridge is flat: the engine's, of sticks 4 m long and
#: 5 mm thick, bends by 0.57° a crossbar. Weightless sticks, as theirs, and a
#: load of 100 kg on the middle.
_FLAT_BRIDGE = engine.Bridge(
    crossbars=3, length_m=4.0, thickness_m=0.005, wood_kg_m3=0.0, walker_kg=100.0, walker_at=0.0
)
#: The page's bridge, weightless, the walker halfway to the right bank.
_LEVER_BRIDGE = engine.Bridge(wood_kg_m3=0.0, walker_at=0.5)
#: The kit: ten long boards and five crossbars; the long boards 240 mm, 10 mm
#: thick, the crossbars 5 mm: their middles 7.5 mm apart where they touch, as
#: round sticks 7.5 mm thick. Nobody on it.
_KIT_BRIDGE = engine.Bridge(crossbars=5, length_m=0.24, thickness_m=0.0075, walker_kg=0.0)


def _middle_force(b: engine.Bridge, crossbar: int) -> float:
    """What the engine shows where ``crossbar`` lies on its own pair's middle:
    per crossing of one stick, as the paper counts its contacts."""
    for i, c in enumerate(engine.contacts(b.crossbars)):
        if c.crossbar == crossbar and c.middle:
            return engine.forces(b).normal_n[i]
    raise ValueError(f"no crossbar {crossbar}")


def _lever_hand(b: engine.Bridge) -> float:
    """``F_B = F_A·a/b`` about the left bank's contact: the walker's weight at
    ``a`` from it, the right bank's push at ``b``, the span."""
    g = engine.geometry(b)
    left, right = g.contacts_x_m[0], g.contacts_x_m[-1]
    return b.walker_kg * G * (g.walker_x_m - left) / (right - left)


def _setting(b: engine.Bridge) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the whole bridge and the walker."""
    return asdict(b)


CASES: tuple[Case, ...] = (
    Case(
        key="odd",
        unit="N",
        # ``C_N = F·(N + 1)/4``: N = 3 crossbars, F the load on the middle one.
        expected=lambda: _FLAT_BRIDGE.walker_kg * G * (_FLAT_BRIDGE.crossbars + 1) / 4,
        measured=lambda: _middle_force(_FLAT_BRIDGE, 2),
        # The bend: 1.0 · 10⁻⁵ here, the friction it asks turning the forces.
        tolerance=1e-4,
        sources=(_ODD, _FLAT),
        setting=_setting(_FLAT_BRIDGE),
    ),
    Case(
        key="even",
        unit="N",
        # ``B_N = F·N/4``: N = 4, F shared by the two middle crossbars.
        expected=lambda: _FLAT_BRIDGE.walker_kg * G * 4 / 4,
        measured=lambda: _middle_force(replace(_FLAT_BRIDGE, crossbars=4), 2),
        # The bend: 3.0 · 10⁻⁵ here.
        tolerance=1e-4,
        sources=(_EVEN, _FLAT),
        setting=_setting(replace(_FLAT_BRIDGE, crossbars=4)),
    ),
    Case(
        key="lever",
        unit="N",
        expected=lambda: _lever_hand(_LEVER_BRIDGE),
        measured=lambda: engine.forces(_LEVER_BRIDGE).right_push_n,
        # One linear solve: rounding only.
        tolerance=1e-9,
        sources=(_LEVER,),
        setting=_setting(_LEVER_BRIDGE),
    ),
    Case(
        key="kit_span",
        unit="m",
        expected=lambda: 0.60,
        measured=lambda: engine.geometry(_KIT_BRIDGE).span_m,
        # The kit's «ca.», and its boards taken as round sticks.
        tolerance=0.05,
        sources=(_KIT,),
        derived=True,
        setting=_setting(_KIT_BRIDGE),
    ),
    Case(
        key="kit_height",
        unit="m",
        expected=lambda: 0.15,
        measured=lambda: engine.geometry(_KIT_BRIDGE).height_m,
        tolerance=0.05,
        sources=(_KIT,),
        derived=True,
        setting=_setting(_KIT_BRIDGE),
    ),
)
