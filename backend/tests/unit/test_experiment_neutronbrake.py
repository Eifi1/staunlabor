"""The neutron's brake: every bounce against momentum and energy worked out here, the drawn ways against the uniform law and its means,
and every figure the page's texts state."""

from __future__ import annotations

import math
import statistics
from dataclasses import replace

import pytest

from staunlabor.domain.checks.neutronbrake import CASES
from staunlabor.domain.experiments import neutron_moderation as brake

PAGE = brake.Setup()
MASSES = (0.01, 0.5, *brake.NUCLEI.values())


def _figures(setup: brake.Setup) -> brake.NeutronFigures:
    return brake.figures(setup, brake.journey(setup))


def _of(nucleus: str) -> brake.NeutronFigures:
    return _figures(brake.Setup(nucleus))


@pytest.mark.parametrize("mass", MASSES)
@pytest.mark.parametrize("offset", [0.0, 0.2, 0.5, 0.9, 1.0])
def test_a_bounce_keeps_momentum_and_energy(mass: float, offset: float) -> None:
    after = brake.bounce(mass, offset)
    (nx, ny), (kx, ky) = after.neutron, after.nucleus
    assert nx + mass * kx == pytest.approx(1, abs=1e-12)
    assert ny + mass * ky == pytest.approx(0, abs=1e-12)
    assert nx * nx + ny * ny == pytest.approx(after.kept, abs=1e-12)
    assert after.kept + mass * (kx * kx + ky * ky) == pytest.approx(1, abs=1e-12)
    # The nucleus leaves along the line between the centres.
    assert ky * math.sqrt(1 - offset * offset) == pytest.approx(kx * offset, abs=1e-12)


def test_a_hit_in_the_middle_swaps_equals_and_turns_back_off_lead() -> None:
    assert brake.bounce(1, 0) == brake.Bounce((0.0, 0.0), (1.0, 0.0), 0.0)
    lead = brake.bounce(207, 0)
    assert lead.neutron[0] == pytest.approx(-206 / 208)
    assert round(100 * 206 / 208) == 99
    # A graze takes nothing.
    assert brake.bounce(207, 1).kept == 1
    assert round((206 / 208) ** 2, 2) == 0.98


def test_heavy_and_light_partners_take_equally_little() -> None:
    for mass in MASSES:
        assert brake.most_loss(mass) == pytest.approx(brake.most_loss(1 / mass))
        assert brake.most_loss(mass) <= 1
    assert round(100 * brake.most_loss(100)) == 4
    # Below the 4 % that the text gives as the most.
    assert brake.most_loss(100) < 0.04
    # The barrel's words: lead takes 2 % at most.
    assert brake.most_loss(207) < 0.02


def test_chance_spreads_the_loss_evenly() -> None:
    # Ten classes of b², from 20 000 draws: 2000 each, give or take five standard errors.
    squares = [brake.offset_of(PAGE, i) ** 2 for i in range(20_000)]
    for k in range(10):
        assert abs(sum(k <= 10 * s < k + 1 for s in squares) - 2000) < 5 * math.sqrt(1800)


@pytest.mark.parametrize("nucleus", brake.NUCLEI)
def test_the_means_are_those_of_the_even_spread(nucleus: str) -> None:
    f, mass = _of(nucleus), brake.NUCLEI[nucleus]
    alpha = ((mass - 1) / (mass + 1)) ** 2
    # By the midpoint rule over E'/E from α to 1.
    n = 200_000
    logs = [-math.log(alpha + (1 - alpha) * (i + 0.5) / n) for i in range(n)]
    first, second = statistics.fmean(logs), statistics.fmean(x * x for x in logs)
    assert f.decrement == pytest.approx(first, rel=1e-4)
    assert f.mean_hits - f.usual_hits == pytest.approx(second / (2 * first * first), rel=1e-4)
    # The extra: 2/3 for the heaviest, one whole hit for hydrogen.
    assert 2 / 3 < f.mean_hits - f.usual_hits <= 1 + 1e-12
    if mass > 1:
        # Wikipedia's way of writing ξ.
        written = 1 - (mass - 1) ** 2 / (2 * mass) * math.log((mass + 1) / (mass - 1))
        assert f.decrement == pytest.approx(written, rel=1e-9)


@pytest.mark.parametrize(("nucleus", "draws"), [("hydrogen", 4000), ("deuterium", 2000), ("carbon", 600), ("lead", 60)])
def test_many_drawn_neutrons_need_the_mean_number_of_hits(nucleus: str, draws: int) -> None:
    totals = [len(brake.journey(brake.Setup(nucleus, seed=k))) - 1 for k in range(draws)]
    error = statistics.stdev(totals) / math.sqrt(draws)
    assert abs(statistics.fmean(totals) - _of(nucleus).mean_hits) < 4 * error


def test_the_start_is_a_neutron_from_fission_on_its_way_to_hydrogen() -> None:
    f = _figures(PAGE)
    assert (f.state, f.hits, f.total) == ("start", 0, 19)
    assert f.energy_ev == 2e6
    # "Rund 20 000 km/s", and a fifteenth of light's speed.
    assert round(f.speed_km_s, -3) == 20_000
    assert f.speed_km_s < brake.LIGHT_KM_S / 15
    done = _figures(replace(PAGE, hits=19))
    assert done.state == "thermal" and done.energy_ev <= 0.025 < brake.journey(PAGE)[18]
    assert _figures(replace(PAGE, hits=6000)) == done
    assert _figures(replace(PAGE, hits=1)).state == "flying"


def test_one_hit_in_the_middle_stops_it_in_hydrogen_only() -> None:
    f = _figures(brake.Setup("hydrogen", "aimed", 0.0, hits=1))
    assert (f.state, f.total, f.energy_ev, f.speed_km_s) == ("stopped", 1, 0.0, 0.0)
    totals = {name: _figures(brake.Setup(name, "aimed")).total for name in brake.NUCLEI}
    assert totals == {"hydrogen": 1, "deuterium": 9, "carbon": 55, "oxygen": 73, "lead": 942}


def test_every_way_ends_below_the_most_hits() -> None:
    longest = max(len(brake.journey(brake.Setup(name, "aimed", 0.9))) - 1 for name in brake.NUCLEI)
    assert longest == 4996 < brake.MOST_HITS


def test_what_the_texts_say_of_the_losses_and_the_hits() -> None:
    losses = {name: 100 * _of(name).mean_loss for name in brake.NUCLEI}
    assert [round(losses[k]) for k in ("hydrogen", "carbon", "oxygen")] == [50, 14, 11]
    assert 0.9 < losses["lead"] < 1
    assert [round(_of(name).mean_hits) for name in brake.NUCLEI] == [19, 26, 116, 152, 1890]
    assert round(_of("hydrogen").usual_hits, 1) == 18.2 and round(_of("hydrogen").mean_hits, 1) == 19.2
    assert round(_of("carbon").usual_hits, 1) == 115.3 and round(_of("carbon").decrement, 3) == 0.158
    assert round(_of("lead").decrement, 4) == 0.0096
    # An eighty-millionth; halving gets there in some 26 steps.
    assert pytest.approx(80_000_000) == brake.START_EV / brake.THERMAL_EV
    assert round(math.log2(8e7)) == 26
    # The mark in joules, for the check's legend.
    assert f"{brake.THERMAL_EV * 1.602176634e-19:.1e}" == "4.0e-21"


@pytest.mark.parametrize("case", CASES, ids=lambda case: case.key)
def test_the_checks_hold(case) -> None:
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


@pytest.mark.parametrize(
    "change",
    [
        {"nucleus": "helium"},
        {"way": "never"},
        {"offset": -0.1},
        {"offset": 0.95},
        {"offset": math.nan},
        {"seed": -1},
        {"seed": 1.5},
        {"hits": -1},
        {"hits": 6001},
        {"hits": 2.5},
    ],
)
def test_it_refuses_what_is_no_neutrons_way(change: dict[str, float | str]) -> None:
    with pytest.raises(ValueError):
        replace(PAGE, **change)


def test_it_refuses_a_hit_beside_the_nucleus_and_a_mass_of_naught() -> None:
    for offset in (-0.1, 1.01, math.nan):
        with pytest.raises(ValueError):
            brake.bounce(1, offset)
    for mass in (0, -1, math.nan):
        with pytest.raises(ValueError):
            brake.most_loss(mass)
