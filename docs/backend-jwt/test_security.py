import time
import unittest

import security as s

SECRET = "x" * 40


class SecurityTests(unittest.TestCase):
    def test_password_roundtrip(self):
        h = s.hash_password("caja123")
        self.assertTrue(s.verify_password("caja123", h))
        self.assertFalse(s.verify_password("otra", h))
        self.assertNotEqual(h, s.hash_password("caja123"))  # sal distinta
        self.assertFalse(s.verify_password("x", "basura"))

    def test_token_valid(self):
        p = s.decode_token(s.create_token("ana", "admin", SECRET), SECRET)
        self.assertEqual((p["sub"], p["rol"]), ("ana", "admin"))

    def test_token_rejects_tampering_secret_expiry_and_alg_none(self):
        t = s.create_token("ana", "cajero", SECRET)
        h, pl, sig = t.split(".")
        forged = s._b64e(b'{"sub":"ana","rol":"admin","exp":9999999999}')
        self.assertIsNone(s.decode_token(f"{h}.{forged}.{sig}", SECRET))  # rol alterado
        self.assertIsNone(s.decode_token(t, "otra-clave" * 5))
        self.assertIsNone(s.decode_token(s.create_token("a", "admin", SECRET, ttl_seconds=-1), SECRET))
        none_h = s._b64e(b'{"alg":"none","typ":"JWT"}')
        self.assertIsNone(s.decode_token(f"{none_h}.{pl}.", SECRET))
        self.assertIsNone(s.decode_token("basura", SECRET))


if __name__ == "__main__":
    unittest.main()
