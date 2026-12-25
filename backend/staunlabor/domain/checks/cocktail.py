"""One voice in the crowd, checked: how much weaker a tone turned over in one ear may be, against what Hirsh's three
listeners heard at 200, 500 and 1000 Hz, against the same tone alike in both ears; a voice in front and a noise right behind, whose delays are the same; the noise
of a room so full of echo that both ears have nothing of it in common; and how well two inexactly lined up ears cancel,
averaged over the errors themselves (derived).

Hirsh's figures are not in the formula, so the first three check it against people. They are no prediction: the theory
was made to explain measurements of this kind.

Read on 2026-12-25. Durlach's own papers are not open and were not read; the formula is quoted from Culling, Lavandier
and Jelfs, the constants from the Auditory Modeling Toolbox.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import two_ear_unmasking as engine

_HIRSH = "I. J. Hirsh, “The influence of interaural phase on interaural summation and inhibition”, J. Acoust. Soc. Am. 20, 536 (1948)"
_HIRSH_URL = "https://doi.org/10.1121/1.1906407"
_EC = "J. Culling, M. Lavandier, S. Jelfs, “From E-C theory to speech intelligibility in rooms”, Proc. ISAAR 2009"
_EC_URL = "https://proceedings.isaar.eu/index.php/isaarproc/article/download/2009-09/181/386"

_TABLE = Source(
    cite=f"{_HIRSH}, table I",
    url=_HIRSH_URL,
    quote="Thresholds of pure tones masked by white noise (59.1 db S.P.L. per cycle). … Frequency of tone 100 200 500 "
    "1000 2000 5000 … [tone Mon., noise 0] S.P.L. 73.2 65.7 69.3 72.1 74.4 80.4 … [tone 0, noise 0] S.P.L. 74.9 74.0 74.9 74.2 75.9 81.3 … [tone 180, noise 0] S.P.L. 69.4 60.4 "
    "64.1 66.6 73.4 78.7",
)
_GAIN = Source(
    cite=f"{_EC}, eq. 3",
    url=_EC_URL,
    quote="BMLD = (k − cos(φs − φn))/(k − ρn) (Eq. 3)",
)
_WHY = Source(
    cite=f"{_EC}, on eq. 3",
    url=_EC_URL,
    quote="Ideally, all common noise will be removed by cancellation, so the change in SNR should be inversely related to "
    "1-ρ, but since the process is imperfect, the term k-ρn is used, where k>1. … When φs and φn are equal, and assuming "
    "the signal has the same amplitude at each ear, the signal will be cancelled out, but when they differ by π radians, "
    "subtraction will double the signal amplitude.",
)
_ZERO = Source(
    cite=f"{_EC}, on eq. 2",
    url=_EC_URL,
    quote="This can be seen most clearly when considering the case of interaurally uncorrelated masking noise (i.e. rn=0). "
    "According to Eq. 2, the BMLD will be (k+1)/k.",
)
_AXIS = Source(
    cite=f"{_EC}, on fig. 4",
    url=_EC_URL,
    quote="locations on the axis linking the two sources provide little binaural unmasking effect, because in this area, "
    "both sources have a similar interaural time delay (hence φs-φn is close to zero).",
)
_CODE = Source(
    cite="The Auditory Modeling Toolbox 1.6.0, bmld.m",
    url="https://amtoolbox.org/amt-1.6.0/doc/common/bmld_code.php",
    quote="k = (1 + 0.25^2) * exp((2*pi*fc)^2 * 0.000105^2); bmld_out = 10 * log10 ((k - "
    "cos(phase_target-phase_int))/(k - coherence));",
)

_PAGE = engine.Party()


def _setting(party: engine.Party) -> dict[str, float | str]:
    return {
        "kind": party.kind,
        "voice_deg": party.voice_deg,
        "noise_deg": party.noise_deg,
        "pitch_hz": party.pitch_hz,
        "level_db": party.level_db,
        "alike": party.alike,
    }


def _flipped(pitch_hz: float, alike: float = 1.0) -> engine.Party:
    return engine.Party(kind="flipped", pitch_hz=pitch_hz, alike=alike)


def _left_over(apart: float, pitch_hz: float) -> float:
    """The mean power left when two swings of size 1, ``apart`` radians from each other, are taken from one another while
    each ear is off by 0.25 of its size and by 105 µs, at random: both errors added up over their bell curves."""
    n, reach = 4000, 8.0
    # Two independent errors of 105 µs differ by √2 of that.
    spread = math.sqrt(2) * 105e-6 * 2 * math.pi * pitch_hz
    total = weights = 0.0
    for i in range(n + 1):
        z = -reach + 2 * reach * i / n
        weight = math.exp(-z * z / 2)
        weights += weight
        total += weight * math.cos(apart + spread * z)
    return 2 * (1 + 0.25**2) - 2 * total / weights


_BEHIND = engine.Party(voice_deg=0.0, noise_deg=180.0)

CASES: tuple[Case, ...] = (
    Case(
        key="low",
        unit="dB",
        # 74.0 − 60.4 = 13.6 dB.
        expected=lambda: 74.0 - 60.4,
        measured=lambda: engine.figures(_flipped(200.0)).gain_db,
        # Three listeners, whose own gains lie between 11.8 and 14.8 dB.
        tolerance=0.1,
        sources=(_TABLE, _GAIN),
        setting=_setting(_flipped(200.0)),
    ),
    Case(
        key="middle",
        unit="dB",
        # 74.9 − 64.1 = 10.8 dB.
        expected=lambda: 74.9 - 64.1,
        measured=lambda: engine.figures(_flipped(500.0)).gain_db,
        # As above; here the listeners' gains lie between 10.2 and 11.2 dB.
        tolerance=0.1,
        sources=(_TABLE, _GAIN),
        setting=_setting(_flipped(500.0)),
    ),
    Case(
        key="higher",
        unit="dB",
        # 74.2 − 66.6 = 7.6 dB.
        expected=lambda: 74.2 - 66.6,
        measured=lambda: engine.figures(_flipped(1000.0)).gain_db,
        # The theory says 6.1 dB, a fifth less; the listeners' gains lie between 6.0 and 9.0 dB.
        tolerance=0.2,
        sources=(_TABLE, _GAIN),
        setting=_setting(_flipped(1000.0)),
    ),
    Case(
        key="behind",
        unit="dB",
        expected=lambda: 0.0,
        measured=lambda: engine.figures(_BEHIND).gain_db,
        # Both delays are naught but for the last bits.
        tolerance=1e-9,
        sources=(_WHY, _AXIS),
        setting=_setting(_BEHIND),
    ),
    Case(
        key="echo",
        unit="dB",
        # k = 1.0625 · e^0.1088 = 1.1846; 10·lg(2.1846/1.1846) = 2.66 dB.
        expected=lambda: 10 * math.log10(1 + 1 / ((1 + 0.25**2) * math.exp((2 * math.pi * 500 * 0.000105) ** 2))),
        measured=lambda: engine.figures(_flipped(500.0, alike=0.0)).gain_db,
        # The same formula by another hand.
        tolerance=1e-9,
        sources=(_ZERO, _CODE),
        setting=_setting(_flipped(500.0, alike=0.0)),
    ),
    Case(
        key="errors",
        unit="dB",
        # What is left of the tone over what is left of the noise, 9.61 dB.
        expected=lambda: (
            10
            * math.log10(
                _left_over(math.radians(engine.figures(_PAGE).apart_deg), _PAGE.pitch_hz)
                / _left_over(0.0, _PAGE.pitch_hz)
            )
        ),
        measured=lambda: engine.figures(_PAGE).gain_db,
        # 4000 steps over the bell curve leave less than a thousand-millionth.
        tolerance=1e-6,
        sources=(_WHY, _CODE),
        derived=True,
        setting=_setting(_PAGE),
    ),
)
