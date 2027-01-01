"""Tests for the hosts the proxy can reach."""

import json

import pytest
from tornado.httpclient import HTTPClientError

pytest_plugins = ["pytest_jupyter.jupyter_server"]

PROXY = ("jupytergis_core", "proxy")


@pytest.fixture
def jp_server_config():
    return {"ServerApp": {"jpserver_extensions": {"jupytergis_core": True}}}


@pytest.fixture
def target(jp_serverapp):
    """A URL that answers and that the proxy cannot reach by default."""
    return f"http://127.0.0.1:{jp_serverapp.port}{jp_serverapp.base_url}api"


async def test_blocks_unknown_host(jp_fetch, target):
    response = await jp_fetch(*PROXY, "host", params={"url": target})
    assert json.loads(response.body) == {"host": "127.0.0.1", "allowed": False}

    with pytest.raises(HTTPClientError) as error:
        await jp_fetch(*PROXY, params={"url": target})
    assert error.value.code == 400
    message = json.loads(error.value.response.body)["message"]
    assert "not allowed to reach 127.0.0.1" in message


async def test_reaches_host_once_allowed(jp_fetch, jp_serverapp, target):
    await jp_fetch(*PROXY, "host", params={"url": target}, method="POST", body="")

    response = await jp_fetch(*PROXY, params={"url": target})
    assert "version" in json.loads(response.body)
    assert jp_serverapp.config_manager.get("jupytergis") == {
        "proxy_allowed_hosts": {"127.0.0.1": True},
    }


async def test_allowing_a_host_keeps_the_others(jp_fetch):
    for host in ("a.test", "b.test"):
        await jp_fetch(
            *PROXY,
            "host",
            params={"url": f"https://{host}/"},
            method="POST",
            body="",
        )

    for host, allowed in (("a.test", True), ("b.test", True), ("c.test", False)):
        response = await jp_fetch(*PROXY, "host", params={"url": f"https://{host}/x"})
        assert json.loads(response.body)["allowed"] is allowed


async def test_hosts_allowed_by_default_and_by_the_server(jp_fetch, monkeypatch):
    monkeypatch.setenv("JGIS_PROXY_ALLOWED_HOSTS", "tiles.example.org")

    for host in ("geodes.cnes.fr", "tiles.example.org"):
        response = await jp_fetch(*PROXY, "host", params={"url": f"https://{host}/"})
        assert json.loads(response.body)["allowed"] is True
