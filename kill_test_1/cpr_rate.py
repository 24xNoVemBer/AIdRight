"""Kill test 1: do nhip ep tim tu camera (MediaPipe Pose, co tay).

Dung:
  python cpr_rate.py extract clips/01.mp4            # in nhip uoc luong 1 clip
  python cpr_rate.py score clips labels.csv          # cham ca bo clip
  python cpr_rate.py selftest                        # thu phan xu ly tin hieu, khong can video

labels.csv: clip,manual_bpm[,t0,t1]   (vi du: 01.mp4,108,5.88,20.98; t0,t1 = doan da dem tay, giay)
Qua: sai so <= 5 lan/phut o >= 8/10 clip.
"""
import argparse
import csv
import os
import sys

import numpy as np
from scipy.signal import butter, find_peaks, sosfiltfilt

FS = 15.0            # tan so xu ly (tai lieu: quay 30 fps, xu ly 15 fps)
BAND = (1.0, 3.0)    # Hz, tuong ung 60-180 lan/phut
PASS_ERR = 5.0       # lan/phut
MODEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), "pose_landmarker_full.task")
LEFT_WRIST, RIGHT_WRIST = 15, 16


def bandpass(x, fs=FS, band=BAND):
    sos = butter(3, band, btype="bandpass", fs=fs, output="sos")
    return sosfiltfilt(sos, x - np.mean(x))


def rate_peaks(x, fs=FS):
    """Dem dinh tren tin hieu da loc. Tra ve lan/phut hoac None."""
    y = bandpass(x, fs)
    s = np.std(y)
    if s < 1e-6:
        return None
    peaks, _ = find_peaks(y, distance=int(fs / 3.2), prominence=0.4 * s)
    if len(peaks) < 4:
        return None
    return (len(peaks) - 1) / ((peaks[-1] - peaks[0]) / fs) * 60.0


def rate_fft(x, fs=FS):
    y = bandpass(x, fs) * np.hanning(len(x))
    n = 1 << 14
    spec = np.abs(np.fft.rfft(y, n))
    f = np.fft.rfftfreq(n, 1 / fs)
    m = (f >= BAND[0]) & (f <= BAND[1])
    return f[m][np.argmax(spec[m])] * 60.0


def extract_signal(path, fs=FS):
    """Doc video, lay y trung binh cua co tay (toa do chuan hoa) tai fs. Tra (t, y, ti_le_phat_hien)."""
    import cv2
    import mediapipe as mp
    from mediapipe.tasks.python import BaseOptions, vision

    if not os.path.exists(MODEL):
        sys.exit(f"Thieu model: {MODEL}")
    opts = vision.PoseLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=MODEL),
        running_mode=vision.RunningMode.VIDEO,
        num_poses=1,
    )
    cap = cv2.VideoCapture(path)
    if not cap.isOpened():
        sys.exit(f"Khong mo duoc video: {path}")
    src_fps = cap.get(cv2.CAP_PROP_FPS) or 30.0
    step, next_t, i = 1.0 / fs, 0.0, 0
    ts, ys, seen = [], [], 0
    with vision.PoseLandmarker.create_from_options(opts) as lm:
        while True:
            ok, frame = cap.read()
            if not ok:
                break
            t = i / src_fps
            i += 1
            if t + 1e-9 < next_t:
                continue
            next_t += step
            img = mp.Image(image_format=mp.ImageFormat.SRGB,
                           data=cv2.cvtColor(frame, cv2.COLOR_BGR2RGB))
            res = lm.detect_for_video(img, int(round(t * 1000)))
            seen += 1
            if res.pose_landmarks:
                p = res.pose_landmarks[0]
                ts.append(t)
                ys.append(np.mean([p[LEFT_WRIST].y, p[RIGHT_WRIST].y]))
    cap.release()
    if len(ts) < fs * 6:
        return np.array(ts), np.array(ys), len(ts) / max(seen, 1)
    # noi suy deu tai fs de bu khung bi mat
    tt = np.arange(ts[0], ts[-1], step)
    return tt, np.interp(tt, ts, ys), len(ts) / max(seen, 1)


def analyze(path, t0=None, t1=None, min_secs=6):
    t, y, det = extract_signal(path)
    if t0 is not None and len(t):
        m = (t >= t0) & (t <= t1)
        y = y[m]
    if len(y) < FS * min_secs:
        return {"peaks": None, "fft": None, "det": det, "secs": len(y) / FS}
    return {"peaks": rate_peaks(y), "fft": rate_fft(y), "det": det, "secs": len(y) / FS}


def cmd_extract(a):
    r = analyze(a.video)
    print(r)


def cmd_score(a):
    rows = list(csv.DictReader(open(a.labels, encoding="utf-8")))
    res = []
    for row in rows:
        path = os.path.join(a.clips, row["clip"])
        t0 = float(row["t0"]) if row.get("t0") else None
        t1 = float(row["t1"]) if row.get("t1") else None
        r = analyze(path, t0, t1, min_secs=3)
        truth = float(row["manual_bpm"])
        ep = abs(r["peaks"] - truth) if r["peaks"] else None
        ef = abs(r["fft"] - truth) if r["fft"] else None
        res.append((row["clip"], truth, r, ep, ef))
        fmt = lambda v: "  n/a" if v is None else f"{v:5.1f}"
        print(f"{row['clip']:<14} that={truth:5.1f}  dinh={fmt(r['peaks'])} (sai {fmt(ep)})  "
              f"fft={fmt(r['fft'])} (sai {fmt(ef)})  phat_hien={r['det']:.0%}")
    for name, idx in (("dem dinh", 3), ("FFT", 4)):
        errs = [x[idx] for x in res]
        ok = sum(1 for e in errs if e is not None and e <= PASS_ERR)
        valid = [e for e in errs if e is not None]
        mae = np.mean(valid) if valid else float("nan")
        print(f"[{name}] MAE={mae:.2f}  dat <= {PASS_ERR:g}: {ok}/{len(res)}")
    n = len(res)
    need = int(np.ceil(0.8 * n))
    best = max(sum(1 for x in res if x[i] is not None and x[i] <= PASS_ERR) for i in (3, 4))
    print(f"KET QUA: {'QUA' if best >= need else 'TRUOT'} (can {need}/{n})")


def cmd_selftest(_):
    rng = np.random.default_rng(0)
    worst = 0.0
    for bpm in (80, 100, 110, 120, 130):
        t = np.arange(0, 30, 1 / FS)
        x = 0.02 * np.sin(2 * np.pi * bpm / 60 * t) + 0.003 * t + rng.normal(0, 0.006, len(t))
        rp, rf = rate_peaks(x), rate_fft(x)
        print(f"that={bpm}  dinh={rp:.1f}  fft={rf:.1f}")
        worst = max(worst, abs(rp - bpm), abs(rf - bpm))
    print("sai so lon nhat:", round(worst, 2))
    assert worst < 2.0, "xu ly tin hieu lech"
    print("OK")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(required=True)
    p = sub.add_parser("extract"); p.add_argument("video"); p.set_defaults(f=cmd_extract)
    p = sub.add_parser("score"); p.add_argument("clips"); p.add_argument("labels"); p.set_defaults(f=cmd_score)
    p = sub.add_parser("selftest"); p.set_defaults(f=cmd_selftest)
    a = ap.parse_args()
    a.f(a)
