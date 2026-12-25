"""Smoke swallows the current: every figure the page's prose states, and the model against its own limits.

The words themselves are read here too: the numbers asserted below stand in the seven catalogues.
"""

from __future__ import annotations

import json
import math
from pathlib import Path

import pytest

from staunlabor.domain.checks import results
from staunlabor.domain.experiments import smoke_detector as engine
from staunlabor.domain.experiments.smoke_detector import Smoke, figures

pytestmark = pytest.mark.unit

LOCALES = Path(__file__).resolve().parents[3] / "frontend/src/shared/i18n/locales/exhibits/smokealarm"
WITH_COMMA = ("es", "fr", "it", "hu")
#: The two fires' buttons, µm.
FLAMES, EMBERS = 0.2, 1.0
#: What Mulholland and Liu measured (1980): the ion alarms' powers of the size, the light alarms' below 0.5 µm; at 0.58 µm the
#: ion alarm R-2 "requires four times the concentration to reach the alarm point compared to S-2".
ION_POWERS, LIGHT_POWERS, MEASURED_TIMES = (1.1, 0.81), (4, 5), 4
#: Where they give the peak of the smoke's mass, µm: with flames, and smouldering.
FLAMES_UM, EMBERS_UM = (0.1, 0.3), (0.5, 1.5)
#: NIST's answers on its Home Smoke Alarm Tests: "on average 30 minutes earlier".
EARLIER_MIN = 30
#: The elementary charge, C.
CHARGE_C = 1.602176634e-19


def test_the_page_starts_in_nearly_clean_air_and_both_are_silent():
    f = figures(Smoke())
    assert Smoke(FLAMES, 0.1, 23.0) == Smoke()
    assert not f.ion_sounds and not f.light_sounds and f.current_left > 0.99 and f.light_share < 0.01


def test_in_the_fine_smoke_of_flames_the_ion_alarm_needs_5_5_and_the_light_alarm_47():
    f = figures(Smoke(FLAMES))
    assert f"{f.ion_alarm_mg:.1f}" == "5.5" and f"{f.light_alarm_mg:.0f}" == "47"
    assert FLAMES_UM[0] < FLAMES < FLAMES_UM[1]


def test_in_the_coarse_smoke_of_embers_the_light_alarm_needs_0_6_and_the_ion_alarm_137():
    f = figures(Smoke(EMBERS))
    assert f"{f.light_alarm_mg:.1f}" == "0.6" and f"{f.ion_alarm_mg:.0f}" == "137"
    assert EMBERS_UM[0] < EMBERS < EMBERS_UM[1]


@pytest.mark.parametrize(("drop", "even"), [(23.0, "0.30"), (5.0, "0.41"), (50.0, "0.25")])
def test_the_draw_moves_with_the_ion_alarms_threshold(drop, even):
    size = figures(Smoke(drop_pct=drop)).even_um
    assert f"{size:.2f}" == even
    finer, coarser = figures(Smoke(size * 0.99, drop_pct=drop)), figures(Smoke(size * 1.01, drop_pct=drop))
    assert finer.ion_alarm_mg < finer.light_alarm_mg and coarser.ion_alarm_mg > coarser.light_alarm_mg


def test_there_is_one_draw_on_the_whole_track():
    sizes = [0.05 * 26 ** (k / 200) for k in range(201)]
    for drop in (5.0, 23.0, 50.0):
        first = [engine.ion_alarm_mg(s, drop) < engine.light_alarm_mg(s) for s in sizes]
        assert first == sorted(first, reverse=True) and first[0] and not first[-1]


def test_an_alarm_sounds_where_its_mass_says_and_not_before():
    for size in (0.1, 0.2, 0.3, 0.6, 1.3):
        ion, light = engine.ion_alarm_mg(size, 23.0), engine.light_alarm_mg(size)
        assert figures(Smoke(size, ion * 1.0001)).ion_sounds and not figures(Smoke(size, ion * 0.9999)).ion_sounds
        assert figures(Smoke(size, ion)).current_left == pytest.approx(0.77, rel=1e-12)
        assert (
            figures(Smoke(size, light * 1.0001)).light_sounds and not figures(Smoke(size, light * 0.9999)).light_sounds
        )


def test_hosemanns_formula_is_the_root_of_the_balance():
    # q = α·n² + (C/3)·N·D·n with n₀ = √(q/α) and η = 3·√(α·q)/C, any q, α and C.
    q, alpha, attach = 2.0e7, 1.6e-6, 0.3
    eta = 3 * math.sqrt(alpha * q) / attach
    for grip in (0.0, 1.0, 30.0, 900.0):
        # The same z = N·D/η in the engine's chamber.
        left = engine.current_left(grip / eta * engine.CHAMBER_CM2 / 1e-4, 1.0)
        n = left * math.sqrt(q / alpha)
        assert alpha * n * n + attach / 3 * grip * n == pytest.approx(q, rel=1e-12)
        half = grip / eta / 2
        assert 1 - left == pytest.approx(half + 1 - math.sqrt(half * half + 1), abs=1e-14)


def test_two_and_a_half_million_droplets_take_38_percent():
    f = figures(Smoke(FLAMES, 2.5e12 * engine.droplet_mg(FLAMES)))
    assert f.per_cm3 == pytest.approx(2.5e6) and f"{100 * (1 - f.current_left):.0f}" == "38"
    assert f.per_cm3 * FLAMES * 1e-4 == pytest.approx(engine.CHAMBER_CM2) and engine.CHAMBER_CM2 == 50


def test_a_picoampere_is_some_six_million_charges_a_second():
    assert f"{1e-12 / CHARGE_C / 1e6:.0f}" == "6"


def test_half_the_size_is_eight_times_as_many_with_an_eighth_of_the_light():
    whole, half = figures(Smoke(0.1, 1.0)), figures(Smoke(0.05, 1.0))
    assert half.per_cm3 / whole.per_cm3 == pytest.approx(8)
    assert half.light_share / whole.light_share == pytest.approx(1 / 8, rel=0.05)
    assert engine.scattered(0.1) / engine.scattered(0.05) == pytest.approx(64, rel=0.05)
    # Rayleigh's own angle: (1 + cos²)/2 of what goes straight on.
    seen, straight = (engine.mie(1e-2, 1.487, mu)[0] for mu in (0.0, 1.0))
    assert seen / straight == pytest.approx(0.5, rel=1e-3)


def test_one_droplet_as_125_catches_25_times_the_ions_and_sends_79_times_less_light():
    coarse, fine = figures(Smoke(EMBERS, 1.0)), figures(Smoke(FLAMES, 1.0))
    assert fine.per_cm3 / coarse.per_cm3 == pytest.approx(125)
    assert coarse.ion_alarm_mg / fine.ion_alarm_mg == pytest.approx(25)
    assert f"{coarse.light_share / fine.light_share:.0f}" == "79"


def test_the_reference_smoke_takes_6_5_percent_of_a_beam_on_a_metre():
    f = figures(Smoke(engine.ALARM_UM, engine.light_alarm_mg(engine.ALARM_UM)))
    assert f"{100 * f.lost_1m:.1f}" == "6.5" and f.light_share == pytest.approx(1)
    assert f.lost_1m == pytest.approx(1 - 10**-engine.ALARM_OD_M)
    assert f"{100 * (1 - 10 ** (-0.029 * 0.3048)):.2f}" == "2.01"


def test_the_model_is_steeper_than_the_measured_light_alarms_and_the_page_says_so():
    power = math.log(engine.scattered(0.5) / engine.scattered(0.15)) / math.log(0.5 / 0.15)
    assert 6 < power < 6.5 and power > LIGHT_POWERS[1] > LIGHT_POWERS[0]
    assert ION_POWERS[1] < 1 < ION_POWERS[0]
    # The same size: as many times the droplets as times the mass.
    f = figures(Smoke(0.58))
    assert f"{f.ion_alarm_mg / f.light_alarm_mg:.0f}" == "31" and MEASURED_TIMES == 4


def test_large_droplets_scatter_mostly_forwards():
    x = math.pi * EMBERS / engine.BEAM_UM
    ahead, back = (
        engine.mie(x, engine.INDEX, math.cos(math.radians(a)))[0] for a in (engine.EYE_DEG, 180 - engine.EYE_DEG)
    )
    assert ahead > 20 * back


def test_the_sum_over_all_angles_is_what_the_beam_loses():
    # Nothing is swallowed: the light scattered to every side is the light taken out, 2/x²·∫(|S₁|² + |S₂|²)/2 dμ = Q.
    for x in (0.3, 2.0, 5.213):
        steps = 5000
        mus = [-1 + (2 * k + 1) / steps for k in range(steps)]
        total = sum(engine.mie(x, 1.487, mu)[0] for mu in mus) * 2 / steps * 2 / x**2
        assert total == pytest.approx(engine.mie(x, 1.487, 1.0)[1], rel=1e-5)


def test_the_programs_own_extinction_is_met_too():
    # miepython, "Mie Scattering Algorithms": Qext = 3.1054255314658765 for the same ball.
    assert engine.mie(2 * math.pi * 0.525 / 0.6328, 1.55, 1.0)[1] == pytest.approx(3.1054255314658765, rel=1e-13)


@pytest.mark.parametrize(
    "bad", [{"size_um": 0.04}, {"size_um": math.nan}, {"mass_mg_m3": 0.0}, {"mass_mg_m3": 1001.0}, {"drop_pct": 51.0}]
)
def test_smoke_off_the_tracks_is_refused(bad):
    with pytest.raises(ValueError):
        Smoke(**bad)


def test_the_checks_hold_and_only_the_sixth_power_is_derived():
    found = {r.key: r for r in results("smokealarm")}
    assert set(found) == {"current", "size", "sample", "blind", "sixth", "foot"}
    for r in found.values():
        assert r.deviation <= r.tolerance, r.key
        assert r.derived == (r.key == "sixth")
        Smoke(**r.setting)
    assert f"{found['size'].measured:.3f}" == "0.998" and f"{found['size'].expected:.3f}" == "0.955"
    assert f"{100 * found['blind'].measured:.1f}" == "0.4" and f"{found['sixth'].measured:.2f}" == "8.33"


@pytest.mark.parametrize("code", ["de-CH", "en", "es", "fr", "it", "hu", "zh"])
def test_the_figures_stand_in_every_language(code):
    page = json.loads((LOCALES / f"{code}.json").read_text(encoding="utf-8"))["experiments"]["smokealarm"]
    figures_in = {
        ("sweet", "trick"): ("125", "25", "79" if code != "zh" else "七十九"),
        ("sweet", "which"): ("0.2", "5.5", "47", "0.6", "137"),
        ("sweet", "swiss"): ("2000",),
        ("model", "current_numbers"): (
            "6" if code != "zh" else "600",
            "50",
            "2.5" if code != "zh" else "250",
            "0.2",
            "38 %",
        ),
        ("model", "light_numbers"): ("0.94", "0.1"),
        ("model", "measured"): ("1980", "1.1", "0.81", "0.58", "31"),
        ("model", "fires"): ("0.1", "0.3", "0.5", "1.5", str(EARLIER_MIN)),
        ("computed", "mie"): ("21°",),
        ("computed", "chosen"): ("0.3 µm", "6.5 %", "23 %", "0.30", "0.41", "0.25"),
    }
    for (part, key), numbers in figures_in.items():
        for number in numbers:
            written = number.replace(".", ",") if code in WITH_COMMA else number
            assert written in page[part][key], (code, part, key, written)
