"""Xuat du lieu mau cho ban web (web/vision/test/fixtures.json).

Gom: he so bo loc (SOS, zi, padlen) va, voi moi clip trong labels.csv, chuoi y co tay (15 Hz)
cung ket qua cua ban Python de ban JS so khop.
Dung: python export_fixtures.py clips labels.csv ../web/vision/test/fixtures.json
"""
import csv
import json
import os
import sys

import numpy as np
from scipy.signal import butter, find_peaks, sosfilt_zi

from cpr_rate import BAND, FS, bandpass, extract_signal, rate_fft, rate_peaks


def main(clips, labels, out):
    sos = butter(3, BAND, btype="bandpass", fs=FS, output="sos")
    nz = min((sos[:, 2] == 0).sum(), (sos[:, 5] == 0).sum())
    padlen = int(3 * (2 * len(sos) + 1 - nz))
    data = {
        "fs": FS,
        "band": list(BAND),
        "sos": sos.tolist(),
        "zi": sosfilt_zi(sos).tolist(),
        "padlen": padlen,
        "clips": [],
    }
    for row in csv.DictReader(open(labels, encoding="utf-8")):
        t, y, det = extract_signal(os.path.join(clips, row["clip"]))
        t0, t1 = float(row["t0"]), float(row["t1"])
        bpm = float(row["manual_bpm"])
        m = (t >= t0) & (t <= t1)
        w = y[m]
        yb = bandpass(w)
        s = np.std(yb)
        pk, _ = find_peaks(yb, distance=int(FS / 3.2), prominence=0.4 * s)
        data["clips"].append({
            "clip": row["clip"],
            "manual_bpm": bpm,
            "t0": t0,
            "t1": t1,
            # so lan ep dem tay: (so khoang) + 1
            "manual_count": int(round(bpm * (t1 - t0) / 60.0)) + 1,
            "det": det,
            "t": [round(v, 4) for v in t.tolist()],
            "y": [round(v, 6) for v in y.tolist()],
            "py": {
                "peaks": rate_peaks(w),
                "fft": rate_fft(w),
                "bandpassed": [round(v, 8) for v in yb.tolist()],
                "peak_idx": pk.tolist(),
            },
        })
        print(row["clip"], "ok", len(t), "mau")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        json.dump(data, f)
    print("da ghi", out)


if __name__ == "__main__":
    main(*sys.argv[1:4])
