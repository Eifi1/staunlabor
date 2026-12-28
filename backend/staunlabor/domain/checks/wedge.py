"""The wedge that splits, checked: the force on a face without friction, against Wikipedia's length over width; the angle under which a wedge stays in
by itself, against an NPTEL lesson's ``2φ > α``; the push sideways, from the balance on both faces with Kováč's ``T = f·F₁`` (derived); the pull that
frees the wedge, from the lesson's reaction on one face, two wedges back to back (derived); the gap, from Wikipedia's ``v_B = v_A·tan α`` on both
sides (derived); and the share of the work that opens it, from what friction takes along the faces (derived).

Two sources contradict the lesson's inequality by a factor of two: the lesson's own next line (``α < tan⁻¹ µ``) and Wikipedia's "A wedge will bind when
the wedge included angle is less than the arctangent of the coefficient of friction". With friction on both faces, the reactions of a wedge left to
itself must be collinear, as the lesson says too, and each may lean by ``φ``: the full angle is ``2φ``. The page uses that.

No time loop: the page draws the browser port (``simulate/wedge.ts``), held to this engine by ``simulate/cases``. The expected values are worked from the
two components of each face's force, not from the engine's ``tan(α/2 + φ)``.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import wedge_split as engine

_WIKI = "https://en.wikipedia.org/wiki/Wedge"
_LESSON_URL = "https://archive.nptel.ac.in/content/storage2/courses/112105164/lec16.pdf"
_LESSON = "NPTEL, Mechanics, module III, lesson 16, “Friction in Wedges”"

_LENGTH = Source(
    cite="Wikipedia, “Wedge”, introduction",
    url=_WIKI,
    quote="The mechanical advantage of a wedge is given by the ratio of the length of its slope to its width.",
)
_LOCK = Source(
    cite=_LESSON,
    url=_LESSON_URL,
    quote="Now, for self-locking, this pullout force should be positive, i.e., P > 0. Hence, 2φ > α for self-locking.",
)
_PULLOUT = Source(
    cite=_LESSON,
    url=_LESSON_URL,
    quote="In order to calculate the force P required to pull out the wedge, consider the FBDs in Fig 1(c). From the FBD of the block "
    "ΣFy = 0 ⇒ R1 cos(φ − α) − W = 0 ⇒ R1 = W/cos(φ − α)",
)
_RUBS = Source(
    cite="J. Kováč, J. Krilek, M. Kučera, Š. Barcík, “The Impact of Design Parameters of a Horizontal Wood Splitter on Splitting Force”, "
    "Drvna industrija 65 (2014), 263–271, §2.1, equation (1), doi:10.5552/drind.2014.1335",
    url="https://hrcak.srce.hr/file/195178",
    quote="Forces F1 derive at the pressure of F acting on both sides of the wedge. When the wedge penetrates into the wood, it must overcome "
    "frictional force T, given by: T = f · F1 (1) where: f – the coefficient of friction between the tool and wood, F1 – the normal force "
    "acting on the front of the wedge, N.",
)
_SPEED = Source(
    cite="Wikipedia, “Wedge”, §Uses of a wedge",
    url=_WIKI,
    quote="v_B = v_A tan α",
)

#: The page's push and depth, and the cases' angles, halved, in radians.
_PUSH = 4000.0
_DEPTH = 40.0
_MU = 0.4
_TEN = math.radians(10.0)
_SLENDER = math.radians(7.5)
_MAUL = math.radians(17.5)


def _pressed(half: float) -> float:
    """The force on one face: both faces' upward parts, pressing and rubbing, carry the push."""
    return _PUSH / (2 * math.sin(half) + 2 * _MU * math.cos(half))


def _sideways(half: float) -> float:
    """One face's force across the crack: the pressing's part less the rubbing's."""
    return _pressed(half) * math.cos(half) - _MU * _pressed(half) * math.sin(half)


def _setting(angle_deg: float, friction: float) -> dict[str, float | str]:
    return {"angle_deg": angle_deg, "friction": friction, "push_n": _PUSH, "depth_mm": _DEPTH}


def _shown(angle_deg: float, friction: float) -> engine.WedgeFigures:
    return engine.figures(engine.Setup(angle_deg=angle_deg, friction=friction))


# Closed forms by another hand throughout: only the last bits may differ.
CASES: tuple[Case, ...] = (
    Case(
        key="length",
        unit="N",
        # A slope of 1 over a width of 2·sin 10° = 0.3473: 4000 N · 2.879 = 11,518 N.
        expected=lambda: _PUSH * 1.0 / (2 * math.sin(_TEN)),
        measured=lambda: _shown(20.0, 0.0).normal_n,
        tolerance=1e-9,
        sources=(_LENGTH,),
        setting=_setting(20.0, 0.0),
    ),
    Case(
        key="sticks",
        unit="°",
        # 2 · arctan 0.6 = 61.93°.
        expected=lambda: 2 * math.atan(0.6) * 180 / math.pi,
        measured=lambda: _shown(15.0, 0.6).stick_deg,
        tolerance=1e-9,
        sources=(_LOCK,),
        setting=_setting(15.0, 0.6),
    ),
    Case(
        key="balance",
        unit="N",
        # 4000/(2·(0.1736 + 0.3939)) = 3524 N on a face; of it 3524·(0.9848 − 0.0695) = 3225 N sideways.
        expected=lambda: _sideways(_TEN),
        measured=lambda: _shown(20.0, _MU).side_n,
        tolerance=1e-9,
        sources=(_RUBS,),
        derived=True,
        setting=_setting(20.0, _MU),
    ),
    Case(
        key="pull",
        unit="N",
        # W = 3564 N; R = W/cos(21.80° − 7.5°); two faces, each R·sin(14.30°): 1817 N.
        expected=lambda: (
            2 * _sideways(_SLENDER) / math.cos(math.atan(_MU) - _SLENDER) * math.sin(math.atan(_MU) - _SLENDER)
        ),
        measured=lambda: _shown(15.0, _MU).pull_n,
        tolerance=1e-9,
        sources=(_PULLOUT, _RUBS),
        derived=True,
        setting=_setting(15.0, _MU),
    ),
    Case(
        key="gap",
        unit="mm",
        # 40 mm · tan 17.5° to each side: 25.2 mm.
        expected=lambda: _DEPTH * math.tan(_MAUL) + _DEPTH * math.tan(_MAUL),
        measured=lambda: _shown(35.0, _MU).opening_mm,
        tolerance=1e-9,
        sources=(_SPEED,),
        derived=True,
        setting=_setting(35.0, _MU),
    ),
    Case(
        key="work",
        unit="",
        # A millimetre down is 1/cos 17.5° along each face: friction takes 2·0.4·N/(P·cos 17.5°) = 0.615, 0.385 is left.
        expected=lambda: 1 - 2 * _MU * _pressed(_MAUL) / (_PUSH * math.cos(_MAUL)),
        measured=lambda: _shown(35.0, _MU).opens,
        tolerance=1e-9,
        sources=(_RUBS,),
        derived=True,
        setting=_setting(35.0, _MU),
    ),
)
