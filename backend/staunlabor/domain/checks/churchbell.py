"""The note the bell does not have, checked: the strike note of the Ipswich bell against the
362 Hz its source gives; Freiburg's Hosanna, where the octave rule fails, against the
307.3 Hz people sang; the Freedom Bell's upper strike note against the 456.0 Hz people
sang; a small bell's prime against the frequency in the listening test; the gap between
the strike note and the prime; and the moment the hum is the strongest (derived).

All from W. A. Hibbert's thesis of 2008, whose bells the engine uses. The partials are
therefore the same on both sides; what is checked is what the engine makes of them, and
three of the expected values are what people heard, not what a formula gives.
"""

from __future__ import annotations

import math

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import bell_partials as engine

_URL = "https://www.hibberts.co.uk/wp-content/uploads/2021/12/wah_thesis_18_4_08.pdf"
_THESIS = (
    "W. A. Hibbert, The Quantification of Strike Pitch and Pitch Shifts in Church Bells, thesis, The Open University "
    "(2008), "
)

_PARADOX = Source(
    cite=_THESIS + "chapter 1, table 1-1",
    url=_URL,
    quote="The only partials close to harmonic are the nominal, superquint and octave nominal with ratios "
    "approximately 2/2 : 3/2 : 4/2. The strike pitch of this bell (about 362Hz) does not appear as a frequency in the "
    "bell's sound, a phenomenon known as the strike note paradox.",
)
_FREIBURG = Source(
    cite=_THESIS + "§4.2.4 The bell ‘Hosanna’ from Freiburg in Germany",
    url=_URL,
    quote="The lowest harmonic series involves the sequence of partials starting at 615.8 Hz … The first three partials "
    "of this series with ratios close to 1 : 1.5 : 2 are harmonic and give rise to a virtual pitch of 615.8 / 2 = "
    "307.9 Hz which corresponds with the 307.3 Hz measured in the experiment.",
)
_SECOND = Source(
    cite=_THESIS + "§4.2.3 Origin of the pitches observed, with table 4-1",
    url=_URL,
    quote="the frequencies of partials I-7, I-9 and I-11 are very close to the ratios 2 : 3 : 4 with the higher "
    "observed pitch. … Berlin - Freedom Bell 335.2 506.6 699.9 917.8 1149.5 1387.9 1897.4 [avg. low pitch] 338.6 "
    "[avg. high pitch] 456.0",
)
_SMALL = Source(
    cite=_THESIS + "§4.3.2 Conduct and results of experiment, with table 4-8",
    url=_URL,
    quote="At 2000Hz and above, partials such as the prime, tierce and hum play the leading role in pitch "
    "determination. … Nominal 2000, Hum 558.0, Prime 895.0",
)
_GAP = Source(
    cite=_THESIS + "table 4-6, Partials of St Mary le Tower 9th",
    url=_URL,
    quote="Partial, Frequency, Cents to nominal, Cents (single octave): … Prime 323.7 -1392.1 -192.1 … Nominal 723.4 0 0",
)
_CENTS = Source(
    cite=_THESIS + "§3.1.1 Acoustics of a typical bell, eq. (3-1)",
    url=_URL,
    quote="one cent is 1/100th of a semitone … cents = 1200/log_e(2) × log_e(f2/f1)",
)
_FADING = Source(
    cite=_THESIS + "§6.9.1 Test sound generation",
    url=_URL,
    quote="The hum (a relatively long lasting partial) decayed to 60% of its initial value in 1s. The rest of the "
    "partials decayed to 60% of their initial values in 200mS. These values were chosen to represent partial envelope "
    "decays measured in a number of bell recordings.",
)
_STRENGTHS = Source(
    cite=_THESIS + "table 6-5, Parameters for partials for virtual pitch tests",
    url=_URL,
    quote="Average amplitude: hum 2.79, prime 5.09, tierce 8.35, quint 1.00, nominal 10.60, superquint 8.79, octave "
    "nominal 7.10, I-7 4.94, I-8 4.03, I-9 3.30, I-10 2.05, I-11 1.52",
)

#: The shift that puts the Ipswich bell's nominal, 723.4 Hz, at the test's 2000 Hz.
_TO_2000 = 12 * math.log2(2000 / 723.4)


def _hum_leads_s() -> float:
    """Where ``2.79·0.6^t`` has caught up with ``10.60·0.6^(5t)``, by halving."""
    low, high = 0.0, 5.0
    for _ in range(60):
        mid = (low + high) / 2
        if 2.79 * 0.6**mid < 10.60 * 0.6 ** (mid / 0.2):
            low = mid
        else:
            high = mid
    return low


def _setting(**values: float | str) -> dict[str, float | str]:
    """The page as "Set it up" leaves it: the Ipswich bell at its own height, whole, at the stroke."""
    return {"bell": "ipswich", "shift": 0.0, "time_s": 0.0, **values}


CASES: tuple[Case, ...] = (
    Case(
        key="strike",
        unit="Hz",
        expected=lambda: 362.0,
        measured=lambda: engine.figures(engine.Setup()).heard_hz,
        # The source rounds to whole hertz: 361.7 against "about 362".
        tolerance=0.5 / 362,
        sources=(_PARADOX,),
        setting=_setting(),
    ),
    Case(
        key="freiburg",
        unit="Hz",
        expected=lambda: 307.3,
        measured=lambda: engine.figures(engine.Setup(bell="freiburg")).heard_hz,
        # Sung notes, their mean: Hibbert himself calls 307.9 and 307.3 the same.
        tolerance=0.003,
        sources=(_FREIBURG,),
        setting=_setting(bell="freiburg"),
    ),
    Case(
        key="second",
        unit="Hz",
        expected=lambda: 456.0,
        measured=lambda: engine.figures(engine.Setup(bell="berlin")).heard_hz,
        # Sung notes again, and the engine's bell is another recording: 914.5 Hz against 917.8 for I-7.
        tolerance=0.005,
        sources=(_SECOND,),
        setting=_setting(bell="berlin"),
    ),
    Case(
        key="small",
        unit="Hz",
        expected=lambda: 895.0,
        measured=lambda: engine.figures(engine.Setup(shift=_TO_2000)).heard_hz,
        # The table's prime is given to half a hertz.
        tolerance=0.25 / 895,
        sources=(_SMALL,),
        setting=_setting(shift=_TO_2000),
    ),
    Case(
        key="gap",
        unit="cent",
        expected=lambda: -192.1,
        measured=lambda: engine.figures(engine.Setup()).nearest_cents,
        # The table's frequencies are rounded to 0.1 Hz, half a cent at the prime.
        tolerance=0.5 / 192.1,
        sources=(_GAP, _CENTS),
        setting=_setting(),
    ),
    Case(
        key="hum",
        unit="s",
        expected=_hum_leads_s,
        measured=engine.hum_loudest_s,
        # The same crossing by halving and in closed form.
        tolerance=1e-9,
        sources=(_FADING, _STRENGTHS),
        derived=True,
        setting=_setting(time_s=0.7),
    ),
)
