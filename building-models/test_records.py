"""Lightweight offline checks on the submitted specs, independent of the modeling stack."""
import hashlib
import json
import tempfile
from pathlib import Path
from unittest.mock import patch
import unittest

import identity
import made


class SavedModels(unittest.TestCase):
    def test_records_match_current_sources(self):
        source = identity.source_rows()
        for path in Path(__file__).with_name("specs").glob("*.json"):
            with self.subTest(path=path.name):
                r = json.loads(path.read_text(), parse_constant=lambda s: self.fail(f"Nonfinite value: {s}"))
                identity.require_row(r, source)
                self.assertEqual(path.stem, str(r["row"]))
                self.assertEqual(made.problems(r), [])
                self.assertEqual(r["frame"]["epsg"], 2249)
                photos = {p["file"]: p for p in r["sources"]["photos"]}
                for name in r["spec"].get("photos", {}):
                    identity.require_photo_source(photos[name + ".png"])
                if r["gate"]["pass"]:
                    score = r["check"]["model"]
                    self.assertGreater(score["returns"], 0)
                    self.assertGreaterEqual(score["covered"], .9)
                    self.assertLessEqual(score["median_ft"], .5)

    def test_measured_openings_in_walk_match_the_saved_models(self):
        folder = Path(__file__).resolve().parents[1] / "walk/house-details"
        rows = json.loads((folder / "index.json").read_text())["rows"]
        self.assertEqual({f.stem for f in folder.glob("*.bin")}, set(rows))
        for row, entry in rows.items():
            with self.subTest(row=row):
                r = json.loads(Path(__file__).with_name("specs").joinpath(f"{row}.json").read_text())
                self.assertEqual(entry["id"], r["building_id"])
                self.assertEqual(entry["spec"], made.digest(json.dumps(r["spec"], sort_keys=True).encode()))
                data = (folder / f"{row}.bin").read_bytes()
                self.assertEqual(entry["file"], f"{row}.bin?v={made.digest(data)}")
                self.assertEqual(entry["bytes"], len(data))

    def test_reject_changed_identity_or_camera_source(self):
        record = dict(snapshot="s", row=3, lot="2-1", building_id="B",
                      frame=dict(epsg=2249, origin=[25, 30], x_axis_deg=0, z0_navd88_ft=10),
                      spec={"photos": {"photo-0": {}}})
        source = "s", {3: ("B", "2-1"), 4: ("B", "2-1")}
        photo = dict(file="photo-0.png", url="original", taken="2025-01-01", sha256="first")
        facts = dict(record, photos=[photo], laser="2021")
        record["sources"] = dict(photos=[photo], laser="2021")
        identity.require_sources(record, facts, source)
        for changed in [dict(row=4), dict(snapshot="old"), dict(lot="2-2"), dict(building_id="A"),
                        dict(frame=dict(facts["frame"], origin=[24, 30])), dict(photos=[]),
                        dict(photos=[dict(photo, url="other")]), dict(photos=[dict(photo, sha256="other")])]:
            with self.subTest(changed=changed), self.assertRaises(ValueError):
                identity.require_sources(record, facts | changed, source)

    def test_cameras_need_a_city_photo_or_a_listed_collection_with_a_checksum(self):
        def photo(url, **more):
            return dict(file="photo-0.png", url=url, **more)

        checksum = dict(sha256="0a" * 32)
        listed = [dict(name="one", url="https://photos.example/one/"), dict(name="two", url="https://other.example/")]
        with patch.object(identity, "COLLECTIONS", listed):
            identity.require_photo_source(photo(identity.CITY_PHOTOS + "0161/IMG_0005.JPG"))
            identity.require_photo_source(photo("https://photos.example/one/5995.jpg", **checksum))
            identity.require_photo_source(photo("https://other.example/12-Main_St.JPEG", **checksum))
            self.assertEqual(identity.collection_path("https://other.example/7.png"), "two/7.png")
            identity.require_photo_source(photo("https://photos.example/one/photos/01/IMG_1%5B1%5D%20%282%29.JPG", **checksum))
            self.assertEqual(identity.collection_path("https://photos.example/one/photos/01/a%5B1%5D%20b.jpg"), "one/photos/01/a[1] b.jpg")
            for bad in [photo("https://photos.example/one/5995.jpg"),
                        photo("https://photos.example/one/5995.jpg", sha256="0a"),
                        photo("https://photos.example/three/5995.jpg", **checksum),
                        photo("https://photos.example/one/../5995.jpg", **checksum),
                        photo("https://photos.example/one/5995.jpg?size=2", **checksum),
                        photo("https://photos.example/one/a/%2e%2e/%2e%2e/5995.jpg", **checksum),
                        photo("https://photos.example/one//etc/5995.jpg", **checksum),
                        photo("https://photos.example/one/a%2Fb.jpg", **checksum),
                        photo("https://photos.example/one/a[1].jpg", **checksum),
                        photo("http://photos.example/one/5995.jpg", **checksum),
                        photo("https://elsewhere.example/one/5995.jpg", **checksum)]:
                with self.subTest(bad=bad), self.assertRaises(ValueError):
                    identity.require_photo_source(bad)

    def test_photo_collections_are_described(self):
        names = [c["name"] for c in identity.COLLECTIONS]
        self.assertEqual(len(names), len(set(names)))
        for c in identity.COLLECTIONS:
            self.assertEqual(c.keys(), {"name", "url", "credit", "about"})
            self.assertTrue(all(c.values()))
            self.assertRegex(c["name"], r"^[a-z0-9-]+$")
            self.assertRegex(c["url"], r"^https://[^/?#]+/([^?#]+/)?$")

    def test_changed_local_pixels_invalidate_the_reading(self):
        with tempfile.TemporaryDirectory() as folder:
            d = Path(folder)
            photo = d / "photo-0.png"
            photo.write_bytes(b"original")
            facts = dict(photos=[dict(file=photo.name, prepared_sha256=hashlib.sha256(b"original").hexdigest())])
            identity.require_local_photos(d, facts)
            photo.write_bytes(b"replacement")
            with self.assertRaisesRegex(ValueError, "edited local photo"):
                identity.require_local_photos(d, facts)

    def test_validate_all_readings_before_writing_anything(self):
        self.assertEqual(identity.reading_rows({"5": {}}, ["5", "5"]), ["5"])
        for row in ("6", "../5", "0005", ""):
            with self.assertRaises(ValueError):
                identity.reading_rows({"5": {}}, ["5", row])


if __name__ == "__main__":
    unittest.main()
