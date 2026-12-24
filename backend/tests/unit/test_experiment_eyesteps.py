"""How chance makes an eye: the engine against what its page states.

Every figure in the prose is asserted here: the flat strip and the finished eye, the shortest way and its stations,
the runs of chance, the eye without a lens, dim and bright light, and Nilsson and Pelger's generations.
"""

from __future__ import annotations

import itertools
import json
import math
from pathlib import Path
from statistics import median

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import eye_evolution as e
from staunlabor.domain.experiments import eyesteps_figures

PAGE = e.Setup()
FLAT = e.Eye()
#: Nilsson and Pelger's numbers as others report them (`checks/eyesteps.py`): steps, generations.
PAPER = (1829, 363_992)


def _finest(s: e.Setup, eye: e.Eye) -> float:
    finest = eyesteps_figures(s, eye).finest_deg
    assert finest is not None
    return finest


def _climbed(s: e.Setup, seed: int, pair: e.Pair | None = None) -> e.Pair:
    pair = pair or e.Pair()
    while not e.settled(s, pair.better):
        pair = e.tried(s, pair, seed)
    return pair


def test_the_page_opens_with_a_flat_strip_that_gets_light_from_everywhere():
    f = eyesteps_figures(PAGE, FLAT)
    assert (PAGE.light_log10, PAGE.lens, PAGE.intensity) == (6.0, True, 0.01)
    assert (f.opening, f.depth, f.angle_deg) == (1.0, 0.0, pytest.approx(180))
    assert round(_finest(PAGE, FLAT)) == 122
    # Its stripes are grey, the widest too.
    assert max(f.stripes) < 1e-6


def test_the_shortest_way_has_227_steps_and_every_one_is_better():
    way = e.route(PAGE)
    assert len(way) - 1 == 227
    assert way[-1] == e.Eye(127, 100)
    finest = [_finest(PAGE, eye) for eye in way]
    assert all(later < sooner for sooner, later in itertools.pairwise(finest))
    assert f"{finest[-1]:.1f}" == "1.4"
    assert [round(finest[k]) for k in (0, 40, 114, 180)] == [122, 69, 39, 19]
    # First the cup alone, then the lens nearly alone.
    assert way[114] == e.Eye(114, 0)
    assert way[115].lens == 1
    # Half a ball after some 45 steps.
    assert eyesteps_figures(PAGE, way[45]).bend_deg == pytest.approx(90, abs=0.5)


def test_in_a_run_of_chance_cup_and_lens_grow_side_by_side():
    # The shortest way has 114 steps without any lens; a run has some of both early on, whatever the seed.
    assert e.evolve(PAGE, 1, 50).better == e.Eye(15, 10)
    assert e.evolve(PAGE, 1, 180).better == e.Eye(51, 39)
    for tries in (100, 180, 250):
        for seed in range(1, 41):
            eye = e.evolve(PAGE, seed, tries).better
            assert 0.5 < eye.lens / eye.narrowed < 2


def test_the_finished_eye_has_its_back_where_a_fish_has_it():
    f = eyesteps_figures(PAGE, e.Eye(127, 100))
    assert f"{2 * f.depth / f.opening:.2f}" == "2.56"
    assert f.spot < e.CELL
    assert [round(100 * left) for left in f.stripes] == [100, 100, 98, 77, 9]
    # The derived check's step by hand.
    assert (f"{f.opening:.3f}", f"{f.depth:.3f}", f"{f.angle_deg:.2f}", round(f.photons)) == (
        "0.283",
        "0.362",
        "0.82",
        10,
    )
    assert f"{_finest(PAGE, e.Eye(127, 100)):.2f}" == "1.44"
    assert f"{e.odds_log10(PAGE, 227):.2f}" == "136.67"


def test_chance_with_a_choice_always_gets_there_and_chance_alone_does_not():
    ends = [_climbed(PAGE, seed) for seed in range(1, 41)]
    assert all(_finest(PAGE, pair.better) < 1.5 for pair in ends)
    assert 400 < min(pair.tries for pair in ends) < max(pair.tries for pair in ends) < 650
    assert 480 < median(pair.tries for pair in ends) < 540
    # The other eye met the same changes and kept them all.
    assert median(_finest(PAGE, pair.any) for pair in ends) > 80
    assert min(_finest(PAGE, pair.any) for pair in ends) > 60
    first = _climbed(PAGE, 1)
    assert (first.tries, first.kept, first.better) == (476, 227, e.Eye(127, 100))
    assert round(_finest(PAGE, first.any)) == 87


def test_the_same_steps_in_a_row_by_luck_have_136_noughts():
    assert math.floor(e.odds_log10(PAGE, 227)) == 136
    # In any order of the 127 steps of narrowing and the 100 of the lens, 70.
    assert math.floor(e.odds_log10(PAGE, 227) - math.log10(math.comb(227, 100))) == 70
    assert e.odds_log10(e.Setup(lens=False), 10) == pytest.approx(math.log10(1024))


def test_without_a_lens_the_opening_narrows_until_the_light_runs_short():
    bare = e.Setup(lens=False)
    way = e.route(bare)
    assert len(way) - 1 == 340
    assert round(_finest(bare, way[-1])) == 11
    # The next step would let in too little light.
    assert eyesteps_figures(bare, way[-1]).photons < 10
    assert _finest(bare, e.Eye(341, 0)) > _finest(bare, way[-1])
    # A lens now helps it on, but it stops far from the eye that had one in time.
    late = [_climbed(PAGE, seed, e.Pair(better=way[-1])) for seed in (1, 2, 3)]
    assert {round(_finest(PAGE, pair.better)) for pair in late} == {5}


def test_dim_light_ends_with_a_coarser_eye():
    dim, bright = e.Setup(light_log10=4), e.Setup(light_log10=8)
    assert round(_finest(dim, e.route(dim)[-1])) == 10
    assert f"{_finest(bright, e.route(bright)[-1]):.1f}" == "0.8"
    # Too narrow for the light there is, an eye tells nothing apart.
    assert eyesteps_figures(dim, e.Eye(600, 0)).finest_deg is None
    # Any eye that counts photons is better than one that does not, and one that does not is never kept.
    assert e.settled(dim, e.Eye(600, 0))


def test_a_step_takes_199_generations_and_the_papers_steps_give_its_generations():
    assert e.response(0.01) == pytest.approx(5e-5)
    assert round(e.generations(1, 0.01)) == 199
    steps, generations = PAPER
    assert steps == e.PAPER_STEPS
    assert round(e.generations(steps, 0.01)) == generations
    assert round(e.generations(227, 0.01), -2) == 45_200


def test_the_finest_stripes_are_those_whose_contrast_drowns_in_the_noise():
    for eye in (FLAT, e.Eye(60, 0), e.Eye(127, 100), e.Eye(280, 19)):
        f = eyesteps_figures(PAGE, eye)
        assert e.contrast(f.angle_deg, _finest(PAGE, eye)) == pytest.approx(1 / math.sqrt(f.photons))


def test_every_change_can_be_taken_back_and_an_end_is_an_end():
    # A run meets both ends: a flat strip gets no flatter, and nothing goes below naught.
    pair = e.evolve(PAGE, 5, 1500)
    assert pair.tries == 1500
    assert pair.any.narrowed >= 0
    assert pair.any.lens >= 0
    assert e.evolve(PAGE, 5, 1500) == pair


def test_the_engine_refuses_what_it_does_not_model():
    for light in (3.9, 8.1, math.nan):
        with pytest.raises(ValueError, match="the light is"):
            e.Setup(light_log10=light)
    for intensity in (0.0, 0.2, math.nan):
        with pytest.raises(ValueError, match="the intensity of selection"):
            e.Setup(intensity=intensity)
    for eye in ((-1, 0), (601, 0), (0, -1), (0, 101)):
        with pytest.raises(ValueError, match="an eye has 0 to 600"):
            e.Eye(*eye)
    with pytest.raises(ValueError, match="at most 4000 tries"):
        e.tried(PAGE, e.Pair(tries=4000), 1)


def test_the_check_cases_agree_and_the_browser_has_them():
    values = {r.key: r for r in results("eyesteps")}
    assert list(values) == ["generations", "response", "cup", "fish", "climb", "odds"]
    assert all(r.deviation <= r.tolerance for r in values.values())
    assert [r.key for r in values.values() if r.derived] == ["climb", "odds"]
    assert f"{e.cone_sr(180) / e.cone_sr(25):.1f}" == "42.2"
    root = Path(__file__).parents[3] / "frontend/src/features/experiments"
    cases = json.loads((root / "simulate/engine-cases.json").read_text(encoding="utf8"))["eyesteps"]
    assert cases["constants"]["PAPER_STEPS"] == PAPER[0]
