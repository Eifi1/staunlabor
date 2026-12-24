"""The lake for a battery's engine against the physics its page states.

Every figure of the page's sentences is asserted here: a cubic metre 400 m up, 0.98 kWh;
a household's day in 12.6 m³; the town's day of 1.23 GWh, half of it out of the lake; the
lake the sun needs against the one a steady plant needs; the pipe that is too narrow; Nant
de Drance; a hundred days; the checks; the refusals.
"""

from __future__ import annotations

from dataclasses import asdict, replace

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import pumped_storage as lake
from staunlabor.domain.experiments import reservoir_figures

pytestmark = pytest.mark.unit

PAGE = lake.Works()
#: The operator's figures: the lake, millions of m³; what it holds, GWh; as many car batteries;
#: the most that flows, m³/s; the two shafts, m; the head is the Swiss Federal Office of Energy's.
NANT = {"mm3": 25.0, "gwh": 20.0, "cars": 400_000, "flow": 360.0, "shaft_m": 425.0, "wide_m": 7.0, "head_m": 323.0}


def _k(w: lake.Works) -> float:
    return lake.pipe_k(w.pipe_m, lake.LENGTHS * w.head_m)


def _turns(d: lake.Day) -> list[float]:
    """The hours at which the water turns round."""
    ups = [q > 0 for q in d.flow]
    return [i * 24 / lake.STEPS for i in range(1, lake.STEPS) if ups[i] != ups[i - 1]]


def test_a_cubic_metre_400_m_up_gives_back_about_a_kilowatt_hour():
    assert f"{lake.kwh_per_m3(400):.2f}" == "0.98"
    household = lake.HOUSEHOLD_KWH / 365
    assert f"{household:.1f}" == "12.3"
    water = household / lake.kwh_per_m3(400)
    assert f"{water:.1f}" == "12.6" and f"{water ** (1 / 3):.1f}" == "2.3"
    # An electric car's battery as the operator counts it, 20 million kWh in 400 000 of them.
    car = NANT["gwh"] * 1e6 / NANT["cars"]
    assert car == lake.CAR_KWH == 50.0
    assert f"{car / lake.kwh_per_m3(400):.0f}" == "51" and f"{(car / lake.kwh_per_m3(400)) ** (1 / 3):.1f}" == "3.7"
    # Half the head, half the electricity.
    assert lake.kwh_per_m3(200) == pytest.approx(lake.kwh_per_m3(400) / 2, rel=1e-15)


def test_the_power_is_the_source_s_example():
    assert f"{lake.turbine_mw(145.0, 0.0, 80.0, machine=0.85):.0f}" == "97"


def test_the_page_s_town_lives_through_its_day_half_of_it_out_of_the_lake():
    f, d = reservoir_figures(PAGE), lake.day(PAGE)
    assert (PAGE.homes, PAGE.supply, PAGE.source, PAGE.volume_mm3) == (100_000.0, 1.15, "sun", 1.0)
    assert (PAGE.head_m, PAGE.pipe_m, PAGE.fill) == (400.0, 3.0, 0.5)
    assert f"{f.used_gwh:.2f}" == "1.23" and f"{f.lake_gwh:.2f}" == "0.98" and 79_000 < f.lake_homes < 80_000
    assert f"{f.pumped_gwh:.2f}" == "0.82" and f"{f.given_gwh:.2f}" == "0.64"
    assert f"{100 * f.given_gwh / f.used_gwh:.0f}" == "52" and f"{100 * (f.cycle or 0):.0f}" == "80"
    assert f.missing_gwh == 0 and f.spilled_gwh == 0 and f"{100 * f.end_fill:.0f}" == "52"
    assert f"{max(d.flow):.0f}" == "30" and f"{-min(d.flow):.0f}" == "19"
    # Up from seven in the morning till shortly before five.
    assert [f"{t:.1f}" for t in _turns(d)] == ["7.0", "16.7"]
    assert f"{max(d.used):.0f}" == "68" and f"{min(d.used):.0f}" == "33" and f"{lake.mean_mw(PAGE.homes):.0f}" == "51"


def test_no_water_and_no_electricity_is_lost_without_being_counted():
    for w in (PAGE, replace(PAGE, head_m=100.0), replace(PAGE, pipe_m=1.0), replace(PAGE, source="steady", supply=1.4)):
        d, k = lake.day(w), _k(w)
        for i in range(lake.STEPS):
            assert d.water[i + 1] - d.water[i] == pytest.approx(d.flow[i] * 300 / 1e6, abs=1e-12)
            assert 0 <= d.water[i + 1] <= w.volume_mm3
            up = lake.pump_mw(w.head_m, k, d.flow[i]) if d.flow[i] > 0 else 0.0
            down = lake.turbine_mw(w.head_m, k, -d.flow[i]) if d.flow[i] < 0 else 0.0
            assert d.made[i] + down + d.missing[i] == pytest.approx(d.used[i] + up + d.spilled[i], abs=1e-9)


def test_day_after_day_the_lake_settles():
    w, over = PAGE, []
    for _ in range(8):
        d = lake.day(w)
        over.append(sum(d.spilled))
        w = replace(w, fill=d.water[-1] / w.volume_mm3)
    # The surplus fills it a little further each day, until on the fifth it overflows at noon.
    assert over[:4] == [0, 0, 0, 0] and over[4] > 0 and over[6] == pytest.approx(over[7])
    assert lake.day(w).water[-1] / w.volume_mm3 == pytest.approx(w.fill, abs=1e-9)


def test_the_sun_needs_a_far_larger_lake_than_a_plant_that_never_stops():
    sun, steady = lake.fitted(PAGE), lake.fitted(replace(PAGE, source="steady"))
    assert sun is not None and steady is not None
    assert (sun.supply, sun.volume_mm3, sun.fill) == (1.13, 0.67, 0.38)
    assert (steady.supply, steady.volume_mm3, steady.fill) == (1.02, 0.10, 0.07)
    for w in (sun, steady):
        f = reservoir_figures(w)
        assert f.missing_gwh == 0 and f.spilled_gwh == 0 and f.end_fill >= w.fill
    # At the page's supply too: most of the steady plant's water goes up between ten at night and eight.
    even = lake.day(replace(PAGE, source="steady")).flow
    night = sum(q for i, q in enumerate(even) if q > 0 and (i < 96 or i >= 264))
    assert night > 0.75 * sum(q for q in even if q > 0)
    # The steady plant pumps by night, the sun by day.
    assert lake.day(steady).flow[36] > 0 > lake.day(sun).flow[36]
    assert lake.day(steady).flow[222] < 0 and lake.day(sun).flow[150] > 0


def test_a_narrow_pipe_loses_the_head_and_leaves_the_evening_dark():
    wide, narrow = reservoir_figures(PAGE), reservoir_figures(replace(PAGE, pipe_m=1.5))
    assert f"{_k(PAGE) * max(lake.day(PAGE).flow) ** 2:.0f}" == "5"
    thin = replace(PAGE, pipe_m=1.5)
    assert f"{_k(thin) * max(lake.day(thin).flow) ** 2:.0f}" == "113"
    assert f"{wide.most_mw:.0f}" == "370" and f"{narrow.most_mw:.0f}" == "61"
    assert narrow.missing_gwh > 0 and narrow.enough is None and lake.fitted(thin) is None
    # Seven in the evening: part of the town dark, though the lake is more than half full.
    evening = lake.day(thin)
    assert evening.missing[228] > 0 and evening.water[228] > 0.5 * thin.volume_mm3
    # Half as wide: the loss at the same flow is some thirty-seven times as large.
    assert f"{_k(thin) / _k(PAGE):.0f}" == "37"


def test_the_most_a_pipe_gives_is_where_a_third_of_the_head_is_lost():
    k = _k(PAGE)
    q = lake.most_flow(400.0, k)
    assert f"{q:.0f}" == "157" and k * q * q == pytest.approx(400 / 3, rel=1e-12)
    best = lake.turbine_mw(400.0, k, q)
    assert all(lake.turbine_mw(400.0, k, q * x) < best for x in (0.5, 0.9, 0.99, 1.01, 1.1, 1.5))


def test_the_town_s_and_the_sun_s_curves_average_one():
    for share in (lake.use_share, lambda h: lake.supply_share("sun", h), lambda h: lake.supply_share("steady", h)):
        mean = sum(share((i + 0.5) / 60) for i in range(1440)) / 1440
        assert mean == pytest.approx(1.0, rel=1e-6)
    assert f"{lake.supply_share('sun', 12):.2f}" == "3.14" and lake.supply_share("sun", 5) == 0
    assert (lake.SLOW, lake.SLOW_H, lake.FAST, lake.FAST_H, lake.STEPS) == (0.25, 16.0, 0.15, 7.5, 288)


def test_nant_de_drance_holds_what_its_operator_says():
    assert f"{lake.lake_gwh(NANT['mm3'], NANT['head_m']):.1f}" == "19.8"
    assert f"{NANT['gwh'] / (lake.HOUSEHOLD_KWH / 365):.1f}" == "1.6"  # millions of households, a day
    # The real shafts, two of them, are so wide that they cost not a metre of the head.
    k = lake.pipe_k(NANT["wide_m"], NANT["shaft_m"])
    assert f"{k * (NANT['flow'] / 2) ** 2:.1f}" == "0.8"
    assert f"{lake.MACHINE**2:.2f}" == "0.81"


def test_a_hundred_days_take_five_such_lakes():
    water = 100 * reservoir_figures(PAGE).used_gwh / lake.kwh_per_m3(400)
    assert f"{water:.0f}" == "126" and f"{water / NANT['mm3']:.0f}" == "5"


def test_an_empty_lake_by_night_leaves_the_whole_town_dark_and_beside_a_plant_a_part():
    def dark(w: lake.Works) -> tuple[int, int]:
        d = lake.day(w)
        steps = [(m, u) for m, u in zip(d.missing, d.used, strict=True) if m > 1e-6]
        return len(steps), sum(m >= u - 1e-6 for m, u in steps)

    some, whole = dark(replace(PAGE, volume_mm3=0.3))
    assert 0 < whole < some
    # A plant that never stops, at half the use: always a part, never the whole town.
    some, whole = dark(replace(PAGE, source="steady", supply=0.5, fill=0.0))
    assert some > 0 and whole == 0


def test_the_lake_that_neither_runs_dry_nor_over_grows_with_the_surplus():
    just, plenty = (reservoir_figures(replace(PAGE, supply=s)).needed_mm3 for s in (1.13, 2.0))
    assert f"{just:.2f}" == "0.65" and f"{plenty:.2f}" == "1.47"


def test_without_supply_the_lake_runs_dry_and_there_is_no_cycle():
    f = reservoir_figures(replace(PAGE, supply=0.0))
    assert f.cycle is None and f.end_fill == 0 and f.missing_gwh > 0 and f.spilled_gwh == 0


@pytest.mark.parametrize(
    ("values", "words"),
    [
        ({"homes": 10.0}, "a town has"),
        ({"supply": -0.1}, "is generated"),
        ({"source": "wind"}, "the source is"),
        ({"volume_mm3": 0.0}, "the lake holds"),
        ({"head_m": float("nan")}, "the head is"),
        ({"pipe_m": 0.0}, "the pipe is"),
        ({"fill": 1.1}, "empty to full"),
    ],
)
def test_what_is_no_plant_is_refused(values: dict[str, object], words: str):
    with pytest.raises(ValueError, match=words):
        lake.Works(**{**asdict(PAGE), **values})  # type: ignore[arg-type]


def test_the_checks_hold_and_say_what_their_words_say():
    found = {r.key: r for r in results("reservoir")}
    assert all(r.deviation <= r.tolerance for r in found.values())
    said = {key: f"{r.measured:.3g}" for key, r in found.items()}
    assert said == {
        "nant": "19.8",
        "cycle": "0.807",
        "town": "1.23",
        "friction": "54",
        "most": "370",
        "night": "0.102",
    }
