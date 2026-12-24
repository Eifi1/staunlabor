"""Two coils and no wire between: the engine, its checks and every figure the page's prose states."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks.transformer import CASES
from staunlabor.domain.experiments import coupled_coils as engine
from staunlabor.domain.experiments.coupled_coils import Setup, battery, mains, moment

PAGE = Setup()
#: The page's sliders' ends.
ENDS = [
    Setup(n1=n1, n2=n2, gap_mm=gap, load_ohm=load)
    for n1 in (100.0, 2400.0)
    for n2 in (10.0, 2400.0)
    for gap in (0.0, 20.0)
    for load in (10.0, 10_000.0)
]
#: Iron alloys used in transformers saturate at 1.6 to 2.2 T (Wikipedia, "Saturation (magnetic)").
SATURATES_T = 1.6
#: Chargers by the Qi standard work at 87 to 205 kHz, typically (Wikipedia, "Inductive charging").
QI_KHZ = (87, 205)
#: "The efficiency of typical distribution transformers is between about 98 and 99 percent" (Wikipedia, "Transformer").
GRID_PERCENT = (98, 99)


def test_twice_the_turns_nearly_double_the_voltage() -> None:
    f = mains(PAGE)
    assert f.promised_v == 12
    assert f.lamp_v == pytest.approx(11.4, abs=0.05)
    assert f.i1_a * 1000 == pytest.approx(26, abs=0.5) and f.i2_a * 1000 == pytest.approx(11.4, abs=0.05)
    assert f.source_w == pytest.approx(0.137, abs=0.0005) and f.lamp_w == pytest.approx(0.130, abs=0.0005)
    assert 100 * f.share == pytest.approx(95, abs=0.5)
    assert 100 * f.coupling == pytest.approx(99.3, abs=0.05)
    half = mains(replace(PAGE, n2=300.0))
    assert half.promised_v == 3 and half.lamp_v == pytest.approx(2.96, abs=0.005)


def test_a_brighter_lamp_pulls_the_voltage_down() -> None:
    f = mains(replace(PAGE, load_ohm=100.0))
    assert f.lamp_v == pytest.approx(8.2, abs=0.05)
    assert f.i1_a > 6 * mains(PAGE).i1_a


def test_more_turns_give_more_voltage_by_the_turns_alone_and_less_current_than_on_the_left() -> None:
    # A gap, or a lamp of low resistance, pulls the voltage down.
    assert mains(replace(PAGE, gap_mm=20.0)).lamp_v < engine.VOLTS < mains(PAGE).lamp_v
    dim, bright = (mains(replace(PAGE, n2=n2, load_ohm=10.0)).lamp_v for n2 in (600.0, 1200.0))
    assert (f"{dim:.1f}", f"{bright:.1f}") == ("2.4", "2.0")
    # The lamp is a resistance: rewound, it gets more of both; the smaller current is the one against the left.
    even, more = mains(replace(PAGE, n2=600.0)), mains(PAGE)
    assert more.i2_a > even.i2_a and more.i2_a < more.i1_a


def test_the_iron_pulled_apart() -> None:
    f = mains(replace(PAGE, gap_mm=20.0))
    assert f.lamp_v == pytest.approx(5.7, abs=0.05)
    assert f.i1_a * 1000 == pytest.approx(517, abs=0.5)
    assert f.i1_a / mains(PAGE).i1_a == pytest.approx(20, abs=0.5)
    assert 100 * f.share == pytest.approx(1.7, abs=0.05)
    assert f.i1_a**2 * 600 * engine.OHM_PER_TURN / f.source_w > 0.98
    # Two gaps of a millimetre hold the flux up as two metres of this iron would.
    assert pytest.approx(2) == 2e-3 * engine.MU_R
    assert engine.shared_h(1.0) == pytest.approx(engine.MU_0 * engine.IRON_M2 / (2.48 / 1000))
    shares = [mains(replace(PAGE, gap_mm=g)).share for g in (0.0, 0.5, 1.0, 5.0, 20.0)]
    assert shares == sorted(shares, reverse=True)


def test_the_battery_gives_a_flash_and_then_nothing() -> None:
    b = battery(PAGE)
    assert b.flash_v == pytest.approx(11.4, abs=0.05)
    assert b.flash_s * 1000 == pytest.approx(0.65, abs=0.005)
    assert b.fade_s == pytest.approx(0.22, abs=0.005)
    assert b.iron_t == pytest.approx(1.3, abs=0.01)
    assert b.end_a == pytest.approx(0.83, abs=0.005) and b.end_w == pytest.approx(5)
    late = moment(PAGE, "battery", 3.0)
    assert late.lamp_v < 1e-4 and late.i1_a == pytest.approx(b.end_a, rel=1e-5)
    assert late.flux_uwb == pytest.approx(b.flux_uwb, rel=1e-5)
    assert b.flux_uwb == pytest.approx(2094, abs=0.5) and mains(PAGE).flux_uwb == pytest.approx(43, abs=0.5)
    assert b.flux_uwb / mains(PAGE).flux_uwb == pytest.approx(48, abs=0.5)


@pytest.mark.parametrize("setup", [PAGE, *ENDS])
def test_next_to_no_voltage_is_left_when_the_page_says_so(setup: Setup) -> None:
    """The page calls the flash over ``ln 100`` fading times after its height: about a hundredth of it is left."""
    b = battery(setup)
    over = moment(setup, "battery", b.flash_s + math.log(100) * b.fade_s)
    assert 0.0099 < over.lamp_v / b.flash_v < 0.013
    assert over.lamp_v < 0.25 * engine.VOLTS


@pytest.mark.parametrize("setup", [PAGE, *ENDS])
def test_the_iron_never_saturates_and_the_power_adds_up(setup: Setup) -> None:
    f, b = mains(setup), battery(setup)
    assert f.iron_t < b.iron_t or setup.gap_mm > 0
    assert max(f.iron_t, b.iron_t) < 1.31 < SATURATES_T
    heat = f.i1_a**2 * setup.n1 * engine.OHM_PER_TURN + f.i2_a**2 * setup.n2 * engine.OHM_PER_TURN
    assert f.source_w == pytest.approx(f.lamp_w + heat)
    assert 0 < f.share < 1 and f.lamp_v < f.promised_v
    assert 0 < b.flash_v < setup.n2 / setup.n1 * engine.VOLTS


@pytest.mark.parametrize("setup", [PAGE, *ENDS])
@pytest.mark.parametrize("source", ["mains", "battery"])
def test_every_moment_obeys_both_circuits(setup: Setup, source: str) -> None:
    c = engine.circuit(setup)
    slow, fast = engine.rates(c)
    assert 0 < slow < fast
    t = 0.0123 if source == "mains" else 0.4 / slow
    h = 1e-4 / (engine.OMEGA if source == "mains" else slow)
    before, now, after = (moment(setup, source, at) for at in (t - h, t, t + h))
    d1, d2 = (after.i1_a - before.i1_a) / (2 * h), (after.i2_a - before.i2_a) / (2 * h)
    # Each circuit's terms, against the largest of them.
    left = (c.r1 * now.i1_a, c.l1 * d1, -c.m * d2)
    right = (c.r2 * now.i2_a, c.l2 * d2, -c.m * d1)
    assert sum(left) == pytest.approx(now.source_v, abs=1e-5 * (engine.VOLTS + max(map(abs, left))))
    assert sum(right) == pytest.approx(0, abs=1e-5 * max(map(abs, right)))


def test_the_moments_begin_where_they_should() -> None:
    assert moment(PAGE, "battery", 0.0) == engine.Moment(6.0, 0.0, 0.0, 0.0, 0.0)
    assert moment(PAGE, "mains", 0.0).source_v == 0
    peak = max(moment(PAGE, "mains", k / 50_000).lamp_v for k in range(1000))
    assert peak == pytest.approx(math.sqrt(2) * mains(PAGE).lamp_v, rel=1e-4)
    top = max(moment(PAGE, "mains", k / 50_000).flux_uwb for k in range(1000))
    assert top == pytest.approx(mains(PAGE).flux_uwb, rel=1e-4)
    c = engine.circuit(PAGE)
    assert c.rest == pytest.approx(c.l1 * c.l2 - c.m**2)


def test_the_figures_told_beside_the_model() -> None:
    assert pytest.approx(0.012) == engine.OHM_PER_TURN
    assert 1000 * (600 / 1200) ** 2 == 250
    # Faraday's ring: seven eighths of an inch thick, six inches across.
    assert pytest.approx(15, abs=0.5) == 6 * 2.54 and pytest.approx(22, abs=0.5) == 7 / 8 * 25.4
    # At 100 kHz the flux changes 2000 times as fast as at 50 Hz.
    assert QI_KHZ[0] < 100 < QI_KHZ[1] and 100e3 / engine.FREQ_HZ == 2000
    assert 100 * mains(PAGE).share < GRID_PERCENT[0]


@pytest.mark.parametrize(
    ("change", "words"),
    [
        ({"n1": 0.0}, "a coil has"),
        ({"n2": math.nan}, "a coil has"),
        ({"gap_mm": -1.0}, "the gap is"),
        ({"gap_mm": 51.0}, "the gap is"),
        ({"load_ohm": 0.0}, "the lamp has"),
    ],
)
def test_the_engine_refuses_what_it_does_not_model(change: dict[str, float], words: str) -> None:
    with pytest.raises(ValueError, match=words):
        replace(PAGE, **change)


def test_a_moment_before_the_start_and_an_unknown_source_are_refused() -> None:
    with pytest.raises(ValueError, match="naught or later"):
        moment(PAGE, "battery", -0.1)
    with pytest.raises(ValueError, match="mains or battery"):
        moment(PAGE, "wind", 0.0)


def test_the_checks_hold_and_say_what_the_page_says() -> None:
    worked = {c.key: c.expected() for c in CASES}
    assert worked == {
        "pole": 50.0,
        "currents": 2.0,
        "seen": pytest.approx(0.144),
        "emf": pytest.approx(45.0, abs=0.05),
        "idle": pytest.approx(62.9, abs=0.05),
        "flash": pytest.approx(11.39, abs=0.005),
    }
    for c in CASES:
        assert c.measured() == pytest.approx(c.expected(), rel=c.tolerance), c.key
    came = {c.key: c.measured() for c in CASES}
    assert came["pole"] == pytest.approx(50.4, abs=0.05)
    assert came["currents"] == pytest.approx(2.02, abs=0.005)
    assert came["seen"] == pytest.approx(0.137, abs=0.0005)
    assert came["emf"] == pytest.approx(44.7, abs=0.05)
