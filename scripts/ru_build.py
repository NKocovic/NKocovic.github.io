"""Encrypts the Russian page for /ru/.

Usage: RU_PASSWORD=... python scripts/ru_build.py path/to/ru-content.html
Writes ru/content.json. ru/index.html asks for the password and decrypts it in the browser.

The plaintext ru-content.html is the inside of <main> for the Russian page (links start with "../").
Keep it OUT of this repository: the repo is public, so only the encrypted file may be committed.
Changing the password = run this again with a new RU_PASSWORD and commit ru/content.json.
"""
import json, os, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from now_crypto import encrypt

src, password = sys.argv[1], os.environ["RU_PASSWORD"]
out = Path(__file__).resolve().parent.parent / "ru" / "content.json"
out.write_text(json.dumps(encrypt({"html": open(src, encoding="utf-8").read()}, password)))
print(f"wrote {out}")
