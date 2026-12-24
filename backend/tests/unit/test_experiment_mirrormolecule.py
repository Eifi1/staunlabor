"""Caraway and mint, mirrored (``mirror_molecules.py``): the corners, the twelve grips, what
fits and how far apart, the hand against the rule of Cahn, Ingold and Prelog and against
PubChem's way of writing the molecules, the refusals, the checks, and every figure the page's
sentences state."""

from __future__ import annotations

import json
import math
import random
from itertools import product
from pathlib import Path

import pytest

from staunlabor.domain.checks.mirrormolecule import CASES
from staunlabor.domain.experiments import mirror_molecules as engine
from staunlabor.domain.experiments.mirror_molecules import CORNERS, GRIPS, MOLECULES, Setup, figures, tally

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
#: The least the mirror image is apart, in bond lengths.
LEAST = 2 / math.sqrt(3)


def _dot(a, b):
    return sum(x * y for x, y in zip(a, b, strict=True))


def _det(a, b, c):
    return a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])


def _clockwise(eye, a, b, c) -> bool:
    """Whether a → b → c runs clockwise for one who looks from ``eye`` at the middle."""
    # Looking along −eye: a turn is clockwise when it is left-handed about the way to the eye.
    normal = _det(eye, a, b) + _det(eye, b, c) + _det(eye, c, a)
    return normal < 0


def test_the_four_corners_are_a_regular_tetrahedron():
    for i, a in enumerate(CORNERS):
        assert math.hypot(*a) == pytest.approx(1)
        for b in CORNERS[:i]:
            assert math.degrees(math.acos(_dot(a, b))) == pytest.approx(109.4712206, abs=1e-6)


def test_the_twelve_grips_are_different_rotations_that_lay_the_tetrahedron_on_itself():
    seen = set()
    for grip in GRIPS:
        places = [engine.turned(p, *grip) for p in CORNERS]
        order = tuple(max(range(4), key=lambda j: _dot(p, CORNERS[j])) for p in places)
        for p, j in zip(places, order, strict=True):
            assert math.dist(p, CORNERS[j]) < 1e-9
        seen.add(order)
    assert len(GRIPS) == len(seen) == 12
    assert GRIPS[0] == (0, 0, 0)


def test_turning_is_a_rotation_and_keeps_the_hand():
    draw = random.Random(3)
    for _ in range(200):
        angles = (draw.uniform(-180, 180), draw.uniform(-90, 90), draw.uniform(-180, 180))
        axes = [engine.turned(axis, *angles) for axis in ((1, 0, 0), (0, 1, 0), (0, 0, 1))]
        assert _det(*axes) == pytest.approx(1)
        found = figures(Setup("carvone", "mirror", *angles))
        assert found.left_hand == pytest.approx(0.7698, abs=1e-4)
        assert found.right_hand == pytest.approx(-0.7698, abs=1e-4)


def test_the_mirror_image_of_four_different_neighbours_fits_with_two_at_most_and_never_closer():
    assert tally("carvone", "mirror") == tally("alanine", "mirror") == (6, 0, 6, 0, 0)
    draw = random.Random(19)
    apart = []
    for _ in range(20_000):
        found = figures(
            Setup("carvone", "mirror", draw.uniform(-180, 180), draw.uniform(-90, 90), draw.uniform(-180, 180))
        )
        assert found.fits <= 2
        apart.append(found.apart)
    assert min(apart) >= LEAST - 1e-12
    assert min(apart) == pytest.approx(1.15, abs=0.01)
    # The start is as near as it gets, with two in place.
    assert figures(Setup()).fitting == (True, True, False, False)
    assert figures(Setup()).apart == pytest.approx(LEAST)


def test_a_copy_fits_in_one_grip_of_twelve_and_glycines_image_too():
    assert tally("carvone", "copy") == (3, 8, 0, 0, 1)
    assert figures(Setup(right="copy")).apart == pytest.approx(0)
    assert tally("glycine", "mirror") == tally("glycine", "copy") == (2, 4, 5, 0, 1)
    assert figures(Setup("glycine", "mirror")).fits == 2
    laid = figures(Setup("glycine", "mirror", *GRIPS[10]))
    assert (laid.fits, laid.left_hand, laid.right_hand) == (4, None, None)
    assert laid.apart == pytest.approx(0, abs=1e-9)


def test_a_ball_counts_within_twenty_degrees():
    assert figures(Setup(right="copy", turn_deg=20)).fits == 4
    assert figures(Setup(right="copy", turn_deg=22)).fits == 1


def test_the_left_molecule_is_s_and_its_image_r_by_the_rule_of_cahn_ingold_and_prelog():
    for right, clockwise in (("copy", False), ("mirror", True)):
        by_rank = dict(zip(MOLECULES["carvone"], engine.image(right), strict=True))
        # The lowest rank points away from the eye.
        eye = tuple(-x for x in by_rank[4])
        assert _clockwise(eye, by_rank[1], by_rank[2], by_rank[3]) is clockwise
        value = engine.hand(MOLECULES["carvone"], engine.image(right))
        assert value is not None
        assert (value < 0) is clockwise


@pytest.mark.parametrize("molecule", ["carvone", "alanine"])
def test_the_left_molecule_is_pubchems(molecule):
    """PubChem writes (S)-carvone CC1=CC[C@@H](CC1=O)C(=C)C and L-alanine C[C@@H](C(=O)O)N: from the
    third in rank, hydrogen, the second and the first run clockwise (``@@``)."""
    places = dict(zip(MOLECULES[molecule], CORNERS, strict=True))
    assert _clockwise(places[3], places[4], places[2], places[1])


def test_refuses_what_the_page_cannot_set():
    for bad, words in (
        (Setup(molecule="menthol"), "the molecule is one of"),
        (Setup(right="left"), "mirror image or a copy"),
        (Setup(turn_deg=181), "at most 180"),
        (Setup(roll_deg=math.nan), "at most 180"),
        (Setup(tilt_deg=-91), "at most 90"),
    ):
        with pytest.raises(ValueError, match=words):
            figures(bad)


def test_the_checks_hold_and_can_be_set():
    assert [case.key for case in CASES] == ["angle", "grips", "glycine", "two", "apart", "hand"]
    assert [case.key for case in CASES if case.derived] == ["two", "apart", "hand"]
    for case in CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)
        figures(Setup(**case.setting))
    assert {case.key: round(case.expected(), 3) for case in CASES} == {
        "angle": 109.471,
        "grips": 12,
        "glycine": 4,
        "two": 2,
        "apart": 1.155,
        "hand": -0.77,
    }


#: Laska and Teubner, Chemical Senses 24, 161 (1999), doi 10.1093/chemse/24.2.161, abstract: "20 subjects were
#: repeatedly presented with 10 enantiomeric odor pairs … as a group, the subjects were only able to significantly
#: discriminate the optical isomers of alpha-pinene, carvone and limonene … ranging from subjects who were able to
#: significantly discriminate between 6 of the 10 odor pairs to subjects who failed to do so with 9 of the 10 tasks".
SUBJECTS, PAIRS, TOLD_APART, BEST_TOLD, WORST_FAILED = 20, 10, ("alpha-pinene", "carvone", "limonene"), 6, 9
#: Friedman and Miller, Science 172, 1044 (1971), doi 10.1126/science.172.3987.1044.
FRIEDMAN_MILLER = 1971
#: English Wikipedia, "Jacobus Henricus van 't Hoff": "In 1874, he accounted for …".
VAN_T_HOFF = 1874
#: English Wikipedia, "Homochirality": "19 of the 20 genetically-coded proteinogenic amino acids are left-handed,
#: with exception of the achiral glycine".
LEFT_HANDED, AMINO_ACIDS = 19, 20


def test_the_sentences_state_these_figures():
    words = json.loads((LOCALES / "en.json").read_text())["experiments"]["mirrormolecule"]
    nose = words["sweet"]["nose"]
    assert (SUBJECTS, PAIRS, len(TOLD_APART), PAIRS - WORST_FAILED) == (20, 10, 3, 1)
    for said in ("twenty people", "ten pairs", "three", "six", "a single one", str(FRIEDMAN_MILLER)):
        assert said in nose
    assert str(VAN_T_HOFF) in words["model"]["intro"]
    assert AMINO_ACIDS - LEFT_HANDED == 1
    assert "twenty amino acids" in words["sweet"]["body"]
    assert "nineteen are left-handed" in words["sweet"]["body"]
    assert "six of the twelve" in words["sweet"]["count"]
    assert "24" in words["model"]["orders"]
    assert "1.15" in words["computed"]["apart"]
    # A round 1.2 or 0.8 in one language and 1.15 in another would be two figures.
    decimal = {"de-CH": ".", "en": ".", "zh": ".", "es": ",", "fr": ",", "it": ",", "hu": ","}
    for language, point in decimal.items():
        here = json.loads((LOCALES / f"{language}.json").read_text())["experiments"]["mirrormolecule"]
        assert f"1{point}15" in here["computed"]["apart"], language
        for year, text in ((VAN_T_HOFF, here["model"]["intro"]), (FRIEDMAN_MILLER, here["sweet"]["nose"])):
            assert str(year) in text, language
        assert "24" in here["model"]["orders"], language


def test_alike_neighbours_are_paired_the_better_way():
    """Against every pairing by hand: glycine's two hydrogens may change places."""
    ranks = MOLECULES["glycine"]
    for right, grip in product(("mirror", "copy"), GRIPS):
        places = [engine.turned(p, *grip) for p in engine.image(right)]

        def ways(top: int, back: int, places=places) -> float:
            to = [top, 1, 2, back]
            return sum(math.dist(p, CORNERS[j]) ** 2 for p, j in zip(places, to, strict=True))

        assert ranks[0] == ranks[3]
        assert figures(Setup("glycine", right, *grip)).apart == pytest.approx(
            math.sqrt(min(ways(0, 3), ways(3, 0)) / 4)
        )
