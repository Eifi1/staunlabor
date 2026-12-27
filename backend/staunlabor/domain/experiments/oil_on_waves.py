"""Oil calms the waves (the page ``oilwave``): how fast waves of one length die on clean water and under a film of oil one molecule
thin, and which waves the film hardly touches.

**The wave.** Deep water carries waves of the length ``λ = 2π/k`` with ``ω² = g·k + σ·k³/ρ``: gravity pulls the long ones flat, the
surface tension the short ones.

**Clean water** rubs only a little inside: the height falls as ``e^(−2νk²·t)`` (Stokes). The papers give the same per metre of way,
``4k²ηω/(ρg + 3σk²)``; times the speed at which the waves' energy runs that is ``2νk²``.

**The film.** A wave squeezes and stretches the surface in turn. Where the film is stretched, its molecules stand further apart and
the water pulls harder there: the film pulls itself together again (Marangoni). ``E`` says how hard. So the surface no longer
follows the water below it, and in a layer ``δ = √(2ν/ω)`` thin under the film the water rubs. How many times faster the wave dies
(:func:`times_faster`) is the formula of Cini and of Alpers and Hühnerfuss (1989), as A. Campagne and others print it (arXiv:1803.07663,
eq. 2 and 3), for a film that is only elastic (their angle ``θ`` at 180°): ``y = (1 − X + X·Y)/(1 − 2X + 2X²)`` with
``X = E·k²/√(2ρηω³)`` and ``Y = E·k/(4ωη)``. It is an approximation for weakly damped waves; against the full equations it is
off by 0.4 % on the page's waves of 10 cm and by at most 2.2 % on the slider's other lengths (``domain/checks/oilwave.py``).

**The layer** (:func:`drift`). The water's swing along the surface is ``e^(−kz) − D·e^(−(1−i)z/δ)``, ``D = 2X/(2X − 1 − i)``: V. Parfenyev
and S. Vergeles (arXiv:1706.07310, eq. 8 and 9) for a layer much thinner than the wave. ``D = 1`` holds the surface still. Clean water's own thin
layer is left out there.

**Left out**: the wind, and that it takes hold of a smooth surface less (in the tank of Benetazzo and others 2019 no waves grew at all
under fish oil); films that answer with a delay, as real ones do; the lower tension of oily water; oil thicker than one molecule;
gaps in the film; waves high enough to break or to feed one another; the bottom and the shore.
"""

from __future__ import annotations

import cmath
import math
from dataclasses import dataclass

GRAVITY_M_S2 = 9.81
DENSITY_KG_M3 = 1000.0
VISCOSITY_PA_S = 0.001
TENSION_N_M = 0.0728

#: The swell the short waves ride on, m.
SWELL_M = 3.0
#: How long the run is shown, s.
END_S = 30.0
#: The sliders' ends.
WAVE_CM = (2.0, 60.0)
FILM_MN_M = (0.0, 50.0)
#: The waves the chart shows, cm, and how often the search for the most damped one narrows them.
CHART_CM = (1.0, 300.0)
NARROWINGS = 32


def _check(value: float, bounds: tuple[float, float], message: str) -> None:
    if not (math.isfinite(value) and bounds[0] <= value <= bounds[1]):
        raise ValueError(message)


@dataclass(frozen=True)
class Setup:
    """The waves' length and the film's stiffness. The page's start: 10 cm, and roughly fish oil's 30 mN/m."""

    wave_cm: float = 10.0
    film_mn_m: float = 30.0

    def __post_init__(self) -> None:
        _check(self.wave_cm, WAVE_CM, "the waves are 2 to 60 cm long")
        _check(self.film_mn_m, FILM_MN_M, "the film's stiffness is 0 to 50 mN/m")


@dataclass(frozen=True)
class OilwaveFigures:
    hz: float
    #: The layer under the film in which the water rubs, mm.
    layer_mm: float
    #: How many times faster the waves die under the film; until they are half as high, s; how far they run in that time, m.
    times: float
    clean_half_s: float
    oil_half_s: float
    clean_run_m: float
    oil_run_m: float
    #: The stiffness that damps these waves most, mN/m, and how many times faster they die then; and under a film that does not
    #: stretch at all.
    best_mn_m: float
    best_times: float
    stiff_times: float
    #: The waves this film damps most: their length, cm, their beat, and how many times faster they die; none without a film, nor
    #: with one so weak that it does most to waves shorter than the chart's.
    most_cm: float | None
    most_hz: float | None
    most_times: float | None
    #: The swell of 3 m: how many times faster it dies, and until it is half as high under the film, hours.
    swell_times: float
    swell_half_h: float


@dataclass(frozen=True)
class Moment:
    """How high the waves still are, as a share of their height at the start."""

    clean: float
    oiled: float


def _wave(length_m: float) -> tuple[float, float]:
    """The wave number, 1/m, and the angular frequency, 1/s."""
    k = 2 * math.pi / length_m
    return k, math.sqrt(GRAVITY_M_S2 * k + TENSION_N_M * k**3 / DENSITY_KG_M3)


def _stretch(film_mn_m: float, k: float, omega: float) -> float:
    """``X``: how hard the film pulls back against the rubbing in the layer below it."""
    return film_mn_m / 1000 * k**2 / math.sqrt(2 * DENSITY_KG_M3 * VISCOSITY_PA_S * omega**3)


def _gain(k: float, omega: float) -> float:
    """``Y/X``, the same for every film: half of it is what a film that does not stretch would do."""
    return math.sqrt(2 * DENSITY_KG_M3 * omega / VISCOSITY_PA_S) / (4 * k)


def times_faster(film_mn_m: float, wave_cm: float) -> float:
    """How many times faster waves of this length die under the film than on clean water."""
    k, omega = _wave(wave_cm / 100)
    x = _stretch(film_mn_m, k, omega)
    return (1 - x + _gain(k, omega) * x**2) / (1 - 2 * x + 2 * x**2)


def _clean_rate(k: float) -> float:
    """Stokes: the share of its height a wave loses in a second on clean water."""
    return 2 * VISCOSITY_PA_S / DENSITY_KG_M3 * k**2


def _best(k: float, omega: float) -> float:
    """The ``X`` at which :func:`times_faster` is greatest: where its slope is naught."""
    c = _gain(k, omega)
    return (c - 2 + math.sqrt(c**2 - 2 * c + 2)) / (2 * (c - 1))


def _most_damped_cm(film_mn_m: float) -> float | None:
    """The length of the waves the film damps most, by narrowing the chart's range third by third; none at the range's end."""
    low, high = (math.log(end) for end in CHART_CM)
    for _ in range(NARROWINGS):
        third = (high - low) / 3
        if times_faster(film_mn_m, math.exp(low + third)) < times_faster(film_mn_m, math.exp(high - third)):
            low += third
        else:
            high -= third
    most = math.exp((low + high) / 2)
    return most if most > 1.01 * CHART_CM[0] else None


def moment(setup: Setup, at_s: float) -> Moment:
    _check(at_s, (0.0, END_S), "a moment of the 30 s shown")
    k, _ = _wave(setup.wave_cm / 100)
    rate = _clean_rate(k)
    return Moment(math.exp(-rate * at_s), math.exp(-rate * times_faster(setup.film_mn_m, setup.wave_cm) * at_s))


def drift(setup: Setup, depth_mm: float, phase: float) -> tuple[float, float]:
    """How the water swings along the surface at a depth, on clean water and under the film, against clean water's swing at the top."""
    k, omega = _wave(setup.wave_cm / 100)
    x = _stretch(setup.film_mn_m, k, omega)
    depth = depth_mm / 1000
    swing = math.exp(-k * depth)
    held = 2 * x / complex(2 * x - 1, -1) * cmath.exp(-complex(1, -1) * depth / _layer_m(omega))
    return swing * math.cos(phase), ((swing - held) * cmath.exp(-1j * phase)).real


def _layer_m(omega: float) -> float:
    return math.sqrt(2 * VISCOSITY_PA_S / (DENSITY_KG_M3 * omega))


def figures(setup: Setup) -> OilwaveFigures:
    k, omega = _wave(setup.wave_cm / 100)
    times = times_faster(setup.film_mn_m, setup.wave_cm)
    clean_half = math.log(2) / _clean_rate(k)
    # The waves' energy, and with it their front, runs at dω/dk.
    run = (GRAVITY_M_S2 + 3 * TENSION_N_M * k**2 / DENSITY_KG_M3) / (2 * omega)
    best = _best(k, omega) / _stretch(1.0, k, omega)
    most = _most_damped_cm(setup.film_mn_m)
    swell_times = times_faster(setup.film_mn_m, 100 * SWELL_M)
    return OilwaveFigures(
        hz=omega / (2 * math.pi),
        layer_mm=1000 * _layer_m(omega),
        times=times,
        clean_half_s=clean_half,
        oil_half_s=clean_half / times,
        clean_run_m=run * clean_half,
        oil_run_m=run * clean_half / times,
        best_mn_m=best,
        best_times=times_faster(best, setup.wave_cm),
        stiff_times=_gain(k, omega) / 2,
        most_cm=most,
        most_hz=None if most is None else _wave(most / 100)[1] / (2 * math.pi),
        most_times=None if most is None else times_faster(setup.film_mn_m, most),
        swell_times=swell_times,
        swell_half_h=math.log(2) / (_clean_rate(_wave(SWELL_M)[0]) * swell_times) / 3600,
    )
