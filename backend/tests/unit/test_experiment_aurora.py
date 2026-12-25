"""Green below, red above (the page ``aurora``): every figure its prose states, and what the model must hold."""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import aurora as checks
from staunlabor.domain.experiments import aurora_colours as e

PAGE = e.Sky()


def test_the_green_state_waits_three_quarters_of_a_second_and_the_red_one_over_two_minutes() -> None:
    assert pytest.approx(0.75, abs=0.005) == 1 / e.GREEN_RATE
    assert pytest.approx(134, abs=0.5) == 1 / e.RED_RATE
    # "Some 180 times as long."
    assert pytest.approx(180, abs=2) == e.GREEN_RATE / e.RED_RATE


def test_at_110_km_a_hit_takes_the_energy_after_30_seconds_for_green_and_16_thousandths_for_red() -> None:
    wait = e.waiting(110)
    assert wait.green_hit_s == pytest.approx(30, abs=0.5)
    assert wait.red_hit_s == pytest.approx(0.016, abs=0.0005)
    assert wait.green_share == pytest.approx(0.98, abs=0.005)
    # "Of ten thousand red ones a single one shines."
    assert wait.red_share == pytest.approx(1e-4, abs=0.5e-4)


def test_most_hits_do_the_green_state_no_harm_and_the_red_one_far_more() -> None:
    # A rough gas-kinetic rate at 110 km: all particles times 4e-19 m² times their mean relative speed, in air of mass 28.
    air = e.air(110)
    speed = math.sqrt(16 * e.BOLTZMANN * air.temp_k / (math.pi * 28 * e.UNIT_KG))
    hits = (air.n2 + air.o + air.o2) * 1e6 * 4e-19 * speed
    wait = e.waiting(110)
    assert hits * wait.green_hit_s > 1000
    assert wait.green_hit_s / wait.red_hit_s > 1000
    # The check's "it mostly shines before a hit takes its energy", at 100 km.
    assert e.waiting(100).green_share > 0.9


def test_at_300_km_the_red_state_loses_its_energy_after_167_seconds_and_more_than_half_shine() -> None:
    wait = e.waiting(300)
    assert wait.red_hit_s == pytest.approx(167, abs=0.5)
    assert wait.red_share == pytest.approx(0.56, abs=0.005)


def test_half_the_red_atoms_shine_from_291_km_and_red_outshines_green_from_218_km() -> None:
    half, redder = e.landmarks_km()
    assert half == pytest.approx(291, abs=0.5)
    assert redder == pytest.approx(218, abs=0.5)
    assert e.waiting(half).red_share == pytest.approx(0.5, abs=1e-9)


@pytest.mark.parametrize("beam", e.BEAMS)
@pytest.mark.parametrize("kev", [1.0, 5.0, 20.0])
def test_the_height_at_which_red_outshines_green_is_the_same_for_all_electrons(beam: str, kev: float) -> None:
    turn = e.landmarks_km()[1]
    for z, green, red in e.profile(e.Sky(beam, kev)):
        if green > 0:
            assert (red > green) == (z > turn)


def test_the_page_starts_with_green_at_114_km_and_red_at_285() -> None:
    page = e.figures(PAGE)
    assert (page.green_peak_km, page.red_peak_km) == (114, 285)


def test_fast_electrons_push_the_green_down_but_never_the_red() -> None:
    peaks = {kev: e.figures(e.Sky("fast", kev)) for kev in (1.0, 5.0, 20.0)}
    assert [peaks[kev].green_peak_km for kev in (1.0, 5.0, 20.0)] == [156, 114, 99]
    reds = [e.figures(e.Sky("fast", float(kev))).red_peak_km for kev in range(1, 21)]
    assert (min(reds), max(reds)) == (247, 253)
    # Slow ones: green at 219 km, red at 285, and nine times as many red photons as green.
    slow = e.figures(e.Sky("slow"))
    assert (slow.green_peak_km, slow.red_peak_km) == (219, 285)
    assert slow.red_photons / slow.green_photons == pytest.approx(9, abs=0.5)
    # Fast ones of 5 keV: over a hundred green photons for each red one.
    assert peaks[5.0].green_photons / peaks[5.0].red_photons > 100


def test_at_90_km_hits_take_under_a_third_of_the_green_and_too_few_oxygen_atoms_take_the_rest() -> None:
    assert e.waiting(90).green_share == pytest.approx(0.70, abs=0.005)
    handed = {z: e.GREEN_YIELD * e.STORE_BY_O * e.air(z).o * e.waiting(z).store_lasts_s for z in (90, 110)}
    assert handed[90] == pytest.approx(0.09, abs=0.005)
    assert handed[110] == pytest.approx(0.62, abs=0.005)


def test_the_sources_words_the_page_repeats() -> None:
    # The page's "0.7", "100" and "107 s" for the waits: the Park Service's article, and Chiang et al.'s two rates added.
    said = {source.quote for case in checks.CASES for source in case.sources}
    assert any("a lifetime of 0.7 seconds" in quote for quote in said)
    assert any("a mean lifetime of 100 seconds" in quote for quote in said)
    assert 1 / (7.1e-3 + 2.2e-3) == pytest.approx(107, abs=1)  # noqa: SIM300
    # "0.94 of this state's light is the green line", and the two rates, 1.34 and 0.0075 a second.
    assert e.GREEN_LINE / e.GREEN_RATE == pytest.approx(0.94, abs=0.005)  # noqa: SIM300
    assert (round(e.GREEN_RATE, 2), round(e.RED_RATE, 4)) == (1.34, 0.0075)
    assert len(e.AIR_TABLE) == 21


def test_after_the_end_the_green_is_gone_in_seconds_and_the_red_stays_for_a_minute() -> None:
    # At 114 km, five seconds after the end, under a hundredth of the green.
    assert e.left(114, 5)[0] < 0.01
    # At 285 km a minute after the end more than a third of the red, and no green.
    green, red = e.left(285, 60)
    assert green < 1e-6
    assert red == pytest.approx(0.38, abs=0.005)
    # At 110 km a red state lasts 16 thousandths of a second.
    assert e.waiting(110).red_lasts_s == pytest.approx(0.016, abs=0.0005)


@pytest.mark.parametrize("z", [95.0, 114.0, 140.0, 285.0])
def test_the_afterglow_is_what_the_two_balances_give_step_by_step(z: float) -> None:
    wait = e.waiting(z)
    a, g, r = 1 / wait.store_lasts_s, 1 / wait.green_lasts_s, 1 / wait.red_lasts_s
    # Steady at first: what comes into the green state, a·N, is what leaves it, g·G.
    store, green, red, dt = 1 / a, 1 / g, 1.0, 2e-5
    for _ in range(100_000):
        half = store * math.exp(-a * dt / 2)
        green += dt * (a * half - g * (green + dt / 2 * (a * store - g * green)))
        store *= math.exp(-a * dt)
        red *= math.exp(-r * dt)
    assert e.left(z, 2.0) == pytest.approx((green * g, red), rel=1e-5, abs=1e-12)


def test_the_afterglow_holds_where_both_states_last_equally_long(monkeypatch: pytest.MonkeyPatch) -> None:
    same = e.Wait(1.0, 1.0, 0.5, 0.5, 0.5, 0.5, 0.5)
    near = e.Wait(1.0, 1.0, 0.5, 0.5, 0.5, 0.5, 0.5001)
    monkeypatch.setattr(e, "waiting", lambda _z: same)
    level = e.left(110, 1.0)[0]
    monkeypatch.setattr(e, "waiting", lambda _z: near)
    assert e.left(110, 1.0)[0] == pytest.approx(level, rel=1e-3)
    assert level == pytest.approx(3 * math.exp(-2))


def test_the_electrons_give_all_their_energy_to_the_air() -> None:
    for kev in (1.0, 5.0, 20.0):
        assert e.figures(e.Sky("fast", kev)).pairs * e.PAIR_KEV == pytest.approx(1, abs=0.06)
    # At 0.2 keV a tenth is laid down above 400 km or lost to the fit.
    assert e.figures(e.Sky("slow")).pairs * e.PAIR_KEV == pytest.approx(0.88, abs=0.01)


def test_the_air_is_the_standards_at_a_row_and_between_two() -> None:
    row = e.air(250)
    assert (row.n2, row.o, row.o2) == pytest.approx((4.826e8, 1.388e9, 2.482e7), rel=1e-12)
    # 240 km is no row here; the Standard's Table VIII has 6.778e14, 1.695e15 and 3.653e13 in a cubic metre.
    between = e.air(240)
    assert (between.n2, between.o, between.o2) == pytest.approx((6.778e8, 1.695e9, 3.653e7), rel=0.03)
    # Table I: 634.39 K at 150 km.
    assert e.air(150).temp_k == pytest.approx(634.39, abs=0.01)
    # 2.541e-10 kg in a cubic metre at 200 km.
    assert e.air(200).density * 1000 == pytest.approx(2.541e-10, rel=0.003)


def test_the_check_cases_hold() -> None:
    assert len(checks.CASES) == 6
    for case in checks.CASES:
        assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance), case.key


def test_it_refuses_what_lies_outside() -> None:
    for wrong in ({"beam": "none"}, {"fast_kev": 0.5}, {"height_km": 401.0}, {"off_s": -1.0}, {"off_s": math.nan}):
        with pytest.raises(ValueError):
            e.Sky(**{"beam": "both", **wrong})  # type: ignore[arg-type]
    with pytest.raises(ValueError):
        e.air(80)
