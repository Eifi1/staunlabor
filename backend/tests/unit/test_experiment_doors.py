"""The three doors: the engine's count against every game listed by hand, the
closed forms of the sources, the games against the binomial distribution, and
every figure its page states.

The second computation is written here: every place of the car, every first
pick, every order in which the host may open his doors one after the other
(each among those left to him, as a game draws them) and every door a switch
may go to, weighted in exact fractions; the closed forms ``1/n``,
``(n − 1)/(n·(n − 1 − k))`` and ``1/(n − k)``; the generator against galton's.
"""

from __future__ import annotations

import math
from fractions import Fraction

import pytest

from staunlabor.domain import checks
from staunlabor.domain.experiments import doors_game, doors_standard_error, galton
from staunlabor.domain.experiments import monty_hall as doors

pytestmark = pytest.mark.unit

SETTINGS = [(n, k, host) for n in range(3, 11) for k in range(1, n - 1) for host in doors.HOSTS]


def _host_orders(left: list[int], opened: int, weight: Fraction):
    """Every order in which the host opens ``opened`` of the doors ``left``,
    each door among those still left to him as likely as any other."""
    if opened == 0:
        yield (), weight
        return
    for door in left:
        rest = [d for d in left if d != door]
        for more, w in _host_orders(rest, opened - 1, weight / len(left)):
            yield (door, *more), w


def _by_hand(n: int, k: int, host: str) -> tuple[Fraction, Fraction, Fraction]:
    """Staying's and switching's wins and the games showing the car, each as
    a share of all games, every game listed with its weight."""
    stay = switch = void = Fraction(0)
    for car in range(n):
        for pick in range(n):
            left = [d for d in range(n) if d != pick and (host == "random" or d != car)]
            for shown, w in _host_orders(left, k, Fraction(1, n * n)):
                closed = [d for d in range(n) if d != pick and d not in shown]
                if car in shown:
                    void += w
                    continue
                stay += w * (car == pick)
                switch += w * Fraction(closed.count(car), len(closed))
    return stay, switch, void


def _shares(n: int, k: int, host: str) -> tuple[Fraction, Fraction, Fraction]:
    c = doors.count(n, k, host)
    return Fraction(c.stay, c.cases), Fraction(c.switch, c.cases), Fraction(c.void, c.cases)


def test_the_exhibit_is_three_doors_one_opened_by_a_host_who_knows_from_the_seed_1975():
    assert (doors.EXHIBIT_DOORS, doors.EXHIBIT_OPENED, doors.EXHIBIT_HOST) == (3, 1, "knows")
    assert doors.EXHIBIT_SEED == 1975
    assert (doors.FEWEST_DOORS, doors.MOST_DOORS, doors.MOST_GAMES) == (3, 10, 10_000)


@pytest.mark.parametrize("setting", [s for s in SETTINGS if s[0] <= 7])
def test_every_game_is_counted_as_its_games_listed_one_by_one(setting):
    assert _shares(*setting) == _by_hand(*setting)


def test_the_count_splits_every_pair_of_car_and_pick_into_the_same_whole_number_of_cases():
    c = doors.count(3, 1, "knows")
    assert (c.stay, c.switch, c.void, c.cases) == (6, 12, 0, 18)
    for n, k, host in SETTINGS:
        c = doors.count(n, k, host)
        assert c.cases == n * n * math.comb(n - 1, k) * math.comb(n - 2, k) * (n - 1 - k)
        assert c.stay + c.void + c.switch * (n - 1 - k) == c.cases, "every case: the pick, the car shown, or a door"


@pytest.mark.parametrize("setting", SETTINGS)
def test_a_host_who_knows_leaves_ferguson_s_chance_and_one_at_random_1_over_n_minus_k_each(setting):
    n, k, host = setting
    c = doors.count(n, k, host)
    shown = c.cases - c.void
    if host == "knows":
        assert Fraction(c.stay, shown) == Fraction(1, n)
        assert Fraction(c.switch, shown) == Fraction(1, n) * Fraction(n - 1, n - k - 1)
        assert c.void == 0
    else:
        assert Fraction(c.stay, shown) == Fraction(c.switch, shown) == Fraction(1, n - k)
        assert Fraction(c.void, c.cases) == Fraction(k, n)
    chances = doors.chances(n, k, host)
    assert chances.stay == c.stay / shown and chances.switch == c.switch / shown
    assert chances.void == c.void / c.cases


def test_switching_always_beats_staying_when_the_host_knows():
    for n, k, host in SETTINGS:
        if host == "knows":
            c = doors.chances(n, k, host)
            assert c.switch > c.stay, (n, k)


def test_three_doors_staying_wins_a_third_and_switching_two_thirds():
    c = doors.chances(3, 1, "knows")
    assert c.stay == pytest.approx(1 / 3) and c.switch == pytest.approx(2 / 3)
    assert c.stay + c.switch == 1


def test_ten_doors_one_opened_switching_wins_9_80_against_staying_s_1_10():
    c = doors.chances(10, 1, "knows")
    assert c.switch == 9 / 80
    assert round(100 * c.switch, 2) == 11.25
    assert c.stay == pytest.approx(0.1)


def test_ten_doors_all_but_one_opened_switching_wins_nine_in_ten():
    assert doors.chances(10, 8, "knows").switch == pytest.approx(0.9)
    for n in range(3, 11):
        assert doors.chances(n, n - 2, "knows").switch == pytest.approx((n - 1) / n)
        assert doors.chances(n, 1, "knows").switch == pytest.approx((n - 1) / (n * (n - 2)))


def test_a_host_who_opens_at_random_shows_the_car_one_game_in_three_and_leaves_a_half_each():
    c = doors.chances(3, 1, "random")
    assert c.stay == c.switch == 0.5
    assert c.void == pytest.approx(1 / 3)
    ten = doors.chances(10, 8, "random")
    assert ten.stay == ten.switch == 0.5
    assert ten.void == pytest.approx(0.8)


def test_whatever_door_a_host_who_knows_opens_switching_still_wins_two_thirds():
    """Not only as a rule decided beforehand: the games in which the pick is
    door 1 and the host opens door 3, listed one by one, switching wins 2/3."""
    stay = switch = Fraction(0)
    for car in range(3):
        left = [d for d in range(3) if d not in (0, car)]
        for shown, w in _host_orders(left, 1, Fraction(1, 3)):
            if shown == (2,):
                stay += w * (car == 0)
                switch += w * (car == 1)
    assert switch / (stay + switch) == Fraction(2, 3)


def test_rosenthal_s_proportions_one_half_one_and_naught_or_a_half_each_with_a_host_at_random():
    """The page's proportion: the pick door 1, door 3 opened with a goat. A host
    who knows opens it with 1/2, 1 and 0 as the car is behind door 1, 2 or 3;
    one at random with 1/2 each, a goat unless the car is there."""
    for host, seen, after in (
        ("knows", (Fraction(1, 2), Fraction(1), Fraction(0)), (Fraction(1, 3), Fraction(2, 3))),
        ("random", (Fraction(1, 2), Fraction(1, 2), Fraction(0)), (Fraction(1, 2), Fraction(1, 2))),
    ):
        likely = []
        for car in range(3):
            left = [d for d in range(3) if d != 0 and (host == "random" or d != car)]
            likely.append(sum(w for shown, w in _host_orders(left, 1, Fraction(1)) if shown == (2,) and car != 2))
        assert tuple(likely) == seen
        assert (likely[0] / sum(likely), likely[1] / sum(likely)) == after


def test_counting_the_games_that_show_the_car_as_lost_gives_switching_a_third_as_won_two_thirds():
    c = doors.count(3, 1, "random")
    assert Fraction(c.switch, c.cases) == Fraction(1, 3)
    assert Fraction(c.switch + c.void, c.cases) == Fraction(2, 3)


# ── the games ────────────────────────────────────────────────────────────────


def test_the_generator_is_mulberry32_as_the_galton_board_draws_it_any_draw_at_once():
    # mulberry32(1)'s first draw, as every JavaScript copy of it gives it.
    assert doors._draw(1, 0) == 0.6270739405881613
    assert [doors._draw(doors.EXHIBIT_SEED, i) for i in range(60)] == list(galton.uniforms(doors.EXHIBIT_SEED, 60))
    assert [doors._draw(2**32 - 1, i) for i in range(8)] == list(galton.uniforms(2**32 - 1, 8))
    assert doors._draw(7, 9999) == galton.uniforms(7, 10_000)[-1]


@pytest.mark.parametrize("setting", [(3, 1, "knows"), (3, 1, "random"), (10, 1, "knows"), (7, 5, "random")])
def test_game_i_takes_its_k_plus_3_draws_the_car_the_pick_the_host_s_doors_and_the_switch(setting):
    n, k, host = setting
    u = galton.uniforms(doors.EXHIBIT_SEED, 40 * (k + 3))
    for i in range(40):
        g = doors_game(n, k, host, doors.EXHIBIT_SEED, i)
        mine = u[i * (k + 3) : (i + 1) * (k + 3)]
        assert g.car == math.floor(mine[0] * n)
        assert g.pick == math.floor(mine[1] * n)
        left = [d for d in range(n) if d != g.pick and (host == "random" or d != g.car)]
        shown = [left.pop(math.floor(x * len(left))) for x in mine[2 : 2 + k]]
        assert g.opened == tuple(sorted(shown))
        assert g.closed == tuple(d for d in range(n) if d != g.pick and d not in shown)
        assert g.switch == g.closed[math.floor(mine[-1] * len(g.closed))]
        assert g.void == (g.car in shown)


def test_the_reader_s_pick_takes_the_place_of_the_second_draw_and_the_host_never_opens_it():
    for i in range(200):
        for pick in range(3):
            g = doors_game(3, 1, "knows", 11, i, pick)
            assert g.pick == pick and g.car == doors_game(3, 1, "knows", 11, i).car
            assert pick not in g.opened and g.car not in g.opened and not g.void
            assert len(g.closed) == 1 and g.switch == g.closed[0]


def test_with_three_doors_and_a_host_who_knows_every_game_is_won_by_exactly_one_way():
    run = doors.play(3, 1, "knows", 2000, 3)
    assert all(s + w == c for s, w, c in zip(run.stay, run.switch, run.counted, strict=True))
    assert run.counted == tuple(range(1, 2001)), "a host who knows never shows the car"


def test_every_setting_s_games_lie_within_three_standard_errors_from_ten_seeds():
    for n, k, host in [(3, 1, "knows"), (3, 1, "random"), (10, 1, "knows"), (10, 8, "knows"), (6, 3, "random")]:
        c = doors.chances(n, k, host)
        for seed in range(10):
            run = doors.play(n, k, host, 2000, seed)
            counted = run.counted[-1]
            for won, p in ((run.stay[-1], c.stay), (run.switch[-1], c.switch)):
                assert abs(won / counted - p) < 3 * doors_standard_error(p, counted), (n, k, host, seed)
            assert abs(1 - counted / 2000 - c.void) < 3 * doors_standard_error(c.void, 2000) + 1e-12


def test_the_share_switching_wins_over_200_seeds_scatters_as_the_binomial_distribution_says():
    shares = [doors.play(3, 1, "knows", 100, seed).switch[-1] / 100 for seed in range(200)]
    mean = sum(shares) / len(shares)
    scatter = math.sqrt(sum((s - mean) ** 2 for s in shares) / (len(shares) - 1))
    assert abs(mean - 2 / 3) < 4 * doors_standard_error(2 / 3, 100) / math.sqrt(200)
    assert scatter == pytest.approx(doors_standard_error(2 / 3, 100), rel=0.15)


def test_a_run_is_its_games_scored_one_by_one():
    run = doors.play(4, 2, "random", 300, 2**31)
    stay = switch = counted = 0
    for i in range(300):
        g = doors_game(4, 2, "random", 2**31, i)
        if not g.void:
            counted += 1
            stay += g.car == g.pick
            switch += g.car == g.switch
        assert (run.stay[i], run.switch[i], run.counted[i]) == (stay, switch, counted)


# ── what the page states ─────────────────────────────────────────────────────


def test_the_share_scatters_by_4_7_points_after_100_games_and_1_5_after_1000():
    assert round(100 * doors_standard_error(2 / 3, 100), 1) == 4.7
    assert round(100 * doors_standard_error(2 / 3, 1000), 2) == 1.49
    assert doors_standard_error(0.5, 1) == 0.5


def test_the_exhibit_s_thousand_games_switching_wins_670_staying_330():
    run = doors.play(3, 1, "knows", 1000, doors.EXHIBIT_SEED)
    assert (run.switch[-1], run.stay[-1], run.counted[-1]) == (670, 330, 1000)
    error = doors_standard_error(2 / 3, 1000)
    assert round((run.switch[-1] / 1000 - 2 / 3) / error, 1) == 0.2
    fall = doors.play(3, 1, "random", 1000, doors.EXHIBIT_SEED)
    assert (fall.counted[-1], fall.stay[-1], fall.switch[-1]) == (669, 330, 339)


# ── the checks ───────────────────────────────────────────────────────────────


def test_every_doors_case_holds_and_the_figures_its_words_name_are_these():
    results = {r.key: r for r in checks.results("doors")}
    assert set(results) == {"three_doors", "ten_one", "ten_all_but_one", "monty_fall", "seeded_run"}
    for r in results.values():
        assert r.deviation <= r.tolerance, r.key
    assert results["three_doors"].expected == pytest.approx(2 / 3)
    assert results["ten_one"].expected == 9 / 80
    assert results["ten_all_but_one"].expected == pytest.approx(0.9)
    assert results["monty_fall"].expected == 0.5
    assert results["seeded_run"].measured == 0.67
    assert round(results["seeded_run"].tolerance * 100, 2) == 6.71
    assert round(results["seeded_run"].deviation * 100, 2) == 0.5
    assert round(100 * doors_standard_error(2 / 3, 1000), 2) == 1.49


# ── the refusals ─────────────────────────────────────────────────────────────


@pytest.mark.parametrize(
    "call",
    [
        lambda: doors.count(2, 1, "knows"),
        lambda: doors.count(11, 1, "knows"),
        lambda: doors.count(3, 0, "knows"),
        lambda: doors.count(3, 2, "knows"),
        lambda: doors.count(3, 1, "lazy"),
        lambda: doors.chances(10, 9, "random"),
        lambda: doors_standard_error(1.5, 10),
        lambda: doors_standard_error(0.5, 0),
        lambda: doors_game(3, 1, "knows", -1, 0),
        lambda: doors_game(3, 1, "knows", 2**32, 0),
        lambda: doors_game(3, 1, "knows", 1, -1),
        lambda: doors_game(3, 1, "knows", 1, doors.MOST_GAMES),
        lambda: doors_game(3, 1, "knows", 1, 0, 3),
        lambda: doors.play(3, 1, "knows", 0, 1),
        lambda: doors.play(3, 1, "knows", doors.MOST_GAMES + 1, 1),
    ],
)
def test_the_doors_refuse_what_they_cannot_be(call):
    with pytest.raises(ValueError):
        call()
