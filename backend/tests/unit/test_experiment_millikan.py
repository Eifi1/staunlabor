"""The oil drop's engine against the physics its page states.

Every figure in the page's sentences is asserted here: the first drop held at 3440 V
and falling 10.2 mm in 37 s; the drops' 4 to 22 billionths of a milligram; the helping
found shrinking from four to two to one over the first three drops, 1.60 after ten;
Millikan's viscosity 0.6 % and his charges 0.9 % lower, his own value 0.6 % low; Stokes's law alone
7 to 13 % too high; the Brownian scatter; three thousand series; the refusals; the checks.
"""

from __future__ import annotations

import math

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import millikan_figures
from staunlabor.domain.experiments import oil_drop as engine

pytestmark = pytest.mark.unit

#: Millikan's own value, 4.774·10⁻¹⁰ electrostatic units, C (Wikipedia, from his Nobel lecture).
MILLIKAN_C = 1.5924e-19


def helpings(seed: int, air: engine.Air = "1936") -> list[float | None]:
    """The helping found after each drop of a series."""
    charges = [engine.reckon(engine.held(d), air).charge_c for d in engine.drops(seed)]
    return [engine.helping_c(charges[: k + 1]) for k in range(len(charges))]


def test_the_page_starts_with_its_first_series_first_drop_sinking():
    first = engine.drops(engine.SEED)[0]
    start = engine.Setup()
    assert (start.radius_um, start.units) == (first.radius_um, first.units)
    f = millikan_figures(start)
    assert f.rise_m_s < 0 and not f.still
    assert engine.held(first).volts == 3440 and millikan_figures(engine.Setup(volts=3440)).still
    assert f"{f.fall_s:.0f}" == "37"


def test_a_drop_hangs_still_where_the_field_pulls_as_much_as_it_weighs():
    f = millikan_figures(engine.Setup(volts=3440))
    assert f.pull_n == pytest.approx(f.weight_n, rel=engine.STILL)
    assert f.weight_n == pytest.approx(4 * engine.E_C * f.balance_v / engine.GAP_M, rel=1e-12)
    twice = millikan_figures(engine.Setup(volts=4000))
    assert twice.rise_m_s > 0 and twice.pull_n == pytest.approx(2 * millikan_figures(engine.Setup()).pull_n)


def test_the_drops_weigh_4_to_22_billionths_of_a_milligram():
    # A newton over g is a kilogram, a million milligrams.
    light, heavy = (engine.weight_n(r * 1e-6) / engine.GRAVITY * 1e6 * 1e9 for r in engine.DRAWN_UM)
    assert (round(light), round(heavy)) == (4, 22)


def test_a_voltage_and_a_time_alone_give_the_drop_back():
    for radius_um, units in ((1.0, 1), (1.54, 4), (2.188, 16)):
        f = millikan_figures(engine.Setup(radius_um, units))
        told = engine.reckon(engine.Note(f.balance_v, f.fall_s), "1936")
        assert told.radius_m == pytest.approx(radius_um * 1e-6, rel=1e-12)
        assert told.weight_n == pytest.approx(f.weight_n, rel=1e-12)
        assert told.charge_c == pytest.approx(units * engine.E_C, rel=1e-12)


def test_the_first_drops_share_four_then_two_then_one_helping():
    found = helpings(engine.SEED)
    assert [d.units for d in engine.drops(engine.SEED)] == [4, 2, 5, 8, 2, 5, 7, 6, 1, 4]
    assert [round(h / engine.E_C) for h in found[:3]] == [4, 2, 1]
    assert all(round(h / engine.E_C) == 1 for h in found[2:])
    assert [f"{h * 1e19:.2f}" for h in found[:2]] == ["6.41", "3.20"]
    assert f"{found[-1] * 1e19:.2f}" == "1.60"


def test_ten_drops_find_the_elementary_charge_but_in_3_of_3000_series_whose_drops_all_carry_an_even_number():
    missed = 0
    for seed in range(1, 3001):
        series = engine.drops(seed)
        helping = engine.helping_c([engine.reckon(engine.held(d), "1936").charge_c for d in series])
        even = all(d.units % 2 == 0 for d in series)
        missed += even
        assert helping == pytest.approx((2 if even else 1) * engine.E_C, rel=0.01), seed
    assert missed == 3


def test_with_millikan_s_viscosity_every_charge_comes_out_nine_tenths_of_a_percent_low():
    assert f"{100 * (1 - engine.AIRS['1913'] / engine.AIRS['1936']):.1f}" == "0.6"
    for drop in engine.drops(engine.SEED):
        note = engine.held(drop)
        share = engine.reckon(note, "1913").charge_c / engine.reckon(note, "1936").charge_c
        assert f"{100 * (1 - share):.1f}" == "0.9"
    assert f"{helpings(engine.SEED, '1913')[-1] * 1e19:.2f}" == "1.59" == f"{MILLIKAN_C * 1e19:.2f}"
    assert f"{100 * (1 - MILLIKAN_C / engine.E_C):.1f}" == "0.6"


def test_what_the_page_says_of_millikan_s_paper():
    # 4.774·10⁻¹⁰ electrostatic units, 2.998·10⁹ of them to a coulomb.
    assert f"{4.774e-10 / 2.99792458e9 * 1e19:.3f}" == "1.592" == f"{MILLIKAN_C * 1e19:.3f}"
    # Goodstein's counts: published, complete, begun.
    published, complete, begun = 58, 75, 100
    assert published < complete < begun
    # The viscosity alone would make more than the whole gap.
    ratio = engine.AIRS["1913"] / engine.AIRS["1936"]
    assert 1 - ratio**1.5 > 1 - MILLIKAN_C / engine.E_C
    assert f"{engine.SLIP_M * 1e6:.3f}" == "0.082" and f"{engine.KT_J * 1e21:.2f}" == "4.09"


def test_stokes_s_law_alone_puts_the_page_s_drops_7_to_13_percent_too_high():
    too_high = []
    for radius_um in (1.0, 1.8):
        f = millikan_figures(engine.Setup(radius_um, 5))
        note = engine.Note(f.balance_v, f.fall_s)
        too_high.append(engine.reckon(note, "1936", slip=False).charge_c / engine.reckon(note, "1936").charge_c)
        assert 1 + engine.SLIP_M / (radius_um * 1e-6) == pytest.approx(1.082 if radius_um == 1.0 else 1.046, abs=5e-4)
    assert [round(100 * (x - 1)) for x in too_high] == [13, 7]


def test_brownian_motion_scatters_a_fall_by_at_most_half_a_percent():
    spreads = {}
    for radius_um in engine.DRAWN_UM:
        calm, late = (engine.reading_s(engine.Drop(radius_um, 5, j)) for j in (0.0, 1.0))
        spreads[radius_um] = 100 * (late / calm - 1)
        # Einstein's D = kT/(6πηa), slip counted.
        radius = radius_um * 1e-6
        d = engine.KT_J / (6 * math.pi * engine.AIRS["1936"] * radius) * (1 + engine.SLIP_M / radius)
        assert late - calm == pytest.approx(calm * math.sqrt(2 * d * calm) / engine.WAY_M, rel=1e-9)
    assert f"{spreads[1.0]:.1f}" == "0.5" and f"{spreads[1.8]:.1f}" == "0.2"


def test_a_series_is_what_the_battery_can_hold():
    for seed in range(1, 200):
        series = engine.drops(seed)
        assert len(series) == engine.DROPS
        for drop in series:
            assert 1.0 <= drop.radius_um <= 1.8 and 1 <= drop.units <= 9
            assert 1000 <= engine.balance_v(drop.radius_um * 1e-6, drop.units) <= 5000
            assert abs(drop.jitter) <= math.sqrt(3)
            volts = engine.held(drop).volts
            assert volts % 10 == 0 and millikan_figures(engine.Setup(drop.radius_um, drop.units, volts)).still


def test_no_charges_and_charges_without_a_common_part_give_no_helping():
    assert engine.helping_c([]) is None
    assert engine.helping_c([3.0]) == 3.0
    assert engine.helping_c([4.0, 6.0]) == pytest.approx(2.0)
    assert engine.helping_c([2.8, 2.0, 2.1, 1.9, 2.1, 2.8]) is None


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"radius_um": 0.9}, "1 to 2.5"),
        ({"radius_um": math.nan}, "1 to 2.5"),
        ({"units": 0}, "1 to 20"),
        ({"units": 2.5}, "1 to 20"),
        ({"volts": 5301.0}, "0 to 5300"),
        ({"volts": -1.0}, "0 to 5300"),
        ({"air": "2000"}, "1936 or of 1913"),
    ],
)
def test_a_setup_outside_the_page_s_is_refused(change, words):
    with pytest.raises(ValueError, match=words):
        engine.Setup(**change)


def test_no_charge_without_a_voltage_and_a_time_and_no_series_from_a_bad_seed():
    for volts, fall_s in ((0.0, 30.0), (3000.0, 0.0)):
        with pytest.raises(ValueError, match="above naught"):
            engine.reckon(engine.Note(volts, fall_s), "1936")
    for seed in (-1, 2**32):
        with pytest.raises(ValueError, match="whole number"):
            engine.drops(seed)


def test_the_checks_hold_and_say_what_they_say():
    by_key = {r.key: r for r in results("millikan")}
    assert list(by_key) == ["fall", "slip", "hold", "helping", "old"]
    for r in by_key.values():
        assert r.deviation <= r.tolerance, r.key
    assert f"{by_key['fall'].measured * 1e3:.3f}" == "0.542" and f"{by_key['fall'].expected * 1e3:.3f}" == "0.545"
    assert f"{by_key['hold'].expected:.0f}" == "2484" and f"{by_key['hold'].measured:.0f}" == "2467"
    assert f"{by_key['slip'].expected:.3f}" == "1.060" and f"{by_key['slip'].measured:.3f}" == "1.057"
