from uuid import uuid4

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from tests.conftest import seed_profile, seed_property


def test_properties_empty_results(client: TestClient) -> None:
    response = client.get("/api/v1/properties")
    assert response.status_code == 200
    body = response.json()
    assert body == {
        "items": [],
        "pagination": {
            "page": 1,
            "page_size": 20,
            "total": 0,
            "total_pages": 0,
        },
    }


def test_properties_visibility_restrictions(client: TestClient, db_session: Session) -> None:
    active_owner = seed_profile(db_session, full_name="Active Owner", account_status="active")
    suspended_owner = seed_profile(db_session, full_name="Suspended Owner", account_status="suspended")

    public_approved = seed_property(
        db_session,
        owner_id=active_owner.id,
        title="Visible Approved Studio",
        listing_status="active",
        verification_status="approved",
    )
    public_verified = seed_property(
        db_session,
        owner_id=active_owner.id,
        title="Visible Verified Room",
        listing_status="active",
        verification_status="verified",
    )
    draft_prop = seed_property(
        db_session,
        owner_id=active_owner.id,
        title="Draft Listing",
        listing_status="draft",
        verification_status="approved",
    )
    pending_prop = seed_property(
        db_session,
        owner_id=active_owner.id,
        title="Pending Review Listing",
        listing_status="active",
        verification_status="pending_review",
    )
    suspended_prop = seed_property(
        db_session,
        owner_id=suspended_owner.id,
        title="Suspended Owner Listing",
        listing_status="active",
        verification_status="approved",
    )

    response = client.get("/api/v1/properties")
    assert response.status_code == 200
    body = response.json()
    returned_ids = {item["id"] for item in body["items"]}
    assert returned_ids == {str(public_approved.id), str(public_verified.id)}
    assert body["pagination"]["total"] == 2

    # Public detail succeeds for approved/verified active property
    detail_ok = client.get(f"/api/v1/properties/{public_approved.id}")
    assert detail_ok.status_code == 200
    detail_body = detail_ok.json()
    assert detail_body["title"] == "Visible Approved Studio"
    assert detail_body["owner_display_name"] == "Active Owner"
    assert len(detail_body["images"]) == 1
    assert detail_body["images"][0]["public_url"] == (
        "https://test-project.supabase.co/storage/v1/object/public/property-images/demo/room.jpg"
    )
    assert detail_body["amenities"] == ["High-speed WiFi", "Work desk"]

    # Non-public properties must return 404
    for hidden_id in (draft_prop.id, pending_prop.id, suspended_prop.id, uuid4()):
        res_hidden = client.get(f"/api/v1/properties/{hidden_id}")
        assert res_hidden.status_code == 404
        assert res_hidden.json()["error"]["code"] == "PROPERTY_NOT_FOUND"


def test_properties_pagination_and_filters(client: TestClient, db_session: Session) -> None:
    owner = seed_profile(db_session, full_name="Host User")
    for idx in range(5):
        seed_property(
            db_session,
            owner_id=owner.id,
            title=f"Bengaluru Studio {idx + 1}",
            property_type="studio",
            city="Bengaluru",
            locality="Indiranagar",
            per_person_rent=20000 + idx * 2000,
            total_rent=20000 + idx * 2000,
            furnishing="fully_furnished",
            created_offset_seconds=idx,
        )
    seed_property(
        db_session,
        owner_id=owner.id,
        title="Pune Private Room",
        property_type="private_room",
        city="Pune",
        locality="Baner",
        per_person_rent=15000,
        total_rent=15000,
        furnishing="semi_furnished",
    )

    # Page 1, page_size 2
    res_page1 = client.get("/api/v1/properties?city=Bengaluru&page=1&page_size=2&sort=rent_asc")
    assert res_page1.status_code == 200
    body1 = res_page1.json()
    assert len(body1["items"]) == 2
    assert body1["items"][0]["per_person_rent"] == 20000
    assert body1["items"][1]["per_person_rent"] == 22000
    assert body1["pagination"] == {
        "page": 1,
        "page_size": 2,
        "total": 5,
        "total_pages": 3,
    }

    # Page 3, page_size 2
    res_page3 = client.get("/api/v1/properties?city=Bengaluru&page=3&page_size=2&sort=rent_asc")
    assert res_page3.status_code == 200
    body3 = res_page3.json()
    assert len(body3["items"]) == 1
    assert body3["items"][0]["per_person_rent"] == 28000

    # Budget + property_type + furnishing filter
    res_filtered = client.get(
        "/api/v1/properties?property_type=private_room&furnishing=semi_furnished&min_budget=10000&max_budget=16000"
    )
    assert res_filtered.status_code == 200
    filtered_body = res_filtered.json()
    assert filtered_body["pagination"]["total"] == 1
    assert filtered_body["items"][0]["title"] == "Pune Private Room"


def test_properties_invalid_filters_return_422(client: TestClient) -> None:
    invalid_queries = [
        "/api/v1/properties?page=0",
        "/api/v1/properties?page_size=101",
        "/api/v1/properties?min_budget=-1",
        "/api/v1/properties?min_budget=30000&max_budget=20000",
        "/api/v1/properties?sort=unknown_sort",
        "/api/v1/properties/not-a-uuid",
    ]
    for url in invalid_queries:
        res = client.get(url)
        assert res.status_code == 422, f"Expected 422 for {url}, got {res.status_code}"
        assert res.json()["error"]["code"] == "VALIDATION_ERROR"


def test_properties_search_newest_and_private_owner_masking(
    client: TestClient,
    db_session: Session,
) -> None:
    private_owner = seed_profile(db_session, full_name="Secret Name")
    private_owner.profile_visibility = "private"
    db_session.commit()

    older = seed_property(
        db_session,
        owner_id=private_owner.id,
        title="Older Koramangala Loft",
        locality="Koramangala",
        amenities=["Power backup", "Gym"],
        created_offset_seconds=0,
    )
    newer = seed_property(
        db_session,
        owner_id=private_owner.id,
        title="Newer HSR Studio",
        locality="HSR Layout",
        amenities=["Rooftop terrace"],
        created_offset_seconds=120,
    )

    res_newest = client.get("/api/v1/properties?sort=newest&page=1&page_size=2")
    assert res_newest.status_code == 200
    body_newest = res_newest.json()
    assert [item["id"] for item in body_newest["items"]] == [str(newer.id), str(older.id)]
    assert body_newest["items"][0]["owner_display_name"] == "Verified Host"

    res_search = client.get("/api/v1/properties?q=Rooftop")
    assert res_search.status_code == 200
    search_body = res_search.json()
    assert search_body["pagination"]["total"] == 1
    assert search_body["items"][0]["id"] == str(newer.id)

