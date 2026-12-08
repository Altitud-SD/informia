import sys
from pathlib import Path

# Ensure `backend/` is on sys.path when Vercel executes `backend/api/index.py`
BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.main import app  # noqa: E402, F401
