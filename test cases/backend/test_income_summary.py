"""B-19 – B-21: GET /income/summary"""

import pytest


def post(client, amount, source, category, date):
    return client.post("/income", json={
        "amount": amount, "source": source, "category": category, "date": date
    })


def test_summary_empty_db(client):
    # B-19: no entries → both arrays empty
    res = client.get("/income/summary")
    assert res.status_code == 200
    body = res.json()
    assert body["by_month"] == []
    assert body["by_category"] == []


def test_summary_by_month_correct_total(client):
    # B-20: single month total is correct
    post(client, 1000, "S", "Personal", "2026-04-01")
    post(client, 500,  "S", "food",     "2026-04-15")
    res = client.get("/income/summary?year=2026").json()
    month_totals = {m["month"]: m["total"] for m in res["by_month"]}
    assert month_totals["2026-04"] == pytest.approx(1500.0)


def test_summary_multiple_months(client):
    # B-20: entries in different months produce separate rows
    post(client, 1000, "S", "Personal", "2026-01-01")
    post(client, 2000, "S", "Personal", "2026-03-01")
    res = client.get("/income/summary?year=2026").json()
    months = [m["month"] for m in res["by_month"]]
    assert "2026-01" in months
    assert "2026-03" in months
    assert len(res["by_month"]) == 2


def test_summary_months_ordered_ascending(client):
    # by_month must be chronological (oldest first)
    post(client, 100, "S", "Personal", "2026-06-01")
    post(client, 100, "S", "Personal", "2026-02-01")
    res = client.get("/income/summary?year=2026").json()
    months = [m["month"] for m in res["by_month"]]
    assert months == sorted(months)


def test_summary_by_category_correct_total(client):
    # B-20: same category across multiple entries is summed
    post(client, 300, "S", "travel",   "2026-04-01")
    post(client, 700, "S", "travel",   "2026-04-20")
    post(client, 200, "S", "food",     "2026-04-05")
    res = client.get("/income/summary?year=2026").json()
    cat_totals = {c["category"]: c["total"] for c in res["by_category"]}
    assert cat_totals["travel"] == pytest.approx(1000.0)
    assert cat_totals["food"]   == pytest.approx(200.0)


def test_summary_excludes_other_years(client):
    # B-21: entries from a different year don't bleed into the requested year
    post(client, 9999, "S", "Personal", "2024-12-31")
    post(client, 100,  "S", "Personal", "2026-04-01")
    res = client.get("/income/summary?year=2026").json()
    total = sum(m["total"] for m in res["by_month"])
    assert total == pytest.approx(100.0)


def test_summary_defaults_to_current_year(client):
    # No ?year param → uses current year (2026 in this test environment)
    post(client, 500, "S", "Personal", "2026-04-01")
    post(client, 999, "S", "Personal", "2025-04-01")
    res = client.get("/income/summary").json()
    # Only the 2026 entry should appear
    total = sum(m["total"] for m in res["by_month"])
    assert total == pytest.approx(500.0)


def test_summary_after_delete(client):
    # Deleting an entry updates the summary
    e = client.post("/income", json={
        "amount": 1000, "source": "S", "category": "Personal", "date": "2026-04-01"
    }).json()
    client.delete(f"/income/{e['id']}")
    res = client.get("/income/summary").json()
    assert res["by_month"] == []
    assert res["by_category"] == []
