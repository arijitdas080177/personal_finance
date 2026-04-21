"""B-01 – B-12: POST /income"""

import pytest

VALID = {"amount": 100.0, "source": "Salary", "category": "Personal", "date": "2026-04-01"}


# ── Happy path ──────────────────────────────────────────────────────────────

def test_create_returns_201(client):
    # B-01
    res = client.post("/income", json=VALID)
    assert res.status_code == 201


def test_create_response_shape(client):
    # B-01: all expected fields present in the response
    res = client.post("/income", json=VALID)
    body = res.json()
    assert body["id"] >= 1
    assert body["amount"] == 100.0
    assert body["source"] == "Salary"
    assert body["category"] == "Personal"
    assert body["date"] == "2026-04-01"
    assert body["notes"] is None
    assert "created_at" in body


def test_create_with_notes(client):
    # B-10 variant: notes are stored when provided
    payload = {**VALID, "notes": "bonus payment"}
    res = client.post("/income", json=payload)
    assert res.status_code == 201
    assert res.json()["notes"] == "bonus payment"


def test_create_notes_optional(client):
    # B-10: omitting notes → null in response
    res = client.post("/income", json=VALID)
    assert res.json()["notes"] is None


def test_create_sub_cent_amount(client):
    # B-06: fractional amounts below one cent are accepted
    res = client.post("/income", json={**VALID, "amount": 0.001})
    assert res.status_code == 201
    assert res.json()["amount"] == pytest.approx(0.001)


def test_create_large_amount(client):
    # B-07: very large amounts are stored without overflow
    res = client.post("/income", json={**VALID, "amount": 999_999_999.99})
    assert res.status_code == 201
    assert res.json()["amount"] == pytest.approx(999_999_999.99)


def test_create_future_date(client):
    # B-09: future dates are valid
    res = client.post("/income", json={**VALID, "date": "2099-12-31"})
    assert res.status_code == 201
    assert res.json()["date"] == "2099-12-31"


def test_create_category_not_in_dropdown(client):
    # B-12: backend accepts any string category (validation is UI-only)
    res = client.post("/income", json={**VALID, "category": "anything"})
    assert res.status_code == 201
    assert res.json()["category"] == "anything"


def test_create_long_source_string(client):
    # B-11: no hard length cap at the model level
    long_source = "A" * 500
    res = client.post("/income", json={**VALID, "source": long_source})
    assert res.status_code == 201
    assert res.json()["source"] == long_source


def test_create_sql_injection_in_source(client):
    # Security: SQL injection attempt is stored as a literal string
    evil = "'; DROP TABLE income; --"
    res = client.post("/income", json={**VALID, "source": evil})
    assert res.status_code == 201
    assert res.json()["source"] == evil
    # Table must still exist — subsequent list must work
    assert client.get("/income").status_code == 200


def test_create_xss_in_source(client):
    # Security: HTML is stored as-is and returned as plain text (escaping is the UI's job)
    xss = "<script>alert(1)</script>"
    res = client.post("/income", json={**VALID, "source": xss})
    assert res.status_code == 201
    assert res.json()["source"] == xss


# ── Validation failures ──────────────────────────────────────────────────────

def test_create_zero_amount_rejected(client):
    # B-02
    res = client.post("/income", json={**VALID, "amount": 0})
    assert res.status_code == 422


def test_create_negative_amount_rejected(client):
    # B-03
    res = client.post("/income", json={**VALID, "amount": -50})
    assert res.status_code == 422


def test_create_missing_source_rejected(client):
    # B-05
    payload = {k: v for k, v in VALID.items() if k != "source"}
    res = client.post("/income", json=payload)
    assert res.status_code == 422


def test_create_missing_amount_rejected(client):
    # B-05 variant
    payload = {k: v for k, v in VALID.items() if k != "amount"}
    res = client.post("/income", json=payload)
    assert res.status_code == 422


def test_create_invalid_date_rejected(client):
    # B-08
    res = client.post("/income", json={**VALID, "date": "not-a-date"})
    assert res.status_code == 422


def test_create_missing_date_rejected(client):
    payload = {k: v for k, v in VALID.items() if k != "date"}
    res = client.post("/income", json=payload)
    assert res.status_code == 422
