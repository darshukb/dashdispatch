from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Admin
from ..schemas import LoginRequest, TokenResponse, AdminResponse, AdminProfileUpdate
from ..auth import verify_password, create_access_token, get_current_admin

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    admin = db.query(Admin).filter(Admin.email == payload.email.strip().lower()).first()
    if not admin or not verify_password(payload.password, admin.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password. Demo login: admin@dashdispatch.io / admin123",
        )
    token = create_access_token(admin.id, admin.email)
    return TokenResponse(access_token=token, admin=admin)


@router.get("/me", response_model=AdminResponse)
def get_me(admin: Admin = Depends(get_current_admin)):
    return admin


@router.put("/profile", response_model=AdminResponse)
def update_profile(
    payload: AdminProfileUpdate,
    admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    if payload.name is not None:
        admin.name = payload.name.strip()
        parts = admin.name.split()
        admin.avatar_initials = (parts[0][0] + (parts[-1][0] if len(parts) > 1 else "")).upper()
    if payload.phone is not None:
        admin.phone = payload.phone.strip()
    if payload.role is not None:
        admin.role = payload.role.strip()
    db.commit()
    db.refresh(admin)
    return admin
