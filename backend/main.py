"""
FastAPI Backend — Main Application
CrowdGuard AI · backend/main.py
"""
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from backend.routes.venue import router as venue_router
from backend.routes.simulate import router as simulate_router

load_dotenv()

app = FastAPI(
    title="CrowdGuard AI API",
    description="Crowd safety simulation backend — synthetic agent-based modeling for event safety.",
    version="1.0.0",
)

# CORS — allow frontend dev server and production Vercel URL
cors_origins = [
    "http://localhost:5173",
    "http://localhost:3000",
    os.getenv("CORS_ORIGIN", "http://localhost:5173"),
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount routers
app.include_router(venue_router, prefix="/venue", tags=["Venue"])
app.include_router(simulate_router, prefix="/simulate", tags=["Simulation"])


@app.get("/health", tags=["Health"])
async def health_check():
    """Phase 2 Link handshake endpoint — verify backend is live."""
    return {"status": "ok", "service": "CrowdGuard AI API", "version": "1.0.0"}
