"""The treasure in the sand (metaldetector): the answers' lengths against a disc cut into rings and a coil's field summed by hand, and
every figure the page's texts state."""

from __future__ import annotations

import math
from dataclasses import replace

import pytest

from staunlabor.domain.checks import metaldetector as checks
from staunlabor.domain.experiments import metal_detector as engine

PAGE = engine.Setup()


def of(find: str, **change: float) -> engine.Figures:
    return engine.figures(replace(PAGE, find=find, **change))


def slowest_of_rings(count: int = 60) -> float:
    """The slowest current of a thin disc cut into rings, as a share of μ₀σad: L·i = τ·R·i by repeated multiplication."""
    width = 1 / count
    middles = [(k + 0.5) * width for k in range(count)]

    def mutual(a: float, b: float) -> float:
        # Two rings in one plane, by the coil's own field formula's elliptic integrals; a ring with itself as a flat strip.
        if a == b:
            return a * (math.log(8 * a / (0.22313 * width)) - 2)
        m = 4 * a * b / (a + b) ** 2
        k, e = engine._elliptic(m)
        return (a + b) / 2 * ((2 - m) * k - 2 * e)

    rows = [[mutual(a, b) for b in middles] for a in middles]
    resistance = [2 * math.pi * a / width for a in middles]
    current, tau = middles, 0.0
    for _ in range(60):
        after = [
            sum(x * i for x, i in zip(row, current, strict=True)) / r for row, r in zip(rows, resistance, strict=True)
        ]
        tau = max(after)
        current = [i / tau for i in after]
    return tau


def test_the_disc_s_slowest_current_agrees_with_a_disc_cut_into_rings():
    assert slowest_of_rings() == pytest.approx(1 / (2 * math.pi * engine.POLES[0]), rel=0.01)


def test_the_table_s_thirty_currents_carry_the_whole_magnet():
    assert sum(share for share, _ in engine.currents("silver")[1]) == pytest.approx(1, abs=1e-4)
    assert f"{engine.currents('silver')[1][0][0]:.0%}" == "72%"


@pytest.mark.parametrize(
    ("side", "depth", "coil"), [(0.0, 0.15, 0.25), (0.1, 0.15, 0.25), (0.25, 0.05, 0.5), (0.5, 0.5, 0.15)]
)
def test_the_coil_s_field_is_biot_and_savart_s_summed_round_the_wire(side, depth, coil):
    b, n = coil / 2, 2000
    total = 0.0
    for k in range(n):
        turn = 2 * math.pi * k / n
        total += b * (b - side * math.cos(turn)) / (b * b + side**2 - 2 * b * side * math.cos(turn) + depth**2) ** 1.5
    expected = engine.MU0 * engine.TURNS * engine.CURRENT_A / (4 * math.pi) * total * 2 * math.pi / n
    assert engine.field_t(coil, side, depth) == pytest.approx(expected, rel=1e-9)
    assert engine.field_t(coil, -side, depth) == engine.field_t(coil, side, depth)


def test_the_voltage_carries_the_whole_magnet_away():
    # Summed over all time, in steps that grow with it, (B/I)·|dm/dt| gives (B/I)·m.
    low, high, n = math.log(1e-6), math.log(1e4), 4000
    step = (high - low) / n
    times = [math.exp(low + (k + 0.5) * step) for k in range(n)]
    total = sum(engine.voltage_uv(PAGE, t) * t * step for t in times)
    f = engine.figures(PAGE)
    assert total * 1e-12 == pytest.approx(f.field_mt * 1e-3 / 2 * f.moment_uam2 * 1e-6, rel=1e-3)


def test_how_long_the_five_finds_answer():
    assert [f"{of(find).tau_us:.1f}" for find in ("silver", "franc", "pull", "gold", "foil")] == [
        "205.1",
        "12.1",
        "19.7",
        "15.6",
        "2.6",
    ]
    assert [f"{of(find).measured_us:.1f}" for find in ("silver", "franc", "pull", "gold", "foil")] == [
        "72.2",
        "11.6",
        "19.7",
        "15.6",
        "2.6",
    ]
    # Seventeen times as long, for the same coin in the other metal.
    assert of("silver").tau_us / of("franc").tau_us == pytest.approx(17)


def test_today_s_franc_is_louder_at_first_and_sooner_gone():
    assert [f"{of(find).early_uv:.0f}" for find in ("silver", "franc", "pull")] == ["32", "88", "69"]
    assert [f"{of(find).late_uv:.0f}" for find in ("silver", "franc", "pull")] == ["22", "10", "19"]
    assert engine.voltage_uv(PAGE, 100) > 13
    # The page rounds the silver franc's two that rest on the voltage at 15 µs, when its current is still on its way inwards.
    assert (round(of("silver").measured_us, -1), round(of("silver").early_uv, -1)) == (70, 30)
    assert all(engine.voltage_uv(replace(PAGE, find=find), 100) < 1 for find in ("franc", "pull", "gold", "foil"))


def test_whoever_mutes_the_ring_pull_loses_the_franc_and_the_ring():
    assert [of(find, reject_us=25.0).passes for find in engine.FINDS] == [True, False, False, False, False]
    assert of("pull").passes and not of("foil", reject_us=5.0).passes and of("franc", reject_us=5.0).passes
    # Only a limit near the slider's end silences the silver franc as well.
    assert of("silver", reject_us=72.0).passes and not of("silver", reject_us=73.0).passes


def test_the_signal_falls_steeply_with_the_depth():
    ratio = of("silver", depth_m=0.2).early_uv / of("silver", depth_m=0.4).early_uv
    assert f"{ratio:.0f}" == "31"
    # Far below, the sixth power: twice as deep, 64 times less.
    deep = [engine.field_t(0.15, 0, z) ** 2 for z in (5.0, 10.0)]
    assert deep[0] / deep[1] == pytest.approx(64, rel=1e-3)
    assert [f"{100 * of(find).deepest_m:.0f}" for find in engine.FINDS] == ["23", "29", "28", "29", "21"]
    assert [f"{100 * of('silver', coil_m=c).deepest_m:.0f}" for c in (0.15, 0.25, 0.5)] == ["17", "23", "34"]
    # A wide coil hears deeper, but is weaker close by.
    assert of("silver", coil_m=0.5, depth_m=0.05).early_uv < of("silver", depth_m=0.05).early_uv


@pytest.mark.parametrize("find", engine.FINDS)
def test_at_its_deepest_a_find_is_just_heard(find):
    f = of(find)
    assert of(find, depth_m=f.deepest_m).early_uv == pytest.approx(engine.LEAST_UV)
    assert of(find, depth_m=f.deepest_m - 1e-6).heard and not of(find, depth_m=f.deepest_m + 1e-6).heard


def test_a_find_too_small_for_the_coil_is_never_heard_at_any_depth(monkeypatch):
    monkeypatch.setitem(engine.FINDS, "foil", ("disc", 0.002, 15e-6, 2.65e-8))
    assert of("foil").deepest_m == 0


def test_the_tone_is_higher_the_longer_the_answer():
    assert [f"{of(find).tone_hz:.0f}" for find in ("silver", "pull", "gold", "franc", "foil")] == [
        "591",
        "308",
        "275",
        "236",
        "112",
    ]


def test_the_current_needs_some_time_to_reach_the_silver_franc_s_middle():
    # μ₀σd²/π², left out of the model and said.
    assert f"{1e6 * engine.MU0 * 0.00155**2 / (2.0e-8 * math.pi**2):.0f}" == "15"


@pytest.mark.parametrize(
    "change",
    [
        {"find": "lead"},
        {"depth_m": 0.04},
        {"depth_m": 0.51},
        {"side_m": 0.6},
        {"coil_m": 0.1},
        {"reject_us": -1},
        {"depth_m": math.nan},
    ],
)
def test_refuses_what_the_page_cannot_ask(change):
    with pytest.raises(ValueError):
        replace(PAGE, **change)


def test_refuses_the_moment_of_switching_off():
    with pytest.raises(ValueError):
        engine.voltage_uv(PAGE, 0)


@pytest.mark.parametrize("case", checks.CASES, ids=lambda case: case.key)
def test_the_check_cases_agree(case):
    assert case.measured() == pytest.approx(case.expected(), rel=case.tolerance)


def test_the_check_cases_words_have_these_figures():
    values = {case.key: case.expected() for case in checks.CASES}
    assert f"{values['disc']:.0f}" == "205" and f"{values['ring']:.1f}" == "19.7" and values["metal"] == 17
    assert (
        f"{values['field']:.3f}" == "0.053"
        and f"{values['moment']:.0f}" == "175"
        and f"{values['depth']:.1f}" == "31.5"
    )
