"""The vibrating drumhead, checked: the first zero of Bessel's ``J₀`` against
its tabled value; the membrane's lowest tone against the wave speed and the
angular frequency the source gives; the (1, 1) and (0, 2) modes' tones over the
lowest against the roots the source tables and the ratios Russell states; the
(0, 2) mode's inner nodal circle against Russell's 0.436 of the radius
(derived from the roots); and the page's start under the lamp, the slowest
alias of the (2, 1) mode's tone (derived from the alias frequencies of a real
sinusoid).

The plan's references were written from memory: the article is "Vibration of
a circular membrane" (singular); it gives the roots to six figures and no
ratios. The ratios the plan wrote, ``1 : 1.594 : 2.136 : 2.296``, are
``1 : 1.593 : 2.136 : 2.295`` to three places (Russell gives 1.593, 2.135 cut
short, 2.295). Rayleigh's *Theory of Sound* was not read.

There is no time loop: the page draws the browser port (``simulate/drum.ts``),
held to this engine by ``engine-cases.json``; what is measured here is the
engine the port copies: :func:`bessel_zero`, :func:`frequency_hz`,
:func:`ratio`, :func:`nodal_circles` and :func:`seen_hz`. The expected values
are the sources' rounded roots worked by hand, never the engine's series.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import drum_membrane as engine

_URL_MEMBRANE = "https://en.wikipedia.org/wiki/Vibration_of_a_circular_membrane"
_URL_RUSSELL = "https://www.acs.psu.edu/drussell/Demos/MembraneCircle/Circle.html"
_CITE_RUSSELL = (
    "D. A. Russell, “Vibrational Modes of a Circular Membrane”, Acoustics and Vibration Animations, Penn State"
)

_ZEROS = Source(
    cite="Wikipedia, “Bessel function”, §Zeros of the Bessel function, Numerical values",
    url="https://en.wikipedia.org/wiki/Bessel_function",
    quote="The first zeros in J0 (i.e., j0,1, j0,2 and j0,3) occur at arguments of approximately 2.40483, 5.52008 and "
    "8.65373, respectively.",
)
_SERIES = Source(
    cite="Wikipedia, “Bessel function”, §Bessel functions of the first kind",
    url="https://en.wikipedia.org/wiki/Bessel_function",
    quote="It is possible to define the function by x^α times a Maclaurin series (note that α need not be an integer, "
    "and non-integer powers are not permitted in a Taylor series), which can be found by applying the Frobenius "
    "method to Bessel's equation: J_α(x) = Σ_{m=0}^∞ (−1)^m/(m! Γ(m+α+1)) (x/2)^(2m+α)",
)
_SPEED = Source(
    cite="Wikipedia, “Vibration of a circular membrane”, §The problem",
    url=_URL_MEMBRANE,
    quote="Here, c is a positive constant, which gives the speed at which transverse vibration waves propagate in the "
    "membrane. In terms of the physical parameters, the wave speed, c, is given by c = √(N*_rr/(ρh)) where N*_rr, is "
    "the radial membrane resultant at the membrane boundary (r = a), h, is the membrane thickness, and ρ is the "
    "membrane density.",
)
_MODES = Source(
    cite="Wikipedia, “Vibration of a circular membrane”, §The general case",
    url=_URL_MEMBRANE,
    quote="where λ_mn = α_mn/a, with α_mn the n-th positive root of J_m. We showed that all solutions in separated "
    "variables of the vibrating drum head problem are of the form u_mn(r, θ, t) = (A cos cλ_mn t + B sin cλ_mn t) "
    "J_m(λ_mn r)(C cos mθ + D sin mθ)",
)
_ROOTS = Source(
    cite="Wikipedia, “Vibration of a circular membrane”, §Animations of several vibration modes",
    url=_URL_MEMBRANE,
    quote="The analogous wave functions of the hydrogen atom are also indicated as well as the associated angular "
    "frequencies ω_mn = λ_mn c = (α_mn/a) c = α_mn c/a. The values of α_mn are the roots of the Bessel function J_m. "
    "… Mode u_01 (1s) with α_01 = 2.40483 … Mode u_02 (2s) with α_02 = 5.52008 … Mode u_11 (2p) with "
    "α_11 = 3.83171 … Mode u_21 (3d) with α_21 = 5.13562",
)
_RATIO_11 = Source(
    cite=f"{_CITE_RUSSELL}, §The (1,1) Mode",
    url=_URL_RUSSELL,
    quote="The next mode is the (1,1) mode with one nodal diameter and one circlular node (the outside edge). The "
    "frequency of the (1,1) mode is 1.593 times the frequency of the (0,1) mode.",
)
_MODE_02 = Source(
    cite=f"{_CITE_RUSSELL}, §The (0,2) Mode",
    url=_URL_RUSSELL,
    quote="The (0,2) mode, shown at right does not have any diameter nodes, but has two circular nodes - one at the "
    "outside edge and one at a distance of 0.436 a from the center of the membrane (with a being the radius of the "
    "circular membrane). The frequency of the (0,2) mode is 2.295 times the frequency of the (0,1) mode.",
)
_SIXTY = Source(
    cite="Wikipedia, “Stroboscopic effect”, §Explanation",
    url="https://en.wikipedia.org/wiki/Stroboscopic_effect",
    quote="For example, an object is rotating at 60 revolutions per second: if it is viewed with a series of short "
    "flashes at 60 times per second, each flash illuminates the object at the same position in its rotational "
    "cycle, so it appears that the object is stationary.",
)
_ALIASES = Source(
    cite="Wikipedia, “Aliasing”, §Sampling sinusoidal functions",
    url="https://en.wikipedia.org/wiki/Aliasing",
    quote="thus, we can write all the alias frequencies as positive values: f_N(f) ≜ |f+Nf_s|. … Aliasing matters "
    "when one attempts to reconstruct the original waveform from its samples. The most common reconstruction "
    "technique produces the smallest of the f_N(f) frequencies.",
)

#: The page's membrane, written out again from the page's words, not taken from
#: the engine: 15 cm in radius, 400 N a metre, 0.25 kg a square metre.
_A_M = 0.15
_T_N_M = 400.0
_SIGMA_KG_M2 = 0.25
#: The roots as the source tables them, to five decimals.
_ALPHA_01 = 2.40483
_ALPHA_02 = 5.52008
_ALPHA_11 = 3.83171
_ALPHA_21 = 5.13562
#: The page's start: the (2, 1) mode under 217 flashes a second.
_FLASH_HZ = 217.0
_PAGE = engine.Membrane()


def _tone_hand_hz(alpha: float) -> float:
    """``f = ω/(2π)`` with ``ω = α·c/a`` and ``c = √(T/σ)``: the source's
    resultant ``N*_rr`` is the tension per metre, ``ρh`` the mass per area."""
    c = math.sqrt(_T_N_M / _SIGMA_KG_M2)
    return alpha * c / _A_M / (2 * math.pi)


def _slowest_alias_hz() -> float:
    """The (2, 1) tone's aliases ``|f + N·f_s|``, ``N`` from −50 to 50, the
    smallest of them."""
    f = _tone_hand_hz(_ALPHA_21)
    return min(abs(f + n * _FLASH_HZ) for n in range(-50, 51))


def _setting(m: int, n: int, lamp_hz: float | None = None) -> dict[str, float | str]:
    """What the page's "Set it up" sets: the membrane as it starts, swinging in
    the mode ``(m, n)``; given ``lamp_hz``, the lamp's rate."""
    out: dict[str, float | str] = {
        "excitation": "mode",
        "m": float(m),
        "n": float(n),
        "tension_n_m": engine.TENSION_N_M,
    }
    if lamp_hz is not None:
        out["lamp_hz"] = lamp_hz
    return out


CASES: tuple[Case, ...] = (
    Case(
        key="first_zero",
        unit="",
        expected=lambda: _ALPHA_01,
        measured=lambda: engine.bessel_zero(0, 1),
        # The source rounds to five decimals: half a unit there over 2.4 is
        # 2.1·10⁻⁶; a zero of the wrong function would miss by far more.
        tolerance=3e-6,
        sources=(_ZEROS, _SERIES),
        setting=_setting(0, 1),
    ),
    Case(
        key="fundamental",
        unit="Hz",
        # 2.40483 · √(400/0.25) / 0.15 / 2π = 2.40483 · 40/0.9425 = 102.064 Hz.
        expected=lambda: _tone_hand_hz(_ALPHA_01),
        measured=lambda: engine.frequency_hz(_PAGE, 0, 1),
        # As above: the rounded root, 2·10⁻⁶ of the tone.
        tolerance=3e-6,
        sources=(_SPEED, _ROOTS),
        setting=_setting(0, 1),
    ),
    Case(
        key="ratio_11",
        unit="",
        # 3.83171/2.40483 = 1.59334: Russell's 1.593.
        expected=lambda: _ALPHA_11 / _ALPHA_01,
        measured=lambda: engine.ratio(1, 1),
        # Two roots rounded to five decimals: 1.3·10⁻⁶ and 2.1·10⁻⁶ at most.
        tolerance=4e-6,
        sources=(_ROOTS, _RATIO_11),
        setting=_setting(1, 1),
    ),
    Case(
        key="ratio_02",
        unit="",
        # 5.52008/2.40483 = 2.29542: Russell's 2.295.
        expected=lambda: _ALPHA_02 / _ALPHA_01,
        measured=lambda: engine.ratio(0, 2),
        # As above: 0.9·10⁻⁶ and 2.1·10⁻⁶ at most.
        tolerance=4e-6,
        sources=(_ROOTS, _MODE_02),
        setting=_setting(0, 2),
    ),
    Case(
        key="nodal_ring",
        unit="",
        # J₀(α₀₂·r/a) is nought inside where α₀₂·r/a = α₀₁: 2.40483/5.52008 = 0.43565.
        expected=lambda: _ALPHA_01 / _ALPHA_02,
        measured=lambda: engine.nodal_circles(0, 2)[0],
        # As above.
        tolerance=4e-6,
        sources=(_MODE_02, _MODES, _ZEROS),
        derived=True,
        setting=_setting(0, 2),
    ),
    Case(
        key="strobe",
        unit="Hz",
        # 5.13562 · 40/0.9425 = 217.9625 Hz; less one flash rate: 0.9625 Hz.
        expected=_slowest_alias_hz,
        measured=lambda: engine.seen_hz(engine.frequency_hz(_PAGE, engine.START_M, engine.START_N), _FLASH_HZ),
        # The root rounded to five decimals moves the tone by 2·10⁻⁴ Hz, a
        # ten-thousandth of what is left; the next alias is 216 Hz away.
        tolerance=2e-4,
        sources=(_ALIASES, _SIXTY, _ROOTS),
        derived=True,
        setting=_setting(engine.START_M, engine.START_N, _FLASH_HZ),
    ),
)
