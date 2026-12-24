# Harshal Gawande, engineering portfolio

Live at https://harshalg868.github.io

Multi-page static site: `index.html` (home), `bldc.html` (sensorless BLDC controller), `dcm.html` (DC motor driver), `lf.html` (PID line follower).

Run locally with a small server, because the 3D board loads as an ES module:

```
python -m http.server 8000
```

then open http://localhost:8000.
