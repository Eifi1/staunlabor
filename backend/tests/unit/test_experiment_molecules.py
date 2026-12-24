"""Why water is bent against what its page states.

Every figure in the page's catalogue sentences is asserted here, most of them against the
English sentence itself: the resting shapes of two to six equal pairs and their energies;
water at 104.4° with the chosen push and straight without its lone pairs; ammonia's 106.7°;
the pushes that hydrogen sulphide and nitrogen trifluoride would need; the wide angle of
sulphur tetrafluoride and xenon tetrafluoride's square, which the model gets wrong; the
same with a steeper law; the bonds' moment out of water's; that no random throw finds a
deeper valley than the engine's; the shapes by name; the refusals; and the checks' figures
held to their words.
"""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import electron_repulsion as engine
from staunlabor.domain.experiments import molecules_look

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).parents[3] / "frontend/src/shared/i18n/locales"
WORDS: dict[str, Any] = json.loads((LOCALES / "en.json").read_text(encoding="utf-8"))["experiments"]
SAID = WORDS["molecules"]

#: Wikipedia, "Thomson problem": the least energies of 2 to 6 points.
THOMSON = {2: 0.5, 3: 1.732050808, 4: 3.674234614, 5: 6.474691495, 6: 9.985281374}
#: NIST's CCCBDB: sulphur tetrafluoride's angle between its two equatorial bonds.
SF4_WIDE = 101.55


def shape_of(bonds: int, lone: int, push: float = engine.PAGE_PUSH) -> str:
    return engine.shape(engine.deepest(engine.Shell(bonds, lone, push)), bonds)


def test_equal_pairs_come_to_rest_in_thomsons_shapes_with_his_problems_energies():
    shapes = ["line", "triangle", "tetrahedron", "bipyramid", "octahedron"]
    for (pairs, least), named in zip(THOMSON.items(), shapes, strict=True):
        shell = engine.Shell(pairs, 0)
        look = molecules_look(shell, engine.deepest(shell))
        assert look.energy == pytest.approx(least, abs=1e-9) and look.shape == named and not look.deeper
        assert look.one_sided == pytest.approx(0, abs=1e-6)
    said = SAID["model"]["thomson"]
    assert "Two points go into a line, three into a triangle, four into a tetrahedron, five into a double" in said
    assert "six into an octahedron" in said and "1904" in said


def test_water_is_bent_by_its_lone_pairs_and_straight_without_them():
    water = engine.Shell()
    assert (water.bonds, water.lone, water.push) == (2, 2, engine.PAGE_PUSH)
    assert f"{engine.angle_deg(water):.1f}" == "104.4"
    assert shape_of(2, 2) == "bent" and shape_of(2, 0) == "line"
    # Bent with equal pushes, too: what makes the bend is that there are four pairs.
    assert f"{engine.angle_deg(engine.Shell(2, 2, 1.0)):.1f}" == "109.5"
    said = SAID["sweet"]["push"]
    assert "it would be 109.5°, measured are 104.5°" in said and "push of 1.25" in said and engine.PAGE_PUSH == 1.25
    assert f"{engine.MEASURED[2, 2][0].angle_deg:.1f}" == "104.5"


def test_the_push_chosen_for_water_gives_ammonia_as_measured():
    ammonia = engine.angle_deg(engine.Shell(3, 1))
    assert f"{ammonia:.1f}" == f"{engine.MEASURED[3, 1][0].angle_deg:.1f}" == "106.7"
    assert "comes to 106.7°, as much as measured" in SAID["sweet"]["push"]


def test_no_push_is_right_for_all():
    (_, sulphide), (_, fluoride) = engine.MEASURED[2, 2], engine.MEASURED[3, 1]
    assert (sulphide.formula, fluoride.formula) == ("H₂S", "NF₃")
    said = SAID["sweet"]["rule"]
    assert f"{sulphide.angle_deg:.1f}" == "92.1" and "only 92.1°" in said
    assert f"{engine.push_for(2, 2, sulphide.angle_deg):.1f}" == "2.3" and "a push of 2.3" in said
    assert f"{engine.push_for(3, 1, fluoride.angle_deg):.1f}" == "1.7" and "would need 1.7" in said
    # With water's push the model misses nitrogen trifluoride by 4 %.
    miss = engine.angle_deg(engine.Shell(3, 1)) / fluoride.angle_deg - 1
    assert f"{100 * miss:.0f} %" == "4 %" and "4 % off" in WORDS["checks"]["cases"]["molecules"]["ammonia"]["why"]


def test_five_and_six_pairs_come_out_worse():
    said = SAID["model"]["many"]
    four = engine.deepest(engine.Shell(4, 1))
    angles = engine.bond_angles(four, 4)
    assert engine.shape(four, 4) == "seesaw" == engine.MEASURED[4, 1][0].shape
    assert f"{angles[0]:.1f}° instead of {engine.MEASURED[4, 1][0].angle_deg:.1f}°" == "87.3° instead of 87.8°"
    assert "87.3° instead of 87.8°" in said
    assert f"{angles[4]:.1f}° instead of {SF4_WIDE + 1e-9:.1f}°" == "123.6° instead of 101.6°"
    assert "123.6° instead of 101.6°" in said and "22° off" in WORDS["checks"]["cases"]["molecules"]["seesaw"]["why"]
    assert round(angles[4] - SF4_WIDE) == 22
    # Xenon tetrafluoride: the lone pairs side by side in the model, opposite in the flat square.
    deep = engine.deepest(engine.Shell(4, 2))
    assert math.degrees(math.acos(sum(a * b for a, b in zip(deep[4], deep[5], strict=True)))) < 100
    assert engine.shape(deep, 4) == "seesaw" and engine.MEASURED[4, 2][0].shape == "square"


def test_every_other_shape_with_an_example_is_the_measured_one():
    wrong = {pairs for pairs, found in engine.MEASURED.items() if any(m.shape != shape_of(*pairs) for m in found)}
    assert wrong == {(4, 2)}


def test_a_steeper_law_changes_little_for_ammonia():
    push = engine.push_for(2, 2, 104.48, law=6)
    ammonia = engine.angle_deg(engine.Shell(3, 1, push), law=6)
    said = SAID["computed"]["law"]
    assert f"{push:.2f}" == "1.46" and "a push of 1.46" in said
    assert f"{ammonia:.1f}" == "106.8" and "106.8°" in said


def test_waters_moment_makes_1_52_debye_a_bond():
    half = math.radians(engine.MEASURED[2, 2][0].angle_deg / 2)
    said = SAID["model"]["dipole"]
    assert f"{engine.WATER_DIPOLE_D:.2f}" == "1.86" and "p = 1.86 D and θ = 104.5°" in said
    assert f"{engine.WATER_DIPOLE_D / (2 * math.cos(half)):.2f}" == "1.52" and "1.52 D for each" in said
    assert 2 * math.cos(math.radians(90)) == pytest.approx(0, abs=1e-15)


def test_two_lone_pairs_push_hardest_then_one_and_a_bond_then_two_bonds():
    weights = engine.weights(engine.Shell(2, 2))
    assert weights == [1.0, 1.0, 1.25, 1.25]
    assert weights[2] * weights[3] > weights[0] * weights[2] > weights[0] * weights[1] == 1


def test_no_throw_finds_a_deeper_valley_than_the_engines():
    several = 0
    for bonds in range(2, 7):
        for lone in range(min(3, 6 - bonds) + 1):
            shell = engine.Shell(bonds, lone)
            weights = engine.weights(shell)
            least = engine.energy(engine.deepest(shell), weights)
            ends = {
                round(engine.energy(engine.settle(engine.thrown(bonds + lone, s), weights)[0], weights), 6)
                for s in range(1, 11)
            }
            assert min(ends) >= least - 1e-6
            several += len(ends) > 1
            if bonds + lone <= 4:
                assert len(ends) == 1
    assert several >= 5 and "often several valleys" in SAID["computed"]["valleys"]


def test_every_shape_has_a_name_and_a_push_that_makes_it():
    met = {
        engine.shape(places, bonds)
        for bonds in range(2, 7)
        for lone in range(min(3, 6 - bonds) + 1)
        for push in (1.0, 1.25, 2.0)
        for _, places in engine.valleys(engine.Shell(bonds, lone, push))
    }
    assert met == set(SAID["play"]["shape"])


def test_a_step_is_a_tenth_of_the_push_and_never_a_leap():
    assert engine.STEP == 0.1 and "here 0.1" in SAID["symbols"]["h"]
    # Two pairs almost in one place are thrown apart, but not across the ball.
    a = (1.0, 0.0, 0.0)
    b = (math.cos(0.01), math.sin(0.01), 0.0)
    (p, q), hardest = engine.step([a, b], [1.0, 1.0])
    assert hardest > 1000 and math.dist(p, a) < 0.21 and math.dist(p, q) < 0.45


def test_refuses_what_the_shell_cannot_be():
    for bonds in (1, 7):
        with pytest.raises(ValueError, match="the bonds are"):
            engine.Shell(bonds, 0)
    for lone in (-1, 4):
        with pytest.raises(ValueError, match="the lone pairs are"):
            engine.Shell(2, lone)
    with pytest.raises(ValueError, match="at most 6 together"):
        engine.Shell(5, 2)
    for push in (0.9, 2.6, math.nan):
        with pytest.raises(ValueError, match="the push of a lone pair"):
            engine.Shell(2, 2, push)
    with pytest.raises(ValueError, match="the seed is"):
        engine.thrown(4, -1)
    with pytest.raises(ValueError, match="cannot be thrown"):
        engine.thrown(7, 1)
    with pytest.raises(ValueError, match="one place for every pair"):
        engine.look(engine.Shell(), engine.thrown(3, 1))
    with pytest.raises(ValueError, match="at most four pairs"):
        engine.push_for(4, 1, 88.0)
    with pytest.raises(ValueError, match="no push from"):
        engine.push_for(2, 2, 120.0)


def test_the_checks_hold_and_say_what_they_give():
    by_key = {r.key: r for r in results("molecules")}
    assert list(by_key) == ["tetra", "five", "water", "ammonia", "seesaw", "arrows"]
    assert all(r.deviation <= r.tolerance for r in by_key.values())
    said = WORDS["checks"]["cases"]["molecules"]
    for key, digits in (("water", "104.40"), ("ammonia", "106.69"), ("seesaw", "87.33")):
        assert f"{by_key[key].measured:.2f}" == digits and f"{digits}°" in said[key]["why"]
    assert f"{by_key['arrows'].expected:.4f}" == "1.2247" and f"{by_key['arrows'].measured:.2f}" == "1.23"
    # The five-pair energy as the tile's words and formula have it.
    assert 6 / math.sqrt(2) + 3 / math.sqrt(3) + 1 / 2 == pytest.approx(by_key["five"].expected, abs=1e-9)
