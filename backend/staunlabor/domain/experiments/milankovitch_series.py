"""The numbers behind the beat of the ice ages (:mod:`milankovitch_cycles`): the sums of
sines the earth's axis and path follow, and what the mud of the deep sea kept.

**The sines** are A. Berger's solution of 1978 ("Long-Term Variations of Daily Insolation
and Quaternary Climatic Changes", J. Atmos. Sci. 35, 2362–2367; "A Simple Algorithm to
Compute Long-Term Variations of Daily Insolation", Louvain-la-Neuve, Contribution 18), read
as code in the climate model E3SM (``share/util/shr_orb_mod.F90``), since the paper itself
stands behind a check for robots. Each term is an amplitude, a rate in arcseconds a year and
a phase in degrees at 1950. Berger's algorithm has 47 terms for the tilt, 19 for the path
and 78 for the turning of the axis; the smallest move nothing one could see, so the first 10
and the first 5 are kept of the tilt's and the turning's, and all 19 of the path's.

**The mud** is the LR04 stack: L. E. Lisiecki and M. E. Raymo, "A Pliocene-Pleistocene stack
of 57 globally distributed benthic δ18O records", Paleoceanography 20 (2005), PA1003,
doi:10.1029/2004PA001071; data doi:10.1594/PANGAEA.704257 (CC BY 3.0), every second of its
thousand-year steps, in hundredths of a per mil, from the present back.
"""

from __future__ import annotations

#: The tilt about its middle: amplitude (arcseconds), rate (arcseconds a year), phase (degrees).
TILT_TERMS = (
    (-2462.2214466, 31.609974, 251.9025),
    (-857.3232075, 32.620504, 280.8325),
    (-629.3231835, 24.172203, 128.3057),
    (-414.2804924, 31.983787, 292.7252),
    (-311.7632587, 44.828336, 15.3747),
    (308.9408604, 30.973257, 263.7951),
    (-162.5533601, 43.668246, 308.4258),
    (-116.1077911, 32.246691, 240.0099),
    (101.1189923, 30.599444, 222.9725),
    (-67.6856209, 42.681324, 268.7809),
)
#: The path's shape and the direction of its nearest point: amplitude (a share), rate, phase.
ORBIT_TERMS = (
    (0.01860798, 4.207205, 28.620089),
    (0.01627522, 7.346091, 193.788772),
    (-0.0130066, 17.857263, 308.307024),
    (0.00988829, 17.220546, 320.199637),
    (-0.003367, 16.846733, 279.376984),
    (0.00333077, 5.199079, 87.195),
    (-0.002354, 18.231076, 349.129677),
    (0.00140015, 26.216758, 128.443387),
    (0.001007, 6.359169, 154.14388),
    (0.000857, 16.210016, 291.269597),
    (0.0006499, 3.065181, 114.860583),
    (0.000599, 16.583829, 332.092251),
    (0.000378, 18.49398, 296.414411),
    (-0.000337, 6.190953, 145.76991),
    (0.000276, 18.867793, 337.237063),
    (0.000182, 17.425567, 152.092288),
    (-0.000174, 6.186001, 126.839891),
    (-0.000124, 18.417441, 210.667199),
    (0.0000125, 0.667863, 72.108838),
)
#: The unevenness of the axis's turning: amplitude (arcseconds), rate, phase.
TURN_TERMS = (
    (7391.022589, 31.609974, 251.9025),
    (2555.1526947, 32.620504, 280.8325),
    (2022.7629188, 24.172203, 128.3057),
    (-1973.6517951, 0.636717, 348.1074),
    (1240.2321818, 31.983787, 292.7252),
)

#: Years between two values of the mud, in thousands.
MUD_STEP_KA = 2
#: δ18O of shells from the sea floor, hundredths of a per mil, from the present back to 800,000 years.
#: Text, as the formatter would give each of the 401 numbers a line of its own.
_MUD_TEXT = (
    "323 318 330 333 342 352 392 428 475 502 499 488 481 467 475 462 460 459 445 441 455 450 448 436 445 "
    "434 431 438 435 449 460 460 436 457 442 432 421 403 406 405 390 380 382 406 411 406 398 384 375 390 "
    "381 386 392 400 411 404 403 381 358 344 327 318 327 316 371 367 420 470 482 489 498 475 482 477 471 "
    "475 464 466 478 469 469 466 468 448 448 450 446 428 439 444 439 448 440 447 446 428 376 384 382 382 "
    "353 363 378 377 371 357 361 356 353 372 398 438 439 429 419 430 417 384 366 351 344 368 405 438 438 "
    "450 463 457 443 451 446 445 442 450 433 451 444 438 430 431 414 398 386 382 402 410 427 433 423 417 "
    "402 406 407 405 385 380 379 377 369 376 366 353 321 323 323 330 339 351 408 417 460 483 476 468 449 "
    "467 447 440 446 458 454 450 436 432 440 436 442 434 421 419 419 405 408 402 392 396 397 392 372 354 "
    "332 317 320 319 317 315 331 341 351 375 377 394 392 450 472 498 505 508 507 479 476 496 482 482 477 "
    "475 473 460 462 455 456 461 444 446 438 433 432 439 430 422 412 401 379 376 367 354 363 383 383 382 "
    "384 375 391 401 416 414 422 410 401 407 395 388 383 397 392 397 401 427 455 454 453 445 446 451 455 "
    "450 452 429 439 425 414 414 401 386 400 391 359 373 346 350 369 413 431 418 419 409 402 390 389 399 "
    "407 397 377 380 380 349 352 353 366 381 409 431 463 490 501 508 505 493 500 480 501 475 468 472 475 "
    "471 479 477 457 458 464 480 458 450 465 442 452 446 440 426 414 415 403 413 395 370 371 364 350 357 "
    "365 376 384 393 403 398 406 429 461 475 466 465 444 432 416 416 402 415 419 421 411 417 448 467 459 "
    "460 448 455 459 426 433 411 428 411 407 399 387 376 364 356 348 354 355 368 370 416 427 474 467 468 "
    "468"
)
MUD = tuple(int(value) for value in _MUD_TEXT.split())
