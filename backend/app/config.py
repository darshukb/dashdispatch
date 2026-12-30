import os
from dotenv import load_dotenv

load_dotenv()

APP_NAME = "DashDispatch"
APP_VERSION = "2.0.0"

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./dashdispatch.db")
SECRET_KEY = os.getenv("SECRET_KEY", "dashdispatch-dev-secret-key-change-in-production-2026")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 24

# Default algorithm weights (must sum to 1.0)
DEFAULT_WEIGHT_DISTANCE = 0.40
DEFAULT_WEIGHT_ETA = 0.30
DEFAULT_WEIGHT_WORKLOAD = 0.20
DEFAULT_WEIGHT_RATING = 0.10

# Average rider speeds (km/h) for ETA calculation
DEFAULT_AVG_SPEED_KMH = 28.0
DEFAULT_MAX_WORKLOAD = 3
