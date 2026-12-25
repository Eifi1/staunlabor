"""The dune that hums, checked: the tone from the grain's size against the paper's own table, measured at Tarfaya and at Sand
Mountain and predicted for Copiapo (all sourced); the other account's tone from the dry layer's depth (sourced); the least
thickness that sounds and the mixed sand's widest interval (derived).

There is no route: the page draws the browser port (``simulate/singingsand.ts``), held to this engine by
``simulate/cases``; what is measured here is the engine's own figure.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import booming_dune as engine

_CITE_DOUADY = (
    "S. Douady and others, “The song of the dunes as a self-synchronized instrument”, arXiv:nlin/0412047 (2006; "
)
_CITE_DOUADY += "Physical Review Letters 97, 018002)"
_URL_DOUADY = "https://arxiv.org/abs/nlin/0412047"
_CITE_VRIEND = (
    "N. M. Vriend and others, “Solving the mystery of booming sand dunes”, Geophysical Research Letters 34 (2007)"
)
_URL_VRIEND = "https://doi.org/10.1029/2007GL030276"

_LAW = Source(
    cite=_CITE_DOUADY,
    url=_URL_DOUADY,
    quote="The first significant observation is that the frequency measured depends only on the size of the grains, each "
    "dune field having a characteristic grain size and frequency.",
)
_TARFAYA = Source(
    cite=f"{_CITE_DOUADY}, table I (grain in µm, predicted and measured frequency in Hz)",
    url=_URL_DOUADY,
    quote="Ghord Lahmar (Tarfaya, Morocco) 160 100 105 ± 10",
)
_COPIAPO = Source(
    cite=f"{_CITE_DOUADY}, table I (grain in µm, predicted and measured frequency in Hz)",
    url=_URL_DOUADY,
    quote="Mar de Dunas (Copiapo, Chile) 210 87 90 ± 10",
)
_NEVADA = Source(
    cite=f"{_CITE_DOUADY}, table I (grain in µm, predicted and measured frequency in Hz)",
    url=_URL_DOUADY,
    quote="Sand Mountain (Nevada, USA)* 340 68 63 ± 5",
)
_SILENT = Source(
    cite=f"{_CITE_DOUADY}, figure 3",
    url=_URL_DOUADY,
    quote="In three experiments, sound stops for a surface velocity below 0.23 m/s.",
)
_SURFACE = Source(
    cite=_CITE_DOUADY,
    url=_URL_DOUADY,
    quote="In the flowing layer, the shock frequency f is also the shear rate (constant in depth), so that the velocity at "
    "the surface is U = f H.",
)
_LAYER = Source(
    cite=f"{_CITE_VRIEND}, abstract",
    url=_URL_VRIEND,
    quote="The booming frequency is fixed by the depth of the surficial layer of dry loose sand that is sandwiched between "
    "two regions of higher compressional body wave velocity.",
)
_DUMONT = Source(
    cite=f"{_CITE_VRIEND}, table 1 (speeds in the air, the dry sand and the sand below, m/s; depth, m; calculated "
    "frequency, Hz)",
    url=_URL_VRIEND,
    quote="12 Sept 2006, Shot B, up 351 230 ± 20 300 ± 30 1.7 ± 0.5 105 ± 42",
)
_PEAKS = Source(
    cite="S. Dagois-Bohy, S. Courrech du Pont and S. Douady, “Singing-sand avalanches without dunes”, Geophysical Research "
    "Letters 39 (2012), abstract",
    url="https://doi.org/10.1029/2012GL052540",
    quote="The various frequencies heard in the field avalanches match the shear rates not calculated from the average "
    "size, but from the various peaks of the grain size distributions.",
)


def _figures(**change: float | str) -> engine.DuneFigures:
    return engine.figures(engine.Dune(**change))  # type: ignore[arg-type]


def _setting(**change: float | str) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the dune of the start and what the case changes."""
    start: dict[str, float | str] = {"sand": "even", "grain_mm": 0.16, "flow_mm": 5.0, "dry_m": 1.7}
    return {**start, **change}


def _semitones() -> float:
    shown = _figures(sand="mixed")
    return 12 * math.log2(shown.high_hz / shown.low_hz)


CASES: tuple[Case, ...] = (
    Case(
        key="tarfaya",
        unit="Hz",
        expected=lambda: 105.0,
        measured=lambda: _figures().tone_hz,
        # The measurement's own error, 10 Hz.
        tolerance=10 / 105,
        sources=(_TARFAYA, _LAW),
        setting=_setting(),
    ),
    Case(
        key="copiapo",
        unit="Hz",
        expected=lambda: 87.0,
        measured=lambda: _figures(grain_mm=0.21).tone_hz,
        # The paper gives whole hertz, and does not say which gravity it took.
        tolerance=0.01,
        sources=(_COPIAPO, _LAW),
        setting=_setting(grain_mm=0.21),
    ),
    Case(
        key="nevada",
        unit="Hz",
        expected=lambda: 63.0,
        measured=lambda: _figures(grain_mm=0.34).tone_hz,
        # The measurement's own error, 5 Hz: the page's 67.9 Hz only just lies inside.
        tolerance=5 / 63,
        sources=(_NEVADA, _LAW),
        setting=_setting(grain_mm=0.34),
    ),
    Case(
        key="least",
        unit="mm",
        # 0.23 m/s over 0.4·√(9.81/0.00016) = 99.05 a second: 2.32 mm.
        expected=lambda: 1000 * 0.23 * math.sqrt(0.00016 / 9.81) / 0.4,
        measured=lambda: _figures().least_mm,
        # The same quotient by another hand.
        tolerance=1e-9,
        sources=(_SILENT, _SURFACE),
        derived=True,
        setting=_setting(flow_mm=2.4),
    ),
    Case(
        key="mixed",
        unit="",
        # Twice the grain is 1/√2 of the beat: half an octave, six semitones.
        expected=lambda: 6.0,
        measured=_semitones,
        # The same logarithm by another hand.
        tolerance=1e-9,
        sources=(_PEAKS, _LAW),
        derived=True,
        setting=_setting(sand="mixed"),
    ),
    Case(
        key="layer",
        unit="Hz",
        expected=lambda: 105.0,
        measured=lambda: _figures(dry_m=1.7).layer_hz,
        # The table gives whole hertz.
        tolerance=0.01,
        sources=(_DUMONT, _LAYER),
        setting=_setting(dry_m=1.7),
    ),
)
