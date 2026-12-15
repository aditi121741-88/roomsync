from typing import Annotated

from fastapi import APIRouter, Depends

from app.api.dependencies import get_current_active_user
from app.schemas.common import ErrorEnvelope
from app.schemas.user import UserMeResponse

router = APIRouter(prefix="/users", tags=["Users"])


@router.get(
    "/me",
    response_model=UserMeResponse,
    summary="Get authenticated current user profile",
    responses={
        401: {"model": ErrorEnvelope},
        403: {"model": ErrorEnvelope},
    },
)
def read_current_user(
    current_user: Annotated[UserMeResponse, Depends(get_current_active_user)],
) -> UserMeResponse:
    return current_user
