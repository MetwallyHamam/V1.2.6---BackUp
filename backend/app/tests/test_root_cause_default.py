def test_optional_resolution_default(client, admin_headers):
    path = "/api/v1/root-causes"

    def defaults():
        return [row["id"] for row in client.get(path, headers=admin_headers).json() if row["is_default"]]

    def change(key, **values):
        result = client.patch(f"{path}/{key}", headers=admin_headers, json=values)
        assert result.status_code == 200, result.text

    first, second = [
        client.post(path, headers=admin_headers, json={"name": name, "is_default": True}).json()["id"]
        for name in ("Test cause A", "Test cause B")
    ]
    assert defaults() == [second]
    change(first, is_default=True)
    change(first, description="Updated")
    assert defaults() == [first]
    change(first, is_default=False)
    assert defaults() == []
    change(second, is_default=True)
    change(second, is_active=False)
    change(second, is_active=True)
    assert defaults() == []
