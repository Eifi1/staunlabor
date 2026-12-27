"""The gong that blooms, checked: the sheet's lowest note and its lowest mode's coupling to itself against the paper whose
sheet it is; and, derived, the soft stroke's swing and mean frequency against the sixteen modes each worked out alone, and
the hard stroke's energy against the beater's work less what the loss has taken.

Legge and Fletcher's "about 1 s" is not a case: the page's stroke was chosen so that the sheet blooms in about that time,
and a figure chosen to agree checks nothing.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import gong_shimmer as engine

_CITE = "M. Ducceschi, C. Touzé, S. Bilbao, “Sound synthesis of gongs obtained from nonlinear thin plates vibrations”, SMAC 2013"
_URL = "https://perso.ensta-paris.fr/~touze/PDF/ducceschi_smac2013.pdf"

_SHEET = Source(
    cite=f"{_CITE}, §3",
    url=_URL,
    quote="The reference plate is a steel plate of dimensions Lx × Ly = 0.4 × 0.6 m², Young’s modulus E = 2 · 10¹¹ Pa, "
    "density ρ = 7860 kg/m³, Poisson’s ratio ν = 0.3 and thickness h = 1 mm.",
)
_NOTES = Source(
    cite=f"{_CITE}, eq. (14)",
    url=_URL,
    quote="ωᵢ² = (D/ρh) [(i₁π/Lx)² + (i₂π/Ly)²]²",
)
_COUPLING = Source(
    cite=f"{_CITE}, table 1 (k = 1, N_F = 625: 20.034)",
    url=_URL,
    quote="Table 1. Convergence of coupling coefficients, Γᵏₖ,ₖ,ₖ (Lx Ly)³, ξ = 2/3.",
)
_COUPLING_2015 = Source(
    cite="M. Ducceschi, C. Touzé, “Simulations of nonlinear plate dynamics”, DAFx-15, table 1 (rectangular plate, p = 1: "
    "2.00 · 10¹)",
    url="https://www.ntnu.edu/documents/1001201110/1266017954/DAFx-15_submission_22.pdf/"
    "ec8b7957-7a7f-44f8-a2b2-4e61c92f921f",
    quote="Convergence of the nondimensional coupling coefficients Γ̄ᵖₚ,ₚ,ₚ for the circular plate and a rectangular plate "
    "with aspect ratio 2/3.",
)
_BEATER = Source(
    cite=f"{_CITE}, eq. (9)",
    url=_URL,
    quote="p(t) = p₀/2 (1 + cos(π(t − t₀)/∆t)), |t − t₀| ≤ ∆t … This creates a raised cosine of maximum amplitude p₀ "
    "centered around t₀",
)
_LOSS = Source(
    cite=f"{_CITE}, §3",
    url=_URL,
    quote="The damping factor is ωₛχₛ = 0.75 s⁻¹",
)

_SOFT = engine.Stroke(force_n=1.0)
_PAGE = engine.Stroke()


def _setting(stroke: engine.Stroke) -> dict[str, float | str]:
    return {"force_n": stroke.force_n, "contact_s": stroke.contact_s, "thickness_m": stroke.thickness_m}


def _omega(m: int, n: int, h: float) -> float:
    bend = 2e11 * h**2 / (12 * (1 - 0.3**2) * 7860)
    return math.sqrt(bend) * ((m * math.pi / 0.6) ** 2 + (n * math.pi / 0.4) ** 2)


def _alone(stroke: engine.Stroke, seconds: float) -> list[tuple[float, float, float]]:
    """Each mode's note, deflection and speed at the centre with nothing coupled: Duhamel's integral of the push,
    ``q(t) = 1/(M·d)·∫P(s)·e^(−γ(t−s))·sin d(t−s) ds``, by Simpson's rule."""
    kg, steps = 7860 * stroke.thickness_m * 0.24 / 4, 400
    ds = min(seconds, stroke.contact_s) / steps
    found = []
    for m in (1, 3, 5, 7):
        for n in (1, 3, 5, 7):
            w = _omega(m, n, stroke.thickness_m)
            d = math.sqrt(w * w - 0.75**2)
            q = v = 0.0
            for k in range(steps + 1):
                s = k * ds
                push = stroke.force_n / 2 * (1 - math.cos(2 * math.pi * s / stroke.contact_s))
                weight = ds / 3 * (1 if k in (0, steps) else 4 if k % 2 else 2)
                ago = seconds - s
                swing = weight * push * math.exp(-0.75 * ago) / kg
                q += swing * math.sin(d * ago) / d
                v += swing * (math.cos(d * ago) - 0.75 / d * math.sin(d * ago))
            sign = (-1) ** ((m + n - 2) // 2)
            found.append((w, sign * q, sign * v))
    return found


def _swing_alone(stroke: engine.Stroke) -> float:
    """The centre's largest deflection in thicknesses, looked for over the first two twentieths of a second."""
    return (
        max(
            abs(sum(q * (-1) ** ((k // 4 + k % 4) % 2) for k, (_, q, _) in enumerate(_alone(stroke, i * 2.5e-4))))
            for i in range(1, 401)
        )
        / stroke.thickness_m
    )


def _mean_alone(stroke: engine.Stroke) -> float:
    """The mean frequency with nothing coupled: every mode fades alike, so one moment stands for all."""
    energies = [(w, v * v + w * w * q * q) for w, q, v in _alone(stroke, 0.1)]
    return sum(w * e for w, e in energies) / sum(e for _, e in energies) / (2 * math.pi)


def _after(stroke: engine.Stroke, seconds: float) -> engine.GongFigures:
    moved = engine.advance(stroke, engine.begin(), round(seconds * engine.STEPS_PER_S))
    return engine.figures(stroke, moved)


def _balance(stroke: engine.Stroke, seconds: float) -> float:
    """The beater's work, less ``2γ`` times the mass times the speed squared, mode by mode, read at every step."""
    kg, dt = 7860 * stroke.thickness_m * 0.24 / 4, 1 / engine.STEPS_PER_S
    motion, energy, before = engine.begin(), 0.0, 0.0
    for step in range(1, round(seconds / dt) + 1):
        motion = engine.advance(stroke, motion, 1)
        push = stroke.force_n / 2 * (1 - math.cos(2 * math.pi * step * dt / stroke.contact_s))
        speed = sum(v * (-1) ** ((k // 4 + k % 4) % 2) for k, v in enumerate(motion.v))
        gain = push * speed if step * dt < stroke.contact_s else 0.0
        now = gain - 2 * 0.75 * kg * sum(v * v for v in motion.v)
        energy, before = energy + (before + now) / 2 * dt, now
    return energy


CASES: tuple[Case, ...] = (
    Case(
        key="note",
        unit="Hz",
        # √(2·10¹¹ · 0.001² / (12 · 0.91 · 7860)) · (π²/0.36 + π²/0.16) / 2π = 21.65 Hz.
        expected=lambda: _omega(1, 1, 0.001) / (2 * math.pi),
        measured=lambda: engine.figures(_SOFT, engine.begin()).lowest_hz,
        tolerance=1e-9,
        sources=(_NOTES, _SHEET),
        setting=_setting(_SOFT),
    ),
    Case(
        key="coupling",
        unit="",
        expected=lambda: 20.034,
        measured=engine.coupling,
        # The page's 25 stress terms against the paper's 625: 0.2 % less.
        tolerance=5e-3,
        sources=(_COUPLING, _COUPLING_2015),
        setting=_setting(_PAGE),
    ),
    Case(
        key="soft_swing",
        unit="",
        expected=lambda: _swing_alone(_SOFT),
        measured=lambda: _after(_SOFT, 0.1).swing_thicknesses,
        # The stretching that the hand calculation leaves out: at 0.15 thicknesses a few thousandths.
        tolerance=1e-2,
        sources=(_BEATER, _NOTES, _LOSS),
        derived=True,
        setting=_setting(_SOFT),
    ),
    Case(
        key="plain",
        unit="Hz",
        expected=lambda: _mean_alone(_SOFT),
        measured=lambda: _after(_SOFT, 0.5).now_hz or 0.0,
        # As above.
        tolerance=1e-2,
        sources=(_LOSS, _BEATER, _NOTES),
        derived=True,
        setting=_setting(_SOFT),
    ),
    Case(
        key="balance",
        unit="J",
        expected=lambda: _balance(_PAGE, 0.25),
        measured=lambda: _after(_PAGE, 0.25).energy_j,
        # The time steps' own error.
        tolerance=1e-2,
        sources=(_BEATER, _LOSS, _SHEET),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
