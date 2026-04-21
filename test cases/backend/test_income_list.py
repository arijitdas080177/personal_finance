"""B-13 – B-16: GET /income"""


def test_list_empty_db(client):
    # B-13: empty database returns an empty array, not an error
    res = client.get("/income")
    assert res.status_code == 200
    assert res.json() == []


def test_list_returns_all_entries(seeded_client):
    # B-14: all entries are returned
    res = seeded_client.get("/income")
    assert res.status_code == 200
    assert len(res.json()) == 2


def test_list_sorted_by_date_descending(seeded_client):
    # B-14: most recent date first
    entries = seeded_client.get("/income").json()
    dates = [e["date"] for e in entries]
    assert dates == sorted(dates, reverse=True)


def test_list_filter_by_year(seeded_client):
    # B-15: filtering by year returns only matching entries
    res = seeded_client.get("/income?year=2026")
    assert res.status_code == 200
    assert len(res.json()) == 2  # both seeds are in 2026


def test_list_filter_by_year_no_match(seeded_client):
    # B-15 variant: year with no entries returns empty list
    res = seeded_client.get("/income?year=2020")
    assert res.status_code == 200
    assert res.json() == []


def test_list_filter_by_month_and_year(seeded_client):
    # B-15: filtering by month + year isolates a single entry
    res = seeded_client.get("/income?month=1&year=2026")
    assert res.status_code == 200
    entries = res.json()
    assert len(entries) == 1
    assert entries[0]["source"] == "Salary"


def test_list_filter_by_invalid_month(seeded_client):
    # B-16: month=13 doesn't error — returns empty list
    res = seeded_client.get("/income?month=13")
    assert res.status_code == 200
    assert res.json() == []


def test_list_entry_has_correct_fields(client):
    client.post("/income", json={
        "amount": 250.50, "source": "Bonus", "category": "food",
        "date": "2026-06-15", "notes": "q2 bonus",
    })
    entry = client.get("/income").json()[0]
    assert entry["amount"] == 250.50
    assert entry["source"] == "Bonus"
    assert entry["category"] == "food"
    assert entry["date"] == "2026-06-15"
    assert entry["notes"] == "q2 bonus"


def test_list_multiple_entries_same_date_stable(client):
    # Edge case: two entries on the same date both appear
    for source in ["A", "B"]:
        client.post("/income", json={"amount": 10, "source": source, "category": "Personal", "date": "2026-04-01"})
    entries = client.get("/income").json()
    assert len(entries) == 2
    sources = {e["source"] for e in entries}
    assert sources == {"A", "B"}
