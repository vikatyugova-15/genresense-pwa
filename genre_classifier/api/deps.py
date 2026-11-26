from typing import Optional

from fastapi import Depends, HTTPException, Cookie

from db.sessions import get_session


async def get_session_data(
    session_id: Optional[str] = Cookie(None, alias="session_id"),
) -> Optional[dict]:
    if not session_id:
        return None
    return await get_session(session_id)


async def get_current_user(
    session: Optional[dict] = Depends(get_session_data),
) -> int:
    if not session:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return session["user_id"]


async def get_current_user_optional(
    session: Optional[dict] = Depends(get_session_data),
) -> Optional[int]:
    if not session:
        return None
    return session["user_id"]


async def get_current_role(
    session: Optional[dict] = Depends(get_session_data),
) -> Optional[str]:
    if not session:
        return None
    return session.get("role")