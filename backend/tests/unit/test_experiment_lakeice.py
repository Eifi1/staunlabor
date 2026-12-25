"""The whistling lake against the physics its page states: the start's whistle, tone and bang; the closed speeds against the
dispersion's slope; pitch by thickness and length by distance; the reading back; five drilled thicknesses; what a thick plate and
softer ice would change; the refusals; the checks.
"""

from __future__ import annotations

import math
from itertools import pairwise

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import singing_ice as engine

pytestmark = pytest.mark.unit

PAGE = engine.Crack()
#: The ice at every hole, cm, in the data set's notes (doi:10.18710/C2ONEX).
DRILLED_CM = {
    "storvatnet": (18.0, 18.0, 18.0),
    "langvannet": (22.0, 22.5, 22.0, 22.5, 22.5, 22.0),
    "kraakskarvatnet": (24.5, 25.5),
}


def _omega(k: float, h: float) -> float:
    """Romeyn et al. 2021, equation 11, the water deep."""
    d = engine.YOUNG_PA * h**3 / (12 * (1 - engine.POISSON**2))
    return math.sqrt((d * k**5 / 1000 + 9.81 * k) / (k * h * 917 / 1000 + 1))


def _omega_thick(k: float, h: float) -> float:
    """The same with Mindlin's plate, which also shears (factor 5/6) and turns: the lower root of its two."""
    shear = 5 / 6 * engine.YOUNG_PA / (2 * (1 + engine.POISSON)) * h
    bend = engine.YOUNG_PA * h**3 / (12 * (1 - engine.POISSON**2)) * k * k + shear
    mass, turn = 917 * h + 1000 / k, 917 * h**3 / 12
    push = shear * k * k + 9810
    a, b, c = mass * turn, -(mass * bend + turn * push), push * bend - (shear * k) ** 2
    return math.sqrt((-b - math.sqrt(b * b - 4 * a * c)) / (2 * a))


def _slope(omega, k: float, h: float) -> float:
    return (omega(k * 1.0001, h) - omega(k * 0.9999, h)) / (0.0002 * k)


def test_the_page_s_crack_whistles_down_to_311_hz_and_the_bang_comes_last():
    f = engine.figures(PAGE)
    assert (PAGE.distance_m, PAGE.thickness_cm) == (200.0, 10.0)
    assert f"{f.top_hz:.0f} {f.tone_hz:.0f}" == "1137 311"
    assert f"{f.top_s:.2f} {f.tone_s:.2f} {f.air_s:.2f}" == "0.13 0.26 0.61"
    assert f"{f.whistle_s:.2f} {f.steady_s:.2f}" == "0.13 0.35"
    assert f"{f.top_m_s:.0f} {f.tone_m_s:.0f}" == "1539 764"
    assert f"{f.tone_m_s / engine.AIR_M_S:.1f}" == "2.3"
    # "Nearly two octaves".
    assert 1.8 < math.log2(f.top_hz / f.tone_hz) < 2


@pytest.mark.parametrize("cm", [4.0, 10.0, 50.0])
@pytest.mark.parametrize("share", [0.0, 0.4, 1.0])
def test_the_tones_run_as_the_paper_s_dispersion_says(cm, share):
    hz, s = engine.whistle(engine.Crack(100.0, cm), share)
    h = cm / 100
    low, high = 1e-3, 1e3
    for _ in range(200):
        k = math.sqrt(low * high)
        low, high = (k, high) if _omega(k, h) < 2 * math.pi * hz else (low, k)
    assert 100 / s == pytest.approx(_slope(_omega, k, h), rel=1e-6)
    if share == 1:
        assert 2 * math.pi * hz / k == pytest.approx(engine.AIR_M_S, rel=1e-9)
    if share == 0:
        assert 2 * math.pi / k == pytest.approx(6 * h, rel=1e-9)


def test_high_tones_arrive_before_low_ones_and_the_bang_after_all():
    for crack in (PAGE, engine.Crack(10.0, 50.0), engine.Crack(2000.0, 4.0)):
        tones = [engine.whistle(crack, i / 20) for i in range(21)]
        assert all(a[0] > b[0] and a[1] < b[1] for a, b in pairwise(tones))
        assert tones[-1][1] < engine.figures(crack).air_s


def test_the_pitch_tells_the_thickness_and_the_length_the_distance():
    """Frequency times thickness is 31 Hz·m in every ice; the lengths do not heed the thickness, nor the pitch the distance."""
    for cm in (4.0, 5.0, 10.0, 20.0, 50.0):
        f = engine.figures(engine.Crack(200.0, cm))
        assert f"{f.tone_hz * cm / 100:.1f}" == "31.1"
        assert (f.whistle_s, f.steady_s) == pytest.approx(
            (engine.figures(PAGE).whistle_s, engine.figures(PAGE).steady_s), rel=1e-4
        )
    assert f"{engine.figures(engine.Crack(200.0, 5.0)).tone_hz:.0f}" == "623"
    assert f"{engine.figures(engine.Crack(200.0, 20.0)).tone_hz:.0f}" == "156"
    far, near = engine.figures(engine.Crack(1000.0, 10.0)), engine.figures(engine.Crack(10.0, 10.0))
    assert far.tone_hz == near.tone_hz == engine.figures(PAGE).tone_hz
    assert f"{far.whistle_s:.2f}" == "0.66" and f"{1000 * near.whistle_s:.0f}" == "7"


def test_the_last_wave_is_ten_and_a_half_thicknesses_long():
    f = engine.figures(PAGE)
    assert f"{engine.AIR_M_S / f.tone_hz:.2f}" == "1.06"
    assert f"{2 * math.pi * f.tone_hz / engine.AIR_M_S * 0.1:.3f}" == "0.595"
    # Two metres of water count as deep even under 50 cm of ice.
    assert 1 / math.tanh(2 * math.pi * engine.figures(engine.Crack(200.0, 50.0)).tone_hz / 329 * 2) < 1.02


def test_the_crack_is_read_back_from_its_last_tone_and_how_long_it_stands():
    for crack in (PAGE, engine.Crack(50.0, 4.0), engine.Crack(2000.0, 50.0)):
        f = engine.figures(crack)
        got = engine.read(f.tone_hz, f.steady_s)
        assert got.thickness_cm == pytest.approx(crack.thickness_cm, rel=1e-9)
        assert got.distance_m == pytest.approx(crack.distance_m, rel=1e-9)
    # A second of standing tone is 578 m, in any ice.
    assert f"{engine.read(300.0, 1.0).distance_m:.0f}" == "578"
    assert f"{engine.read(195.0, 0.5).distance_m:.0f}" == "289"


def test_five_thicknesses_drilled_at_eleven_holes_agree_within_nine_percent_and_no_better():
    off = [engine.read(hz, 0.5).thickness_cm / cm - 1 for _, cm, hz, _ in engine.HOLES]
    assert 0.08 < max(map(abs, off)) < 0.09
    assert min(off) < 0 < max(off)
    assert sum(map(len, DRILLED_CM.values())) == 11
    assert [(lake, cm) for lake, cm, *_ in engine.HOLES] == [
        (lake, cm) for lake, holes in DRILLED_CM.items() for cm in sorted(set(holes))
    ]
    counts = [count for *_, count in engine.HOLES]
    assert (min(counts), max(counts)) == (101, 211) and len({lake for lake, *_ in engine.HOLES}) == 3
    # 22 and 25.5 cm sang the same tone, 131 Hz: read as 23.8 cm.
    assert {cm for _, cm, hz, _ in engine.HOLES if hz == 131.0} == {22.0, 25.5}
    assert f"{engine.read(131.0, 0.5).thickness_cm:.1f}" == "23.8"


def test_a_plate_that_also_shears_whistles_a_fifth_shorter_and_ends_five_percent_higher():
    h = 0.1
    low, high = 1.0, 50.0
    for _ in range(100):
        k = (low + high) / 2
        low, high = (k, high) if _omega_thick(k, h) / k < engine.AIR_M_S else (low, k)
    tone_hz = _omega_thick(k, h) / (2 * math.pi)
    f = engine.figures(PAGE)
    assert f"{100 * (tone_hz / f.tone_hz - 1):.0f}" == "5"
    whistle = 200 / _slope(_omega_thick, k, h) - 200 / _slope(_omega_thick, 2 * math.pi / 0.6, h)
    assert whistle / f.whistle_s == pytest.approx(0.8, abs=0.02)


def test_ice_a_tenth_softer_ends_four_percent_higher(monkeypatch):
    stiff = engine.figures(PAGE).tone_hz
    monkeypatch.setattr(engine, "YOUNG_PA", 0.9 * engine.YOUNG_PA)
    assert f"{100 * (engine.figures(PAGE).tone_hz / stiff - 1):.0f}" == "4"


def test_what_lies_outside_is_refused():
    for bad in ({"distance_m": 5.0}, {"distance_m": math.nan}, {"thickness_cm": 60.0}):
        with pytest.raises(ValueError, match=" is "):
            engine.Crack(**bad)
    with pytest.raises(ValueError, match="between its top"):
        engine.whistle(PAGE, 1.1)
    for tone, steady in ((50.0, 1.0), (900.0, 1.0), (300.0, 0.0), (300.0, math.inf)):
        with pytest.raises(ValueError, match=" is "):
            engine.read(tone, steady)


def test_the_checks_hold():
    found = {r.key: r for r in results("lakeice")}
    assert list(found) == ["film", "quake", "storvatnet", "langvannet", "kraakskarvatnet", "lead"]
    assert all(r.deviation <= r.tolerance for r in found.values())
    read = {
        key: f"{found[key].measured:.1f}" for key in ("film", "quake", "storvatnet", "langvannet", "kraakskarvatnet")
    }
    assert list(read.values()) == ["4.3", "16.0", "19.0", "24.1", "23.6"]
    assert f"{found['lead'].measured:.3f}" == "0.173"
