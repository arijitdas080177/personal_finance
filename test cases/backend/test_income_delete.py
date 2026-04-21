"""B-17 – B-18: DELETE /income/{id}"""


def test_delete_existing_entry_returns_204(client):
    # B-17
    entry = client.post("/income", json={
        "amount": 100, "source": "Salary", "category": "Personal", "date": "2026-04-01"
    }).json()
    res = client.delete(f"/income/{entry['id']}")
    assert res.status_code == 204


def test_delete_removes_entry_from_list(client):
    # B-17: entry is gone after deletion
    entry = client.post("/income", json={
        "amount": 100, "source": "Salary", "category": "Personal", "date": "2026-04-01"
    }).json()
    client.delete(f"/income/{entry['id']}")
    entries = client.get("/income").json()
    assert all(e["id"] != entry["id"] for e in entries)


def test_delete_nonexistent_entry_returns_404(client):
    # B-18
    res = client.delete("/income/99999")
    assert res.status_code == 404


def test_delete_only_removes_target_entry(client):
    # Deleting one entry must not touch others
    a = client.post("/income", json={"amount": 100, "source": "A", "category": "Personal", "date": "2026-04-01"}).json()
    b = client.post("/income", json={"amount": 200, "source": "B", "category": "Personal", "date": "2026-04-02"}).json()

    client.delete(f"/income/{a['id']}")

    remaining = client.get("/income").json()
    assert len(remaining) == 1
    assert remaining[0]["id"] == b["id"]


def test_double_delete_returns_404(client):
    # Deleting the same entry twice: second attempt is 404
    entry = client.post("/income", json={
        "amount": 100, "source": "Salary", "category": "Personal", "date": "2026-04-01"
    }).json()
    client.delete(f"/income/{entry['id']}")
    res = client.delete(f"/income/{entry['id']}")
    assert res.status_code == 404


def test_delete_leaves_empty_list(client):
    # After deleting the only entry the list is empty, not 404
    entry = client.post("/income", json={
        "amount": 100, "source": "Salary", "category": "Personal", "date": "2026-04-01"
    }).json()
    client.delete(f"/income/{entry['id']}")
    assert client.get("/income").json() == []
