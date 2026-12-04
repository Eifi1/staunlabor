"""The mirror angle, checked: the images two hinged mirrors make at 90°, 60°,
45° and 30°, the rule's odd case at 72°, and where the image after two
reflections stands.

What is measured is what the page shows through its port
(``simulate/kaleidoscope.ts``): the engine's count of the block's images,
the copies of it less than half a turn past a mirror, one where two land on
each other; and the place round the hinge of one image. The expected values
come from the sources' rules, ``N = 360°/α − 1`` where ``360°/α`` is even,
``360°/α`` where it is odd and the block off the middle line, and two
reflections making a turn by twice the angle between the mirrors; never from
the engine's copies.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import kaleidoscope as engine

_OPENSTAX = Source(
    cite="Ling, Sanny & Moebs, University Physics Volume 3 (OpenStax, 2016), §2.1 “Images Formed by Plane Mirrors”",
    url="https://openstax.org/books/university-physics-volume-3/pages/2-1-images-formed-by-plane-mirrors",
    quote="Infinite reflections may terminate. For instance, two mirrors at right angles form three images, as "
    "shown in part (a) of Figure 2.4. Images 1 and 2 result from rays that reflect from only a single mirror, but "
    "image 1,2 is formed by rays that reflect from both mirrors.",
)
_COLORADO = Source(
    cite="University of Colorado Boulder, Physics Undergraduate Labs, demonstration 6A10.40 "
    "“Hinged Mirror, Multiple Images”",
    url="https://physicslabs.colorado.edu/demos/optics/geometrical-optics/reflection-from-flat-surfaces/"
    "hinged-mirror-multiple-images/",
    quote="Demonstrates how two hinged plane mirrors create multiple images through successive reflections. "
    "Students verify the relationship N = 360°/θ - 1 by counting images at various angles, and observe the "
    '"true mirror" effect at 90°. … Figure 2: Mirrors at a wider angle (~90°) produce fewer images — '
    "three are visible, consistent with N = 360°/90° - 1 = 3.",
)
_RULE = Source(
    cite="Vedantu, question and answer “Two plane mirrors are placed making an angle θ in between them”",
    url="https://www.vedantu.com/question-answer/two-plane-mirrors-are-placed-making-an-angle-class-10-physics-cbse-"
    "5f24cacaf9eceb7bbe8ca29f",
    quote="n = 360⁰/θ − 1, if the integer 360⁰/θ is even … n = 360⁰/θ − 1, if the target 360⁰/θ is an odd "
    "integer and lies on the angle bisector (symmetrically) and … n = 360⁰/θ, if 360⁰/θ is an odd integer and "
    "the point is not (asymmetrically) on the angle bisector.",
)
_TWICE = Source(
    cite="Wikipedia, “Dihedral group”, §Definition, Elements",
    url="https://en.wikipedia.org/wiki/Dihedral_group",
    quote="Reflecting in one axis of symmetry followed by reflecting in another axis of symmetry produces a "
    "rotation through twice the angle between the axes.",
)

#: The block's place for the counts: a third of the way from the first
#: mirror, off the middle line, where the rule's odd case needs it.
_SHARE = 1 / 3


def _block(angle_deg: float) -> float:
    return angle_deg * _SHARE


def _even(angle_deg: float) -> float:
    """``N = 360°/α − 1``: the sources' rule where ``360°/α`` is whole and even."""
    m = 360.0 / angle_deg
    assert m == round(m) and round(m) % 2 == 0, "the rule's even case"
    return m - 1


def _odd(angle_deg: float) -> float:
    """``n = 360°/θ`` for an odd whole ``360°/θ``, the block off the middle line."""
    m = 360.0 / angle_deg
    assert m == round(m) and round(m) % 2 == 1, "the rule's odd case"
    return m


def _count(angle_deg: float) -> float:
    return float(engine.count(angle_deg, _block(angle_deg)))


#: The turn case: the mirrors at 60°, the block 20° from the first.
_TURN_ANGLE_DEG = 60.0
_TURN_BLOCK_DEG = 20.0


def _turned_hand() -> float:
    """The light meets the first mirror, then the second: two reflections in
    lines through the hinge ``α`` apart, a turn by ``2α``, from ``θ`` to ``θ + 2α``."""
    return _TURN_BLOCK_DEG + 2 * _TURN_ANGLE_DEG


def _turned_traced() -> float:
    """The engine's image after two reflections, the last in the second mirror:
    seen past it, above ``α`` in the unfolded picture."""
    hinge = engine.Hinge(angle_deg=_TURN_ANGLE_DEG, block_deg=_TURN_BLOCK_DEG)
    (found,) = [i for i in engine.images(hinge) if i.reflections == 2 and all(w > _TURN_ANGLE_DEG for w in i.ways_deg)]
    return found.at_deg


def _setting(angle_deg: float, block_deg: float) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the mirrors' angle and the block's place."""
    return {"angle_deg": angle_deg, "block_deg": block_deg}


CASES: tuple[Case, ...] = (
    Case(
        key="right",
        unit="",
        expected=lambda: _even(90.0),
        measured=lambda: _count(90.0),
        tolerance=0.0,
        sources=(_OPENSTAX, _COLORADO),
        setting=_setting(90.0, _block(90.0)),
    ),
    Case(
        key="sixty",
        unit="",
        expected=lambda: _even(60.0),
        measured=lambda: _count(60.0),
        tolerance=0.0,
        sources=(_COLORADO,),
        setting=_setting(60.0, _block(60.0)),
    ),
    Case(
        key="eighth",
        unit="",
        expected=lambda: _even(45.0),
        measured=lambda: _count(45.0),
        tolerance=0.0,
        sources=(_RULE, _COLORADO),
        setting=_setting(45.0, _block(45.0)),
    ),
    Case(
        key="twelfth",
        unit="",
        expected=lambda: _even(30.0),
        measured=lambda: _count(30.0),
        tolerance=0.0,
        sources=(_RULE, _COLORADO),
        setting=_setting(30.0, _block(30.0)),
    ),
    Case(
        key="odd",
        unit="",
        expected=lambda: _odd(72.0),
        measured=lambda: _count(72.0),
        tolerance=0.0,
        sources=(_RULE,),
        setting=_setting(72.0, _block(72.0)),
    ),
    Case(
        key="turned",
        unit="°",
        expected=_turned_hand,
        measured=_turned_traced,
        # Sums of whole degrees: exact.
        tolerance=1e-12,
        sources=(_TWICE,),
        setting=_setting(_TURN_ANGLE_DEG, _TURN_BLOCK_DEG),
    ),
)
