from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

# ✅ Import database and settings
from .database import Base, engine, settings

# ✅ Import routers
from .routers import reports, admin, ai

app = FastAPI(title="Civic Guardian API")

# -------------------- CORS --------------------
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]


app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -------------------- Create DB tables --------------------
Base.metadata.create_all(bind=engine)

# -------------------- Static files --------------------
app.mount("/static", StaticFiles(directory=settings.STATIC_DIR), name="static")

# -------------------- Routers --------------------
# ✅ Prefix stays here (remove prefix from ai.py)
app.include_router(reports.router, prefix="/reports", tags=["Reports"])
app.include_router(ai.router, prefix="/ai", tags=["AI"])
app.include_router(admin.router, prefix="/admin", tags=["Admin"])

# -------------------- Root endpoint --------------------
@app.get("/")
async def root():
    return {"message": "Civic Guardian API running"}

# -------------------- Health Check --------------------
@app.get("/health")
async def health_check():
    return {"status": "ok"}
