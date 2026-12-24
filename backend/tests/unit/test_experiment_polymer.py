"""The engine of a thread out of a beaker against what its page states.

Every figure in the page's catalogue sentences is asserted here: 2, 10, 100 and 200 links
at 50, 90, 99 and 99.5 %; the 10 of 120 molecules still alone, a hundredth of the small
ones; at most 199 and 39 links where one or five red hands in a hundred are missing; the
thread's 88 links at 98.9 %, the ester's 97.6 %, commercial nylon's 133 to 159 links; the
net at 70.7 % with 81 % of the beaker at 80 %, and at 95.3 %; the film's ten times ten;
the counted beaker against Flory's sums; the refusals; and the checks held to their words.
"""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import chain_growth as cg
from staunlabor.domain.experiments import polymer_figures

pytestmark = pytest.mark.unit

EVEN = cg.Batch()
NET = cg.Batch(branched=1.0)


def test_the_last_per_cent_make_the_length():
    for progress, links in ((0.5, 2), (0.9, 10), (0.99, 100), (0.995, 200)):
        assert cg.mean_length(progress) == pytest.approx(links)
        f = polymer_figures(replace(EVEN, progress=progress))
        assert (f.start, f.mean) == (1200, pytest.approx(links))
        assert f.left == f.start - f.joins == 1200 / links


def test_below_ninety_per_cent_every_mean_is_under_ten_links():
    for k in range(900):
        for balance in (1.0, 0.99, 0.95):
            assert cg.mean_length(k / 1000, balance) < 10


def test_the_molecules_alone_are_the_most_frequent_and_hold_little():
    f = polymer_figures(EVEN)
    assert (f.alone, f.left, f.largest) == (10, 120, 39)
    # `chains` counts for each small molecule: a hundredth of them, a tenth of the chains.
    assert cg.chains(1, 0.9) == pytest.approx(0.01)
    assert cg.chains(1, 0.9) * cg.mean_length(0.9) == pytest.approx(0.1)
    for progress in (0.5, 0.9, 0.99):
        shares = [cg.chains(n, progress) for n in range(1, 400)]
        assert shares == sorted(shares, reverse=True)
        of_all = cg.chains(7, progress) * cg.mean_length(progress)
        assert of_all == pytest.approx(progress**6 * (1 - progress))


@pytest.mark.parametrize(("progress", "balance"), [(0.5, 1.0), (0.9, 1.0), (0.95, 0.9), (0.99, 0.95)])
def test_flory_s_chains_hold_every_small_molecule_and_have_carothers_mean(progress, balance):
    chains = [cg.chains(n, progress, balance) for n in range(1, 6000)]
    assert sum(n * share for n, share in enumerate(chains, start=1)) == pytest.approx(1, abs=1e-9)
    assert 1 / sum(chains) == pytest.approx(cg.mean_length(progress, balance), rel=1e-6)


def test_the_counted_beakers_follow_flory_on_average():
    drawn = [cg.run(replace(EVEN, seed=seed)).sizes for seed in range(1, 41)]
    for n in (1, 2, 5):
        counted = sum(sizes.count(n) for sizes in drawn) / sum(map(len, drawn))
        assert counted == pytest.approx(cg.chains(n, 0.9) * 10, abs=0.015)


def test_a_missing_hand_stops_the_chains():
    assert cg.longest_mean(1.0) is None
    assert cg.longest_mean(0.99) == pytest.approx(199)
    assert cg.longest_mean(0.95) == pytest.approx(39)
    # One missing in a hundred still allows a thread, five do not.
    assert polymer_figures(cg.Batch(progress=0.999, balance=0.99)).state == "thread"
    assert polymer_figures(cg.Batch(progress=0.999, balance=0.95)).state == "short"


def test_the_thread_begins_at_88_links_and_98_9_per_cent():
    assert f"{2 * cg.UNIT_MASS:.2f} {cg.UNIT_MASS:.2f}" == "226.32 113.16"
    assert f"{cg.THREAD_LENGTH:.1f}" == "88.4"
    assert f"{100 * cg.progress_for(cg.THREAD_LENGTH):.1f}" == "98.9"
    assert polymer_figures(replace(EVEN, progress=0.988)).state == "short"
    assert polymer_figures(replace(EVEN, progress=0.989)).state == "thread"
    everything = polymer_figures(replace(EVEN, progress=cg.MOST_PROGRESS))
    assert (everything.left, everything.largest) == (1, 1200)


def test_the_ester_and_the_nylon_of_the_trick():
    # Ethylene succinate, C6H8O4, two links to a unit; the patent's mass of about 3000.
    ester_link = (6 * 12.011 + 8 * 1.008 + 4 * 15.999) / 2
    assert f"{100 * cg.progress_for(3000 / ester_link):.1f}" == "97.6"
    links = [mass / cg.UNIT_MASS for mass in (15_000, 18_000)]
    assert [f"{n:.0f}" for n in links] == ["133", "159"]
    assert [f"{100 * cg.progress_for(n):.1f}" for n in links] == ["99.2", "99.4"]


def test_the_net_begins_where_the_page_says():
    assert f"{100 * cg.gel_progress(1.0, 1.0):.1f}" == "70.7"
    assert f"{cg.mean_length(1 / math.sqrt(2), 1.0, 1.0):.1f}" == "6.6"
    assert f"{100 * cg.gel_share(0.8, 1.0, 1.0):.0f}" == "81"
    assert f"{100 * cg.gel_progress(1.0, 0.1):.1f}" == "95.3"
    assert cg.gel_progress(1.0, 0.0) is None
    # Tiny at first: hardly past the point it holds hardly anything.
    assert cg.gel_share(0.7, 1.0, 1.0) == 0
    assert 0 < cg.gel_share(0.7072, 1.0, 1.0) < 0.01


def test_the_counted_net_holds_what_the_formula_says():
    drawn = [polymer_figures(replace(NET, progress=0.8, seed=seed)) for seed in range(1, 21)]
    assert sum(f.largest for f in drawn) / sum(f.start for f in drawn) == pytest.approx(
        cg.gel_share(0.8, 1.0, 1.0), abs=0.02
    )


def test_the_way_out_of_a_red_hand_solves_its_own_equation():
    for progress, balance, branched in ((0.8, 1.0, 1.0), (0.97, 1.0, 0.1), (0.95, 0.9, 0.5)):
        q = balance * progress**2
        a = (1 - q) / (branched * q)
        assert a == pytest.approx(1 - q + q * (branched * a * a + (1 - branched) * a))
        assert 0 < a < 1


def test_the_film_takes_ten_times_as_long_from_10_to_100_links_with_a_catalyst():
    # Hands join at a pace that goes with both kinds of free hands: X = 1 + kt.
    time_to = [links - 1 for links in (1, 10, 100)]
    assert (time_to[2] - time_to[1]) / (time_to[1] - time_to[0]) == 10


def test_moving_the_slider_keeps_the_joins_already_made():
    early = cg.run(replace(EVEN, progress=0.4)).joins
    late = cg.run(replace(EVEN, progress=0.9)).joins
    assert late[: len(early)] == early


def test_no_hand_is_taken_twice_and_two_handed_chains_never_close():
    for batch in (EVEN, NET, cg.Batch(progress=0.999, balance=0.7, branched=0.4, seed=3)):
        beaker = cg.run(batch)
        taken = [0] * len(beaker.arms)
        for red, blue in beaker.joins:
            assert red >= cg.BLUES > blue
            taken[red] += 1
            taken[blue] += 1
        assert all(used <= arms for used, arms in zip(taken, beaker.arms, strict=True))
        assert sum(beaker.sizes) == len(beaker.arms)
    chains = cg.run(replace(EVEN, progress=0.999))
    assert len(chains.sizes) == len(chains.arms) - len(chains.joins)


def test_the_beaker_refuses_what_it_cannot_hold():
    for wrong in (
        {"progress": -0.1},
        {"progress": 1.0},
        {"progress": math.nan},
        {"balance": 0.4},
        {"balance": 1.1},
        {"branched": -0.1},
        {"branched": 1.1},
        {"seed": -1},
    ):
        with pytest.raises(ValueError, match=r"progress lies|balance lies|share on three|seed is"):
            cg.Batch(**wrong)
    for refused in (lambda: cg.chains(0, 0.9), lambda: cg.progress_for(0.5)):
        with pytest.raises(ValueError, match="at least one molecule"):
            refused()


def test_the_checks_say_what_their_words_say():
    said = {r.key: r for r in results("polymer")}
    assert set(said) == {"hundred", "excess", "alone", "ten_thousand", "net", "edge"}
    assert all(r.deviation <= r.tolerance for r in said.values())
    f = polymer_figures(replace(EVEN, progress=0.99))
    assert (f.start, f.joins, f.left) == (1200, 1188, 12)
    assert f"{said['excess'].measured:.0f}" == "199"
    assert f"{100 * said['ten_thousand'].measured:.1f}" == "98.9" and said["ten_thousand"].derived
    assert [key for key, r in said.items() if r.derived] == ["ten_thousand"]
    # The set-ups lie just short of the net.
    assert polymer_figures(replace(NET, progress=0.70)).state == "short"
    assert cg.gel_progress(2 / 3, 0.5) == pytest.approx(1.0)
    # The report's branching, 0.503 measured against 0.5, the most of its first triol.
    assert f"{100 * (0.503 / 0.5 - 1):.1f}" == "0.6"
