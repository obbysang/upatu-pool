"""Unit tests for tools/indexer.py — parsing + RPC plumbing (no network)."""

import base64
import io
import json
import unittest
from unittest.mock import patch

import indexer


class FakeResponse(io.BytesIO):
    def __enter__(self):
        return self

    def __exit__(self, *a):
        return False


def fake_urlopen(payload_dict):
    def _open(req, timeout=None):
        # assert the request went out as base64 TM2 data
        body = json.loads(req.data.decode())
        raw = base64.b64decode(body["params"]["data"]).decode()
        fake_urlopen.last_data = raw
        fake_urlopen.last_path = body["params"]["path"]
        return FakeResponse(json.dumps(payload_dict).encode())

    return _open


def tm2_response(value_str):
    return {
        "jsonrpc": "2.0",
        "id": 1,
        "result": {
            "response": {
                "ResponseBase": {
                    "Error": None,
                    "Data": base64.b64encode(value_str.encode()).decode(),
                    "Log": "",
                },
                "Height": "0",
            }
        },
    }


class TestParseSummary(unittest.TestCase):
    def test_v2_line(self):
        line = "1|Nakuru Market Women 03|g1abc|1000000|2|2|0|2|g1next|Active|100|1797278894"
        c = indexer.parse_summary(line)
        self.assertEqual(c["id"], 1)
        self.assertEqual(c["name"], "Nakuru Market Women 03")
        self.assertEqual(c["state"], "Active")
        self.assertEqual(c["nextRecipient"], "g1next")
        self.assertEqual(c["roundDeadlineUnix"], 1797278894)

    def test_name_with_pipes(self):
        line = "2|Name | With Pipes|g1abc|5|1|2|0|1||Forming|0|0"
        c = indexer.parse_summary(line)
        self.assertEqual(c["name"], "Name | With Pipes")
        self.assertEqual(c["state"], "Forming")

    def test_malformed(self):
        self.assertEqual(indexer.parse_summary("bogus"), {"raw": "bogus"})


class TestAbciQuery(unittest.TestCase):
    def test_decodes_responsebase_data(self):
        with patch("indexer.urllib.request.urlopen", fake_urlopen(tm2_response("(2 int)"))):
            out = indexer.abci_query("https://example.invalid", "vm/qeval", "gno.land/r/x/y.GetCircleCount()")
        self.assertEqual(out, "(2 int)")
        self.assertEqual(fake_urlopen.last_path, "vm/qeval")
        self.assertIn("GetCircleCount()", fake_urlopen.last_data)

    def test_log_raises(self):
        payload = tm2_response("x")
        payload["result"]["response"]["ResponseBase"]["Log"] = "package not found"
        with patch("indexer.urllib.request.urlopen", fake_urlopen(payload)):
            with self.assertRaises(RuntimeError):
                indexer.abci_query("https://example.invalid", "vm/qrender", "gno.land/r/x/y:")


if __name__ == "__main__":
    unittest.main()
