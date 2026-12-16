from datetime import date
from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from tests.conftest import make_jwt_token, seed_profile, seed_user_preference


def test_flatmates_empty_results(client: TestClient) -> None:
    response = client.get("/api/v1/flatmates")
    assert response.status_code == 200
    assert response.json() == {
        "items": [],
        "pagination": {
            "page": 1,
            "page_size": 20,
            "total": 0,
            "total_pages": 0,
        },
    }


def test_flatmates_privacy_opt_in_and_adult_visibility_rules(
    client: TestClient,
    db_session: Session,
) -> None:
    eligible = seed_profile(
        db_session,
        full_name="Ananya Rao",
        city="Bengaluru",
        occupation="Product Designer",
        account_status="active",
    )
    eligible.bio = "Quiet weekday evenings."
    eligible.preferred_localities = ["Indiranagar", "Koramangala"]
    db_session.commit()
    seed_user_preference(
        db_session,
        user_id=eligible.id,
        is_flatmate_discoverable=True,
        is_adult=True,
    )

    # Not opted in
    not_opted_in = seed_profile(db_session, full_name="Opted Out User")
    seed_user_preference(
        db_session,
        user_id=not_opted_in.id,
        is_flatmate_discoverable=False,
        is_adult=True,
    )

    # Non-adult profile (neither discoverable nor adult)
    minor_profile = seed_profile(db_session, full_name="Minor User")
    seed_user_preference(
        db_session,
        user_id=minor_profile.id,
        is_flatmate_discoverable=False,
        is_adult=False,
    )

    # Private visibility even if discoverable + adult
    private_profile = seed_profile(db_session, full_name="Private User")
    private_profile.profile_visibility = "private"
    db_session.commit()
    seed_user_preference(
        db_session,
        user_id=private_profile.id,
        is_flatmate_discoverable=True,
        is_adult=True,
    )

    # Matches-only visibility
    matches_only = seed_profile(db_session, full_name="Matches Only User")
    matches_only.profile_visibility = "matches_only"
    db_session.commit()
    seed_user_preference(
        db_session,
        user_id=matches_only.id,
        is_flatmate_discoverable=True,
        is_adult=True,
    )

    # Suspended account
    suspended = seed_profile(db_session, full_name="Suspended User", account_status="suspended")
    seed_user_preference(
        db_session,
        user_id=suspended.id,
        is_flatmate_discoverable=True,
        is_adult=True,
    )

    # Profile without user_preferences row
    no_prefs = seed_profile(db_session, full_name="No Prefs User")

    list_res = client.get("/api/v1/flatmates")
    assert list_res.status_code == 200
    body = list_res.json()
    assert body["pagination"]["total"] == 1
    assert len(body["items"]) == 1
    item = body["items"][0]
    assert item["id"] == str(eligible.id)
    assert item["display_name"] == "Ananya Rao"
    assert item["initials"] == "AR"
    assert item["preferred_city"] == "Bengaluru"
    assert item["preferred_locality"] == "Indiranagar"
    assert item["lifestyle"] == {
        "sleep_schedule": "early_bird",
        "cleanliness": "structured",
        "work_mode": "hybrid",
        "smoking_allowed": False,
        "pets_friendly": True,
        "guests_frequency": "occasionally",
    }

    # Ensure sensitive/private fields never leak
    for forbidden_key in (
        "email",
        "phone",
        "account_status",
        "profile_visibility",
        "non_negotiables",
        "additional_preferences",
        "approximate_address",
    ):
        assert forbidden_key not in item
    assert "never expose publicly" not in str(body)

    # Detail succeeds for eligible user
    detail_ok = client.get(f"/api/v1/flatmates/{eligible.id}")
    assert detail_ok.status_code == 200
    assert detail_ok.json()["display_name"] == "Ananya Rao"

    # Detail returns 404 for all ineligible or missing profiles
    for hidden_id in (
        not_opted_in.id,
        minor_profile.id,
        private_profile.id,
        matches_only.id,
        suspended.id,
        no_prefs.id,
        uuid4(),
    ):
        hidden_res = client.get(f"/api/v1/flatmates/{hidden_id}")
        assert hidden_res.status_code == 404
        assert hidden_res.json()["error"]["code"] == "FLATMATE_NOT_FOUND"


def test_flatmates_masks_email_display_names_and_unsafe_avatars(
    client: TestClient,
    db_session: Session,
) -> None:
    member = seed_profile(
        db_session,
        full_name="secret.user@example.com",
        city="Pune",
    )
    member.avatar_url = "javascript:alert(1)"
    db_session.commit()
    seed_user_preference(db_session, user_id=member.id, is_flatmate_discoverable=True, is_adult=True)

    res = client.get("/api/v1/flatmates")
    assert res.status_code == 200
    item = res.json()["items"][0]
    assert item["display_name"] == "RoomSync Member"
    assert "secret.user@example.com" not in str(res.json())
    assert item["avatar_url"] is None


def test_flatmates_search_filters_sorting_and_pagination(
    client: TestClient,
    db_session: Session,
) -> None:
    p1 = seed_profile(db_session, full_name="Rohan Kulkarni", city="Bengaluru", occupation="Data Analyst")
    p1.preferred_localities = ["Indiranagar"]
    p1.bio = "Remote analyst looking for calm flat."
    db_session.commit()
    seed_user_preference(
        db_session,
        user_id=p1.id,
        max_budget=18000,
        work_schedule="remote",
        sleep_schedule="flexible",
        cleanliness_level=3,
        smoking_preference="no_smoking",
        pet_preference="no_pets",
        updated_offset_seconds=10,
    )

    p2 = seed_profile(db_session, full_name="Meera Nair", city="Bengaluru", occupation="M.Tech Candidate")
    p2.preferred_localities = ["Koramangala"]
    p2.bio = "Graduate researcher near campus."
    db_session.commit()
    seed_user_preference(
        db_session,
        user_id=p2.id,
        max_budget=25000,
        work_schedule="student",
        sleep_schedule="early_bird",
        cleanliness_level=5,
        smoking_preference="no_smoking",
        pet_preference="pet_friendly",
        updated_offset_seconds=30,
    )

    p3 = seed_profile(db_session, full_name="Kabir Mehta", city="Pune", occupation="Backend Engineer")
    p3.preferred_localities = ["Baner"]
    db_session.commit()
    seed_user_preference(
        db_session,
        user_id=p3.id,
        max_budget=15000,
        work_schedule="hybrid",
        sleep_schedule="night_owl",
        cleanliness_level=2,
        updated_offset_seconds=20,
    )

    # Newest sort + pagination
    page1 = client.get("/api/v1/flatmates?sort=newest&page=1&page_size=2")
    assert page1.status_code == 200
    body1 = page1.json()
    assert [item["display_name"] for item in body1["items"]] == ["Meera Nair", "Kabir Mehta"]
    assert body1["pagination"] == {"page": 1, "page_size": 2, "total": 3, "total_pages": 2}

    page2 = client.get("/api/v1/flatmates?sort=newest&page=2&page_size=2")
    assert page2.status_code == 200
    assert [item["display_name"] for item in page2.json()["items"]] == ["Rohan Kulkarni"]

    # Budget sorting
    asc_res = client.get("/api/v1/flatmates?sort=budget_asc")
    assert [item["max_budget"] for item in asc_res.json()["items"]] == [15000, 18000, 25000]

    desc_res = client.get("/api/v1/flatmates?sort=budget_desc")
    assert [item["max_budget"] for item in desc_res.json()["items"]] == [25000, 18000, 15000]

    # City + work_mode + max_budget filter
    filtered = client.get(
        "/api/v1/flatmates?city=Bengaluru&work_mode=remote&sleep_schedule=flexible&max_budget=20000"
    )
    assert filtered.status_code == 200
    assert filtered.json()["pagination"]["total"] == 1
    assert filtered.json()["items"][0]["display_name"] == "Rohan Kulkarni"

    # Search q + locality filter
    q_res = client.get("/api/v1/flatmates?q=Koramangala&locality=Koramangala")
    assert q_res.status_code == 200
    assert q_res.json()["pagination"]["total"] == 1
    assert q_res.json()["items"][0]["display_name"] == "Meera Nair"

    # Whitespace-only filters are treated as unset
    blank_res = client.get("/api/v1/flatmates?q=%20%20&city=%20")
    assert blank_res.status_code == 200
    assert blank_res.json()["pagination"]["total"] == 3


def test_flatmates_invalid_queries_return_422(client: TestClient) -> None:
    invalid_urls = [
        "/api/v1/flatmates?page=0",
        "/api/v1/flatmates?page_size=101",
        "/api/v1/flatmates?min_budget=30000&max_budget=15000",
        "/api/v1/flatmates?sort=invalid_sort",
        "/api/v1/flatmates/not-a-uuid",
    ]
    for url in invalid_urls:
        res = client.get(url)
        assert res.status_code == 422, f"Expected 422 for {url}, got {res.status_code}"


def test_flatmate_preferences_require_auth_and_enforce_adult_opt_in(
    client: TestClient,
    db_session: Session,
    rsa_keypair,
) -> None:
    private_key, _ = rsa_keypair
    active_user = seed_profile(db_session, full_name="Divya Sharma", city="Delhi NCR")
    suspended_user = seed_profile(db_session, full_name="Blocked User", account_status="suspended")

    # Unauthenticated requests must be rejected
    assert client.get("/api/v1/flatmates/me/preferences").status_code == 401
    assert client.put("/api/v1/flatmates/me/preferences", json={}).status_code == 401

    # Suspended user must receive 403
    suspended_token = make_jwt_token(private_key, sub=str(suspended_user.id))
    assert (
        client.get(
            "/api/v1/flatmates/me/preferences",
            headers={"Authorization": f"Bearer {suspended_token}"},
        ).status_code
        == 403
    )

    active_token = make_jwt_token(private_key, sub=str(active_user.id))
    headers = {"Authorization": f"Bearer {active_token}"}

    # Initial GET returns default non-discoverable preferences
    init_res = client.get("/api/v1/flatmates/me/preferences", headers=headers)
    assert init_res.status_code == 200
    assert init_res.json()["is_flatmate_discoverable"] is False
    assert init_res.json()["is_adult"] is False

    # Opt-in without is_adult=True is rejected
    underage_opt_in = client.put(
        "/api/v1/flatmates/me/preferences",
        headers=headers,
        json={"is_flatmate_discoverable": True, "is_adult": False},
    )
    assert underage_opt_in.status_code == 422

    # Attempting to inject user_id in payload is forbidden
    spoof_res = client.put(
        "/api/v1/flatmates/me/preferences",
        headers=headers,
        json={
            "user_id": str(uuid4()),
            "is_flatmate_discoverable": True,
            "is_adult": True,
        },
    )
    assert spoof_res.status_code == 422

    # Valid adult opt-in persists and becomes visible in /api/v1/flatmates
    ok_res = client.put(
        "/api/v1/flatmates/me/preferences",
        headers=headers,
        json={
            "min_budget": 15000,
            "max_budget": 24000,
            "cleanliness_level": 4,
            "sleep_schedule": "flexible",
            "work_schedule": "hybrid",
            "smoking_preference": "no_smoking",
            "pet_preference": "pet_friendly",
            "guest_preference": "occasionally",
            "move_in_date": date(2027, 2, 1).isoformat(),
            "is_adult": True,
            "is_flatmate_discoverable": True,
            "age_range": "22-25",
        },
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["user_id"] == str(active_user.id)
    assert ok_res.json()["is_flatmate_discoverable"] is True

    discovery_res = client.get("/api/v1/flatmates")
    assert discovery_res.status_code == 200
    assert discovery_res.json()["pagination"]["total"] == 1
    assert discovery_res.json()["items"][0]["id"] == str(active_user.id)
    assert discovery_res.json()["items"][0]["move_in_window"] == "February 2027"
