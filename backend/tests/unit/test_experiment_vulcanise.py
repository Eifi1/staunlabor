"""Sulphur makes the tyre (``rubber_crosslinks.py``): the great piece and its loops against a random net really
thrown, Wood's count and measurement, the limit of stretch, the picture, and every figure the page's texts state."""

from __future__ import annotations

import math
import random
from dataclasses import replace
from itertools import pairwise

import pytest

from staunlabor.domain.checks.vulcanise import CASES
from staunlabor.domain.experiments.rubber_crosslinks import (
    BOX_H,
    BOX_W,
    CHAINS,
    DRAWN,
    LOAD_PA,
    MEASURED,
    Rubber,
    cluster,
    figures,
    loops,
    net,
    share,
)
from tests.unit.written_files import words_of

PAGE = Rubber()
SOFT = Rubber(14.0)
DENSE = Rubber(168.0)
#: What the texts take from sources: Wood's stiffness at the start of the net, MPa, and how much steeper his line is;
#: Goodyear's years; the cold in which raw rubber crystallises fastest (Wood and Bekkedahl 1946); hard rubber's sulphur, %.
AT_THE_START_MPA = 0.27
STEEPER = 0.067
YEARS = (1839, 1844)
COLDEST_C = 25
HARD_PERCENT = (30, 40)


def thrown(bridges: float, chains: int = 40_000) -> tuple[float, float]:
    """The great piece of ``chains`` chains with their bridges thrown at random: its share, and its loops a chain."""
    draw = random.Random(414)
    of = list(range(chains))

    def root(i: int) -> int:
        while of[i] != i:
            of[i] = of[of[i]]
            i = of[i]
        return i

    edges = [(draw.randrange(chains), draw.randrange(chains)) for _ in range(round(bridges * chains))]
    for i, j in edges:
        of[root(i)] = root(j)
    sizes: dict[int, int] = {}
    for i in range(chains):
        sizes[root(i)] = sizes.get(root(i), 0) + 1
    great = max(sizes, key=lambda i: sizes[i])
    inside = sum(1 for i, _ in edges if root(i) == great)
    return sizes[great] / chains, (inside - sizes[great] + 1) / chains


@pytest.mark.parametrize("bridges", [0.6, 1.0, 1.5, 3.0])
def test_a_net_really_thrown_has_the_share_and_the_loops_reckoned(bridges):
    got_share, got_loops = thrown(bridges)
    assert got_share == pytest.approx(share(bridges), abs=0.02)
    assert got_loops == pytest.approx(loops(bridges), abs=0.02)


def test_there_is_no_great_piece_up_to_half_a_bridge_and_it_grows_from_there():
    assert [share(b) for b in (0.0, 0.1, 0.5)] == [0.0, 0.0, 0.0]
    steps = [share(0.5 + k / 100) for k in range(1, 200)]
    assert steps[0] > 0
    assert steps == sorted(steps)
    for b in (0.501, 0.6, 1.0, 14.0, 200.0):
        assert share(b) == pytest.approx(1 - math.exp(-2 * b * share(b)), abs=1e-12)


def test_the_loops_never_shrink_and_join_woods_count_from_three_bridges_on():
    values = [loops(k / 20) for k in range(400)]
    assert values == sorted(values)
    for b in (3.0, 5.0, 33.5, 168.0):
        assert loops(b) == pytest.approx(b - 1, rel=0.002)
    # Almost one bridge a chain goes into the mere joining, never more than one.
    assert max(b - loops(b) for b in (0.5, 1.0, 3.0, 14.0, 200.0)) <= 1 + 1e-12


def test_raw_rubber_and_small_pieces_have_no_net():
    for rubber in (PAGE, Rubber(0.3), Rubber(0.5)):
        f = figures(rubber)
        assert (f.share, f.loops, f.closing, f.stiffness_pa, f.limit, f.stretch) == (0, 0, 0, 0, None, None)
    assert figures(PAGE).units is None
    assert figures(PAGE).sulphur_g == 0


def test_the_strip_balances_the_kilogram_or_stops_at_its_limit():
    for rubber in (Rubber(2.0), Rubber(3.0), SOFT, DENSE, Rubber(14.0, 1000.0)):
        f = figures(rubber)
        assert f.stiffness_pa * (f.stretch - 1 / f.stretch**2) == pytest.approx(LOAD_PA, rel=1e-9)
        assert 1 < f.stretch < f.limit
    loose = figures(Rubber(1.0))
    assert loose.stretch == loose.limit
    # A kilogram's weight on a square centimetre.
    assert round(LOAD_PA * 1e-4, 2) == 9.81


def test_more_bridges_make_it_stiffer_and_shorter_of_stretch():
    rubbers = [figures(Rubber(b)) for b in (1.0, 3.0, 14.0, 50.0, 200.0)]
    assert [f.stiffness_pa for f in rubbers] == sorted(f.stiffness_pa for f in rubbers)
    assert [f.limit for f in rubbers] == sorted((f.limit for f in rubbers), reverse=True)


def test_the_sulphur_atoms_change_nothing_but_the_sulphur():
    few, many = figures(replace(SOFT, atoms=1.0)), figures(replace(SOFT, atoms=8.0))
    assert many.sulphur_g == pytest.approx(8 * few.sulphur_g)
    assert replace(many, sulphur_g=0.0) == replace(few, sulphur_g=0.0)


def test_the_figures_the_texts_state():
    one, three, soft, dense = (figures(Rubber(b)) for b in (1.0, 3.0, 14.0, 168.0))
    assert [round(100 * figures(Rubber(b)).share) for b in (0.6, 1.0)] == [31, 80]
    assert round(100 * three.share, 1) == 99.7
    # Joining takes about a bridge a chain once almost all chains hang together, and less before.
    joining = [b * (1 - (1 - share(b)) ** 2) - loops(b) for b in (0.6, 1.0, 3.0)]
    assert [round(j, 2) for j in joining] == [0.31, 0.80, 1.00]
    assert [round(100 * f.closing) for f in (one, three, soft)] == [16, 67, 93]
    assert (round(soft.units), round(dense.units)) == (101, 8)
    assert (round(soft.limit, 1), round(dense.limit, 1)) == (6.8, 2.0)
    assert round(soft.sulphur_g) == 9
    # A chain's links, to the nearest ten; and Wikipedia's common 4·10¹⁹ bridges a cubic centimetre.
    assert round(1000 * 193 / 68.12, -1) == 2830
    assert round(4e25 / (903 / 193 * 6.02214076e23), 1) == 14.2


def test_woods_measurement_and_the_reckoning_for_it():
    assert round(figures(Rubber(33.5)).stiffness_pa / 1e6, 2) == 0.75
    assert round(MEASURED[-1][1], 2) == 0.80
    for (bridges, rise), parts in zip(MEASURED, (1, 2, 3, 4, 5), strict=True):
        # His two formulas: 7.14·(fp − 0.31) bridges a molecule, and 1.766·(fp − 0.45) Mdyn/cm².
        assert bridges == pytest.approx(7.14 * (parts - 0.31), abs=0.05)
        assert rise == pytest.approx(0.1766 * (parts - 0.45), abs=1e-4)
        assert rise / (figures(Rubber(bridges)).stiffness_pa / 1e6) - 1 == pytest.approx(STEEPER, abs=0.012)
    # The most bridged rubber of his table 1, at 23.8 parts.
    assert round(7.14 * (23.8 - 0.31)) == 168


def test_the_picture_keeps_its_chains_in_the_box_and_its_bridges_on_two_of_them():
    drawn = net()
    assert (len(drawn.chains), len(drawn.bridges)) == (CHAINS, DRAWN) == (40, 120)
    for chain in drawn.chains:
        assert all(0 <= x <= BOX_W and 0 <= y <= BOX_H for x, y in chain)
    for i, j, x, y in drawn.bridges:
        assert i < j
        for chain in (drawn.chains[i], drawn.chains[j]):
            gaps = [abs(math.dist(a, (x, y)) + math.dist((x, y), b) - math.dist(a, b)) for a, b in pairwise(chain)]
            assert min(gaps) < 1e-9


def test_the_pictures_pieces_are_counted():
    drawn = net()
    raw, half, full = (cluster(drawn, n) for n in (0, 20, DRAWN))
    assert (raw.members, raw.closing) == ((0,), ())
    # Half a bridge a chain: ten of forty, as the page says.
    assert len(half.members) == 10
    # All in one piece: 39 bridges joined it, the rest closed loops.
    assert (len(full.members), len(full.closing)) == (40, DRAWN - 39)
    sizes = [len(cluster(drawn, n).members) for n in range(DRAWN + 1)]
    assert sizes == sorted(sizes)


@pytest.mark.parametrize(
    ("change", "says"),
    [
        ({"bridges": -0.1}, "0 to 200 bridges"),
        ({"bridges": math.nan}, "0 to 200 bridges"),
        ({"mass_kg_mol": 99}, "100 to 1000 kg/mol"),
        ({"atoms": 9}, "1 to 8 sulphur atoms"),
    ],
)
def test_a_rubber_out_of_bounds_is_refused(change, says):
    with pytest.raises(ValueError, match=says):
        replace(PAGE, **change)


@pytest.mark.parametrize("count", [-1, 121, 2.5, True])
def test_the_picture_refuses_other_numbers_of_bridges(count):
    with pytest.raises(ValueError, match="0 to 120"):
        cluster(net(), count)


@pytest.mark.parametrize("case", CASES, ids=lambda c: c.key)
def test_every_check_case_holds(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_check_cases_figures_in_the_texts():
    values = {case.key: (case.expected(), case.measured()) for case in CASES}
    assert [round(100 * v, 1) for v in values["start"]] == [4.0, 3.9]
    assert round(100 * (1 - values["stiffness"][1] / values["stiffness"][0])) == 6
    assert round(values["limit"][0], 2) == 7.22
    assert round(0.96 * math.sqrt(52), 2) == 6.92
    assert round(next(c.setting["bridges"] for c in CASES if c.key == "limit"), 1) == 12.2


@pytest.mark.parametrize(
    ("language", "comma"),
    [("de-CH", False), ("en", False), ("es", True), ("fr", True), ("it", True), ("hu", True), ("zh", False)],
)
def test_the_texts_state_these_figures_in_every_language(language, comma):
    words = words_of(language)["experiments"]["vulcanise"]

    def stated(text: str, *numbers: object) -> None:
        for number in map(str, numbers):
            assert (number.replace(".", ",") if comma else number) in text, f"{language}: {number}"

    stated(words["sweet"]["trick"], 80, 16, 67, 93)
    stated(words["sweet"]["price"], 14, 100, 9, 6.8, "2.0", 168)
    stated(words["model"]["intro"], *YEARS)
    stated(words["model"]["piece_numbers"], 0.6, 31, 80, 99.7)
    stated(words["model"]["wood"], 33.5, "0.80", 0.75, AT_THE_START_MPA)
    stated(words["model"]["limit_numbers"], 14, 101, 6.8, 168, 8, "2.0")
    stated(words["model"]["cold"], f"−{COLDEST_C}")
    stated(words["model"]["hard"], *HARD_PERCENT)
    stated(words["computed"]["system"], 80)
    stated(words["computed"]["picture"], 40, 10)
    stated(words["play"]["mass_hint"], 193, 2830, 100, 1000)
    stated(words["play"]["bridges_hint"], 0.5, 14, 168, 1976)
    stated(words["play"]["atoms_hint"], 4)
