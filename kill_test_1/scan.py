"""Quet clip tho de tim doan ep tim lien tuc: cua so 10 s, nhip 80-160, tin hieu co tay tuan hoan ro.
Dung: python scan.py clips_raw/*.mp4
In ra cac doan ung vien (bat dau, ket thuc, nhip uoc luong, ti le phat hien, ty le nang luong trong dai tan)."""
import sys

import cv2
import mediapipe as mp
import numpy as np
from mediapipe.tasks.python import BaseOptions, vision

from cpr_rate import FS, LEFT_WRIST, MODEL, RIGHT_WRIST, bandpass, rate_fft, rate_peaks

WIN, HOP = 10.0, 2.0


def raw_signal(path):
    opts = vision.PoseLandmarkerOptions(base_options=BaseOptions(model_asset_path=MODEL),
                                        running_mode=vision.RunningMode.VIDEO, num_poses=1)
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    n_out, i, out = 0, 0, []
    with vision.PoseLandmarker.create_from_options(opts) as lm:
        while True:
            ok, fr = cap.read()
            if not ok:
                break
            t = i / fps
            i += 1
            if t + 1e-9 < n_out / FS:
                continue
            n_out += 1
            img = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(fr, cv2.COLOR_BGR2RGB))
            r = lm.detect_for_video(img, int(round(t * 1000)))
            if r.pose_landmarks:
                p = r.pose_landmarks[0]
                out.append(np.mean([p[LEFT_WRIST].y, p[RIGHT_WRIST].y]))
            else:
                out.append(np.nan)
    cap.release()
    return np.array(out)


def periodicity(x):
    """Ti le nang luong trong dai 1.3-2.7 Hz tren tong nang luong (bo DC)."""
    x = x - np.mean(x)
    f = np.fft.rfftfreq(len(x), 1 / FS)
    s = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2
    tot = s[f > 0.3].sum()
    return s[(f >= 1.3) & (f <= 2.7)].sum() / tot if tot > 0 else 0.0


for path in sys.argv[1:]:
    y = raw_signal(path)
    print(f"== {path}  ({len(y) / FS:.0f}s, phat hien {np.mean(~np.isnan(y)):.0%})")
    w, h = int(WIN * FS), int(HOP * FS)
    found = False
    for s in range(0, max(len(y) - w, 0) + 1, h):
        seg = y[s:s + w]
        det = np.mean(~np.isnan(seg))
        if det < 0.9:
            continue
        seg = np.interp(np.arange(w), np.where(~np.isnan(seg))[0], seg[~np.isnan(seg)])
        pw = periodicity(seg)
        if pw >= 0.5 and np.std(seg) > 0.004:
            found = True
            print(f"  {s / FS:6.1f}-{(s + w) / FS:6.1f}s  fft={rate_fft(seg):5.1f}  "
                  f"dinh={rate_peaks(seg) or float('nan'):5.1f}  tuan_hoan={pw:.2f}  bien_do={np.std(seg):.4f}")
    if not found:
        print("  (khong co doan ung vien)")
