from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class UserMeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    full_name: str
    email: str | None = None
    avatar_url: str | None = None
    bio: str | None = None
    city: str | None = None
    preferred_localities: list[str]
    occupation: str
    institution: str | None = None
    profile_visibility: str
    account_status: str
    role: str
    roles: list[str]
    created_at: datetime
    updated_at: datetime
