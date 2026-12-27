#!/usr/bin/env python3
"""
Rasavelle World Cuisine asset pipeline.
- Searches Wikimedia Commons for one candidate photo per dish.
- Downloads only openly licensed / public-domain files.
- Crops to 4:3 with high-quality resampling (no collage generation).
- Records attribution and source metadata.
- Does NOT mark recipe content verified: a human must review every source and recipe.
Requires: pip install requests pillow
Run from the Rasavelle project root:
  python tools/world_cuisine_pipeline.py --images
  python tools/world_cuisine_pipeline.py --validate
"""
import argparse, json, re, time
from pathlib import Path
from io import BytesIO
import requests
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "data/world-cuisine/manifest.json"
USER_AGENT = "RasavelleRecipeProject/1.0 (image attribution and recipe research)"
ALLOWED = ("cc0", "cc-by", "cc-by-sa", "public domain", "pd-")

def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")

def clean(value):
    return re.sub(r"<[^>]+>", " ", str(value or "")).strip()

def commons_candidate(session, dish, cuisine):
    query = f"{dish} {cuisine} food"
    params = {
        "action":"query", "format":"json", "generator":"search",
        "gsrsearch":f"filetype:bitmap {query}", "gsrnamespace":6,
        "gsrlimit":8, "prop":"imageinfo", "iiprop":"url|extmetadata",
        "iiurlwidth":1800
    }
    response=session.get("https://commons.wikimedia.org/w/api.php",params=params,timeout=45)
    response.raise_for_status()
    pages=response.json().get("query",{}).get("pages",{})
    for page in pages.values():
        info=(page.get("imageinfo") or [{}])[0]
        meta=info.get("extmetadata",{})
        license_name=clean(meta.get("LicenseShortName",{}).get("value","")).lower()
        usage=clean(meta.get("UsageTerms",{}).get("value","")).lower()
        if not any(term in license_name or term in usage for term in ALLOWED):
            continue
        return {
            "title":page.get("title",""),
            "file_url":info.get("thumburl") or info.get("url"),
            "source_url":info.get("descriptionurl",""),
            "license":clean(meta.get("LicenseShortName",{}).get("value","")),
            "artist":clean(meta.get("Artist",{}).get("value","")),
            "credit":clean(meta.get("Credit",{}).get("value","")),
            "attribution":clean(meta.get("Attribution",{}).get("value","")),
            "query":query
        }
    return None

def download_image(session, candidate, dest):
    r=session.get(candidate["file_url"],timeout=90)
    r.raise_for_status()
    im=Image.open(BytesIO(r.content)).convert("RGB")
    # Cover-crop to the same 4:3 landscape treatment used by meal cards.
    im=ImageOps.fit(im,(1200,900),method=Image.Resampling.LANCZOS,centering=(0.5,0.45))
    dest.parent.mkdir(parents=True,exist_ok=True)
    im.save(dest,"WEBP",quality=88,method=6)
    return im.size

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--images",action="store_true")
    ap.add_argument("--validate",action="store_true")
    ap.add_argument("--limit",type=int,default=220)
    args=ap.parse_args()
    records=json.loads(MANIFEST.read_text(encoding="utf-8"))
    if args.images:
        s=requests.Session(); s.headers.update({"User-Agent":USER_AGENT})
        for i,rec in enumerate(records[:args.limit],1):
            if rec.get("image_status")=="candidate_downloaded": continue
            try:
                candidate=commons_candidate(s,rec["title"],rec["cuisine"])
                if not candidate:
                    rec["image_status"]="manual_image_search_required"
                    print(f"[{i}/{len(records)}] no openly licensed candidate: {rec['title']}")
                    continue
                dest=ROOT/rec["image_path"]
                size=download_image(s,candidate,dest)
                rec.update({"image_status":"candidate_downloaded",
                            "image_source_url":candidate["source_url"],
                            "image_file_page":candidate["title"],
                            "image_license":candidate["license"],
                            "image_creator":candidate["artist"],
                            "image_credit":candidate["attribution"] or candidate["credit"],
                            "image_dimensions":list(size),
                            "image_needs_human_match_review":True})
                print(f"[{i}/{len(records)}] downloaded candidate: {rec['title']} ({size[0]}x{size[1]})")
                time.sleep(0.35)
            except Exception as e:
                rec["image_status"]="download_error"
                rec["image_error"]=str(e)
                print(f"[{i}/{len(records)}] ERROR {rec['title']}: {e}")
        MANIFEST.write_text(json.dumps(records,ensure_ascii=False,indent=2),encoding="utf-8")
    if args.validate:
        errors=[]
        for rec in records:
            if rec.get("recipe_status")!="verified":
                errors.append(f"RECIPE NOT VERIFIED: {rec['cuisine']} / {rec['title']}")
            if not rec.get("recipe_source_url") or not rec.get("ingredients") or not rec.get("steps"):
                errors.append(f"RECIPE DATA INCOMPLETE: {rec['title']}")
            if rec.get("image_status")!="approved":
                errors.append(f"IMAGE NOT APPROVED: {rec['title']}")
            if not rec.get("image_source_url") or not rec.get("image_license"):
                errors.append(f"IMAGE ATTRIBUTION MISSING: {rec['title']}")
        print("\\n".join(errors) if errors else "All 220 records pass validation.")
        print(f"\\nRecords: {len(records)} | outstanding checks: {len(errors)}")
if __name__=="__main__": main()
