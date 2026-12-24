"""The shadow of the earth's core, checked: three travel times through the IASPEI
1991 model against TauP's own (a P wave a quarter and an S wave a quarter round, a P
wave straight through the middle); the ring in which the core gathers its waves;
and both edges of the shadow in Inge Lehmann's sketch of 1936, as she recalls them.

The task's references were written from memory. Of Kennett and Engdahl's paper
of 1991 only the abstract was read: the model is ObsPy's table of it, the times the output of the Java TauP
that ObsPy keeps for its tests. The IRIS travel-time service is retired, the US
Geological Survey's pages answered 403 and 404 and were left alone. Lehmann's paper of
1936 was not read either: the numbers are her own, from her recollections of 1987.
Wikipedia's "104° and 140°" (IRIS has the same) is not what the model's rays leave
out, 98 to 144, and the page gives both.

The page draws the browser port (``simulate/core.ts``), held to this engine by
``engine-cases.json``. The expected values are the sources' numbers, never the
engine's.
"""

from __future__ import annotations

from staunlabor.domain.checks import Case, Source
from staunlabor.domain.experiments import seismic_shadow as engine

_TAUP = "ObsPy, output of the Java TauP toolkit kept for its tests (java_tauptime_testoutput)"
_URL_TAUP = "https://github.com/obspy/obspy/blob/master/obspy/taup/tests/data/TauP_test_data/java_tauptime_testoutput"
_LEHMANN = "I. Lehmann, “Seismology in the Days of Old”, Eos 68(3), 1987, p. 35"
_URL_LEHMANN = "https://courses.seas.harvard.edu/climate/eli/Courses/EPS281r/Sources/Inner-Core/Lehmann-1988-EOS.pdf"

_MODEL = Source(
    cite="ObsPy, the IASPEI 1991 model as a table (iasp91.tvel; Kennett & Engdahl, 1991)",
    url="https://github.com/obspy/obspy/blob/master/obspy/taup/data/iasp91.tvel",
    quote="2889.000   13.6908    7.3015    5.5515 / 2889.000    8.0088    0.0000    9.9145",
)
_P90 = Source(
    cite=_TAUP,
    url=_URL_TAUP,
    quote="Model: iasp91 … 90.00     0.0   P             781.33     4.640     14.01    14.01    90.00   = P",
)
_S90 = Source(
    cite=_TAUP,
    url=_URL_TAUP,
    quote="Model: iasp91 … 90.00     0.0   S            1435.77     9.199     16.14    16.14    90.00   = S",
)
_THROUGH = Source(
    cite=_TAUP,
    url=_URL_TAUP,
    quote="Model: iasp91 … 180.00     0.0   PKIKP    1212.08     0.000      0.00     0.00   180.00   = PKIKP",
)
_RING = Source(
    cite="Wikipedia (Deutsch), “Erdkern”",
    url="https://de.wikipedia.org/wiki/Erdkern",
    quote="Der Erdkern wirkt für die PKP-Phasen wie eine Linse, die zu einem Brennkreis in ca. 145° Entfernung vom "
    "Epizentrum führt. Da der Erdkern alle direkten P-Phasen zwischen einer Entfernung von 100° bis 145° durch diesen "
    "Effekt ablenkt, bildet sich hier der ringförmige sogenannte Kernschatten.",
)
_SKETCH = Source(
    cite=_LEHMANN,
    url=_URL_LEHMANN,
    quote="I considered a globe in which a hard mantle surrounded a softer core, the radius of which I took to be five "
    "ninths of the surrounding sphere. The velocity of the longitudinal waves was 10 km/s in the mantle and 8 km/s in "
    "the core. … The P curve that resulted from waves confined to the mantle ended at 112° distance from the "
    "epicenter.",
)
_NO_RAYS = Source(
    cite=_LEHMANN,
    url=_URL_LEHMANN,
    quote="No rays emerged at epicentral distances between 112° and 154°",
)


def _first(earth: str, wave: str, station_deg: float) -> float:
    return engine.figures(engine.Listening(earth, wave, station_deg)).first_s


def _setting(earth: str, wave: str, station_deg: float) -> dict[str, float | str]:
    return {"earth": earth, "wave": wave, "station_deg": station_deg}


#: The model's shells are 100 km thick at most: a few hundredths of a second in a quarter of an hour.
_SHELLS = 0.0002

CASES: tuple[Case, ...] = (
    Case(
        key="quarter",
        unit="s",
        expected=lambda: 781.33,
        measured=lambda: _first("inner", "p", 90.0),
        tolerance=_SHELLS,
        sources=(_P90, _MODEL),
        setting=_setting("inner", "p", 90.0),
    ),
    Case(
        key="shear",
        unit="s",
        expected=lambda: 1435.77,
        measured=lambda: _first("inner", "s", 90.0),
        tolerance=_SHELLS,
        sources=(_S90, _MODEL),
        setting=_setting("inner", "s", 90.0),
    ),
    Case(
        key="through",
        unit="s",
        expected=lambda: 1212.08,
        measured=lambda: _first("inner", "p", 180.0),
        tolerance=_SHELLS,
        sources=(_THROUGH, _MODEL),
        setting=_setting("inner", "p", 180.0),
    ),
    Case(
        key="ring",
        unit="°",
        expected=lambda: 145.0,
        measured=lambda: engine.figures(engine.Listening("liquid", "p", 145.0)).shadow_to,
        # "ca. 145°": rounded to whole degrees.
        tolerance=0.01,
        sources=(_RING,),
        setting=_setting("liquid", "p", 145.0),
    ),
    Case(
        key="sketch_near",
        unit="°",
        expected=lambda: 112.0,
        measured=lambda: engine.figures(engine.Listening("sketch", "p", 112.0)).shadow_from,
        # She gives whole degrees; the grazing chord ends at 2·arccos(5/9) = 112.5°.
        tolerance=0.005,
        sources=(_SKETCH,),
        setting=_setting("sketch", "p", 112.0),
    ),
    Case(
        key="sketch_far",
        unit="°",
        expected=lambda: 154.0,
        measured=lambda: engine.figures(engine.Listening("sketch", "p", 154.0)).shadow_to,
        tolerance=0.005,
        sources=(_NO_RAYS, _SKETCH),
        setting=_setting("sketch", "p", 154.0),
    ),
)
