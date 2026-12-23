"""Same formula, another shape against what its page states.

Every figure in the page's catalogue sentences is asserted here, most of them against the
English sentence itself: the molecules counted by building and without building, and against
the On-Line Encyclopedia's numbers; the known forty as all there are, each on squares of its
own; a name that no drawing changes; Cayley's and Henze and Blair's wrong numbers; Wiener's
two numbers against his own table, his formula's misses and the boiling points against NIST;
the rule of the marked atoms and bonds on every skeleton; the refusals; and the checks'
figures held to their words.
"""

from __future__ import annotations

import json
import math
import random
from pathlib import Path
from typing import Any

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import alkane_isomers as engine

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
WORDS: dict[str, Any] = json.loads((LOCALES / "en.json").read_text(encoding="utf-8"))["experiments"]
SAID = WORDS["isomers"]

#: OEIS A000602, its b-file: the alkanes of 1 to 30 carbon atoms, and of 60.
OEIS = (
    1, 1, 1, 2, 3, 5, 9, 18, 35, 75, 159, 355, 802, 1858, 4347, 10359, 24894, 60523, 148284, 366319, 910726, 2278658,
    5731580, 14490245, 36797588, 93839412, 240215803, 617105614, 1590507121, 4111846763,
)  # fmt: skip
OEIS_SIXTY = 22_158_734_535_770_411_074_184
#: OEIS A000628: seven carbon atoms with mirror images told apart.
SEVEN_WITH_MIRRORS = 11
#: Cayley's table of 1875 as Rains and Sloane print it, and Henze and Blair's of 1931 where it is wrong.
CAYLEY = {12: 357, 13: 799}
HENZE_BLAIR_19 = 147_284
#: The NIST Chemistry WebBook's mean boiling points, K, and what it gives either way.
NIST_K = {
    "n4": (273.0, 1.0), "2m3": (262.0, 2.0),
    "n5": (309.2, 0.2), "2m4": (301.1, 0.2), "22m3": (282.6, 0.5),
    "n6": (341.9, 0.3), "2m5": (334.0, 1.0), "3m5": (336.4, 0.4), "22m4": (322.9, 0.1), "23m4": (331.2, 0.2),
}  # fmt: skip
#: Wiener's Table II: how much smaller each molecule's w and p are than its straight chain's.
WIENER = {
    "2m3": (1, 1), "2m4": (2, 0), "22m3": (4, 2), "2m5": (3, 0), "3m5": (4, -1), "22m4": (7, 0), "23m4": (6, -1),
    "2m6": (4, 0), "3m6": (6, -1), "3e5": (8, -2), "22m5": (10, 0), "23m5": (10, -2), "24m5": (8, 0),
    "33m5": (12, -2), "223m4": (14, -2), "2m7": (5, 0), "3m7": (8, -1), "4m7": (9, -1), "3e6": (12, -2),
    "22m6": (13, 0), "23m6": (14, -2), "24m6": (13, -1), "25m6": (10, 0), "33m6": (17, -2), "34m6": (16, -3),
    "3e2m5": (17, -3), "3e3m5": (20, -4), "223m5": (21, -3), "224m5": (18, 0), "233m5": (22, -4),
    "234m5": (19, -3), "2233m4": (26, -4),
}  # fmt: skip
#: Research octane numbers in Wikipedia's "Octane rating", the table of examples.
OCTANE_NUMBERS = {"224m5": 100, "n8": -20}
SECONDS_A_YEAR = 365.25 * 24 * 3600


def skeleton(isomer: str) -> engine.Skeleton:
    return engine.laid(isomer).skeleton


def of(carbons: int) -> list[str]:
    return [isomer for isomer in engine.KNOWN if len(skeleton(isomer)) == carbons]


def holds(tree: engine.Skeleton) -> list[list[int]]:
    held: list[list[int]] = [[] for _ in tree]
    for atom, parent in enumerate(tree[1:], start=1):
        held[atom].append(parent)
        held[parent].append(atom)
    return held


def seen_from(held: list[list[int]], atom: int, above: int = -1) -> str:
    """What hangs on an atom, written as brackets: the test's own, apart from the engine's."""
    return "(" + "".join(sorted(seen_from(held, k, atom) for k in held[atom] if k != above)) + ")"


def redrawn(tree: engine.Skeleton, draw: random.Random) -> engine.Skeleton:
    """The same molecule, begun at another atom and joined in another order."""
    held, start = holds(tree), draw.randrange(len(tree))
    order, parents, rim = [start], [-1], [(k, start) for k in held[start]]
    while rim:
        atom, above = rim.pop(draw.randrange(len(rim)))
        parents.append(order.index(above))
        order.append(atom)
        rim += [(k, atom) for k in held[atom] if k != above]
    return tuple(parents)


def test_the_molecules_built_are_as_many_as_those_counted_and_as_the_encyclopedia_has():
    assert [len(engine.grown(n)) for n in range(1, 13)] == list(OEIS[:12])
    assert [engine.count(n) for n in range(1, 31)] == list(OEIS)
    assert engine.count(60) == OEIS_SIXTY
    said = SAID["computed"]["both"]
    assert "up to twelve carbon atoms, and up to thirty" in said and "A000602" in said


def test_the_page_states_the_counts():
    summary, many = WORDS["exhibits"]["isomers"]["summary"], SAID["sweet"]["many"]
    assert (OEIS[5], OEIS[9]) == (5, 75) and "in five ways, ten in 75, and thirty in more than four billion" in summary
    assert "75 ways, twenty in 366,319, thirty in 4,111,846,763" in many
    assert engine.count(30) > 4e9
    assert round(engine.count(30) / SECONDS_A_YEAR) == 130 and "would take 130 years" in many


def test_the_known_forty_are_all_there_are_each_atom_on_a_square_of_its_own():
    assert len(engine.KNOWN) == sum(OEIS[:8]) == 40
    for carbons in range(1, engine.MOST_CARBONS + 1):
        assert tuple(sorted(engine.code(skeleton(isomer)) for isomer in of(carbons))) == engine.grown(carbons)
    for isomer in engine.KNOWN:
        laid = engine.laid(isomer)
        assert len(set(laid.places)) == len(laid.skeleton)
        for atom, parent in enumerate(laid.skeleton[1:], start=1):
            assert math.dist(laid.places[atom], laid.places[parent]) == 1


def test_no_drawing_changes_a_molecules_name():
    draw = random.Random(108)
    for isomer in engine.KNOWN:
        for _ in range(20):
            assert engine.code(redrawn(skeleton(isomer), draw)) == engine.code(skeleton(isomer))
    assert engine.code(skeleton("2m3")) == "(()()())" and "is called (()()())" in SAID["computed"]["name"]


def test_the_three_drawings_are_two_molecules():
    # The page's own three (`isomers-views.tsx`, DRAWINGS).
    bent, other = (-1, 0, 1, 2, 3, 1), (-1, 0, 1, 2, 2, 1)
    assert engine.code(bent) == engine.code(skeleton("2m5"))
    assert engine.code(other) == engine.code(skeleton("23m4"))


def test_fourteen_places_for_a_sixth_atom_give_five_molecules():
    free = [(isomer, atom) for isomer in of(5) for atom, held in enumerate(holds(skeleton(isomer))) if len(held) < 4]
    more = {engine.code((*skeleton(isomer), atom)) for isomer, atom in free}
    assert (len(of(5)), len(free), len(more)) == (3, 14, 5)
    said = SAID["sweet"]["twice"]
    assert "the three molecules with five carbon atoms, 14 of these" in said and "only five different" in said


def test_cayley_and_henze_and_blair_miscounted():
    assert all(engine.count(n) != wrong for n, wrong in CAYLEY.items())
    said = SAID["sweet"]["twice"]
    assert f"{CAYLEY[12]} for {engine.count(12)} and {CAYLEY[13]} for {engine.count(13)}" in said and "1875" in said
    history = SAID["model"]["history"]
    assert f"{HENZE_BLAIR_19:,} for {engine.count(19):,}" in history
    assert f"in the end {engine.count(14)} of them" in history and "1931" in history


def test_wieners_two_numbers_are_those_of_his_table():
    for isomer, (paths, pairs) in WIENER.items():
        tree = skeleton(isomer)
        straight = tuple(range(-1, len(tree) - 1))
        assert engine.path_number(straight) - engine.path_number(tree) == paths, isomer
        assert engine.three_apart(straight) - engine.three_apart(tree) == pairs, isomer
    assert (engine.path_number(skeleton("2m3")), engine.path_number(skeleton("n4"))) == (9, 10)
    assert "3 · 1 + 3 · 2 = 9, for the straight chain, butane, 10" in SAID["model"]["paths"]


def test_wieners_formula_misses_by_half_a_degree_on_average():
    warm = [isomer for isomer, drop in engine.KNOWN.items() if drop is not None]
    missed = []
    for isomer in warm:
        estimate, boils = engine.estimate_c(skeleton(isomer)), engine.boils_c(isomer)
        assert estimate is not None and boils is not None
        missed.append(abs(estimate - boils))
    assert len(warm) == 37
    assert f"{sum(missed) / 37:.1f}" == "0.5" and f"{max(missed):.1f}" == "1.9"
    said = SAID["model"]["fitted"]
    assert "98 and 5.5 to the 37 alkanes of four to eight" in said and "0.5 °C on average, by 1.9 °C at most" in said


def test_the_boiling_points_are_nists_too():
    for isomer, (kelvin, either_way) in NIST_K.items():
        boils = engine.boils_c(isomer)
        assert boils is not None and boils == pytest.approx(kelvin - 273.15, abs=either_way + 0.05), isomer


def test_the_straight_chain_boils_highest_and_the_most_branched_pentane_is_a_gas():
    for carbons in range(4, 9):
        drops = {isomer: engine.KNOWN[isomer] for isomer in of(carbons)}
        assert all(drop is not None and drop > 0 for isomer, drop in drops.items() if isomer != f"n{carbons}")
    assert (engine.boils_c("n5"), engine.boils_c("22m3")) == (36.1, pytest.approx(9.5))
    said = SAID["sweet"]["shape"]
    assert "boils at 36.1 °C" in said and "2,2-dimethylpropane, at 9.5 °C: at 20 °C one is a liquid" in said


def test_the_octane_ratings_two_marks_have_one_formula():
    assert len(skeleton("224m5")) == len(skeleton("n8")) == 8
    said = SAID["sweet"]["shape"]
    assert f"2,2,4-trimethylpentane is the mark {OCTANE_NUMBERS['224m5']}" in said
    assert f"stands at −{-OCTANE_NUMBERS['n8']}" in said


def test_every_molecule_has_one_kind_of_atom_more_than_kinds_of_bond():
    for isomer in engine.KNOWN:
        tree = skeleton(isomer)
        held = holds(tree)
        atoms = {seen_from(held, atom) for atom in range(len(tree))}
        sides = [
            tuple(sorted((seen_from(held, atom, parent), seen_from(held, parent, atom))))
            for atom, parent in enumerate(tree[1:], start=1)
        ]
        same = sum(1 for a, b in set(sides) if a == b)
        assert len(atoms) - len(set(sides)) + same == 1, isomer
        if isomer == "n4":
            assert (len(atoms), len(set(sides)), same) == (2, 2, 1)
    assert "2 − 2 + 1 = 1 molecule" in SAID["computed"]["butane"]


def test_the_hydrogen_the_mirror_images_and_the_angle_in_space():
    for isomer in engine.KNOWN:
        carbons = len(skeleton(isomer))
        assert sum(4 - len(held) for held in holds(skeleton(isomer))) == 2 * carbons + 2
    assert "always C₆H₁₄: six carbon, fourteen hydrogen" in SAID["at"]["arms"]
    left_out = SAID["model"]["left_out"]
    assert f"seven carbon atoms would make {SEVEN_WITH_MIRRORS} molecules, not {engine.count(7)}" in left_out
    assert f"{math.degrees(math.acos(-1 / 3)):.1f}" == "109.5" and "about 109.5° apart" in left_out


def test_below_four_carbon_atoms_and_above_eight_nothing_is_said_of_boiling():
    assert engine.boils_c("n3") is None and engine.estimate_c(skeleton("n3")) is None
    assert engine.estimate_c(tuple(range(-1, 8))) is None


def test_what_is_no_molecule_is_refused():
    for tree, why in (((), "joined to none"), ((0,), "joined to none"), ((-1, 1), "earlier one")):
        with pytest.raises(ValueError, match=why):
            engine.code(tree)
    with pytest.raises(ValueError, match="4 arms"):
        engine.path_number((-1, 0, 0, 0, 0, 0))
    for carbons in (0, 13):
        with pytest.raises(ValueError, match="grown are"):
            engine.grown(carbons)
    for carbons in (0, 61):
        with pytest.raises(ValueError, match="counted are"):
            engine.count(carbons)
    for carbons in (3, 9):
        with pytest.raises(ValueError, match="4 to 8"):
            engine.Sheet(carbons)
    for build in (engine.laid, lambda name: engine.Sheet(6, name)):
        with pytest.raises(ValueError, match="no molecule is called"):
            build("5m5")


def test_the_page_begins_one_atom_short_of_six():
    sheet = engine.Sheet()
    assert (sheet.carbons, len(skeleton(sheet.isomer))) == (6, 5)
    assert "Five carbon atoms are there already, one is missing" in SAID["at"]["ask"]


def test_the_checks_say_what_they_find():
    found = {result.key: result for result in results("isomers")}
    words = WORDS["checks"]["cases"]["isomers"]
    assert set(found) == set(words) and all(result.deviation <= result.tolerance for result in found.values())
    assert "18 molecules" in words["octanes"]["title"] and found["octanes"].measured == 18
    assert "4,111,846,763" in words["thirty"]["title"] and found["thirty"].measured == 4_111_846_763
    assert "paths 9" in words["isobutane"]["title"] and found["isobutane"].measured == 9
    assert "six pairs" in words["pairs"]["title"] and found["pairs"].measured == 6
    for key in ("neopentane", "dimethylbutane"):
        assert f"boils at {found[key].expected:.2f} °C" in words[key]["title"]
        assert f"gives {found[key].measured:.2f} °C" in words[key]["why"]
