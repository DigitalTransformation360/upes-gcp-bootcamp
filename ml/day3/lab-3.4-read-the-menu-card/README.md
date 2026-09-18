# ML 3.4 — Read the menu card

> ⏱ **40 min** · 👤 Solo · 💸 a few paise (6 images + a few short lines of text) · 📶 Medium-easy · ML Day 3 · Session 4

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

Tanya (city ops), 3:05 PM: *"Six new partner menus arrived as images. Two are in Hindi. My team types
every dish and price by hand."* Sameer: *"Last month someone typed an ₹18 roti as ₹180."* 🙃 Riya:
*"Please do not train a model for this. Reading text in images is a solved problem."*

**By the end you will have** a BigQuery table `bhooklagi_$ME.menu_ocr` with one row per dish from all
six menu cards — the Hindi ones translated to English — and a count of how many prices match the real
menu in `shared.menu_items`.

## You will build

```mermaid
flowchart LR
  A[gs://upes-de-shared/bhooklagi/menu-cards/<br/>6 PNGs, 2 in Hindi] --> B[Vision API<br/>document_text_detection]
  B --> C[Rows by position<br/>dish + price]
  C -->|hi cards only| D[Translation API<br/>Hindi to English]
  C --> E[(bhooklagi_$ME.menu_ocr)]
  D --> E
  E -->|JOIN| F[(shared.menu_items)]
  F --> G[How many prices match?]
```

## Before you start

- [ ] ML 3.1 sign-in worked for you in Colab
- [ ] A new Colab notebook named `ml34_menu_card_$ME`
- [ ] The trainer has enabled the Vision and Translation APIs (you cannot, and you should not need to)

## Steps

### 1. Sign in and install the two API libraries

```python
# ✏️ Edit these two lines, then run the cell.
PROJECT_ID = "upes-de-lab-2026"   # ✏️ the project ID your trainer gave you
ME = "r0000001"                   # ✏️ your roll number, lowercase
REGION = "asia-south1"

import os
os.environ["GOOGLE_CLOUD_PROJECT"] = PROJECT_ID
os.environ["GOOGLE_CLOUD_QUOTA_PROJECT"] = PROJECT_ID   # Vision and Translation bill the class project  ⚠️ VERIFY-ON-GCP
from google.colab import auth
auth.authenticate_user()
print("Signed in. Project:", PROJECT_ID, "| you:", ME)
```

```python
%pip install -q google-cloud-vision google-cloud-translate db-dtypes
```

✅ **Check:** the first cell prints your roll number; the install finishes without a red `ERROR`.

### 2. List the six menu cards

```python
from google.cloud import storage
gcs = storage.Client(project=PROJECT_ID)
BUCKET, PREFIX = "upes-de-shared", "bhooklagi/menu-cards/"
cards = sorted(b.name for b in gcs.list_blobs(BUCKET, prefix=PREFIX) if b.name.endswith(".png"))
for c in cards:
    print(c)
```

✅ **Check:** six file names, `menu-01-en-R0010.png` to `menu-06-hi-R0057.png`. Two have `-hi-` in
the name — those are in Hindi. The `R00xx` part is the `restaurant_id`.

### 3. Look at a Hindi card with your own eyes

```python
from IPython.display import Image, display
display(Image(data=gcs.bucket(BUCKET).blob(cards[4]).download_as_bytes(), width=360))
```

✅ **Check:** a cream menu card from *Basmati Dhaba Station* with dish names in Devanagari and prices
in red. Humans read it in two seconds. Now the API.

### 4. OCR one card

```python
from google.cloud import vision
ocr = vision.ImageAnnotatorClient()

def read_card(blob_name):
    content = gcs.bucket(BUCKET).blob(blob_name).download_as_bytes()
    resp = ocr.document_text_detection(image=vision.Image(content=content))
    if resp.error.message:
        raise RuntimeError(resp.error.message)
    return resp

resp = read_card(cards[4])
print(resp.full_text_annotation.text)
```

✅ **Check:** the Hindi dish names print in Devanagari, with prices like `₹177`. You gave no language
hint — the API worked out it was Hindi by itself.

> 👁️ `document_text_detection` is tuned for dense text like a menu or a page.
> `text_detection` is for a few words in a photo, like a street sign. Same API, different model.

### 5. Turn words into rows by where they sit

OCR may read every dish first and every price after. So we ignore reading order and use **position**:
words at the same height belong to the same row.

```python
import re

def card_rows(resp):
    page = resp.full_text_annotation.pages[0]
    tolerance = page.height * 0.015                  # 1.5% of the image height  ⚠️ VERIFY-ON-GCP
    words = []
    for block in page.blocks:
        for para in block.paragraphs:
            for word in para.words:
                text = "".join(s.text for s in word.symbols)
                ys = [v.y for v in word.bounding_box.vertices]
                xs = [v.x for v in word.bounding_box.vertices]
                words.append((sum(ys) / len(ys), min(xs), text))
    words.sort()
    rows, current, last_y = [], [], None
    for y, x, text in words:
        if last_y is not None and y - last_y > tolerance:
            rows.append(current)
            current = []
        current.append((x, text))
        last_y = y
    if current:
        rows.append(current)
    return [" ".join(t for _, t in sorted(r)) for r in rows]

PRICE = re.compile(r"(?:₹|Rs\.?|INR)?\s*(\d{1,4})\s*$")

def parse(rows):
    items = []
    for row in rows:
        m = PRICE.search(row)
        name = row[:m.start()].strip(" .:-") if m else ""
        if m and name:
            items.append((name, int(m.group(1))))
    return items

for name, price in parse(card_rows(resp)):
    print(f"{price:>5}  {name}")
```

✅ **Check:** one line per dish — a price, then a Hindi name. The card title and footer are gone
(they have no price). Spot the ₹18 tandoori roti from Sameer's story.

### 6. Translate the Hindi names

```python
from google.cloud import translate_v2 as translate
tr = translate.Client()                  # ⚠️ VERIFY-ON-GCP: needs the Translation user role

hindi_names = [name for name, _ in parse(card_rows(resp))]
for r in tr.translate(hindi_names, target_language="en", format_="text"):
    print(r["detectedSourceLanguage"], "|", r["input"], "->", r["translatedText"])
```

✅ **Check:** every line starts with `hi` (detected, not told) and ends in English. Look closely: did
*शाही पनीर* come back as "Shahi Paneer" or as something literal? Both happen.

### 7. All six cards into one table

```python
import pandas as pd

rows = []
for blob_name in cards:                               # six images: a bounded loop
    rid = re.search(r"(R\d{4})", blob_name).group(1)
    lang = "hi" if "-hi-" in blob_name else "en"
    items = parse(card_rows(read_card(blob_name)))
    names = [n for n, _ in items]
    english = ([r["translatedText"] for r in tr.translate(names, target_language="en", format_="text")]
               if lang == "hi" and names else names)
    for (name, price), name_en in zip(items, english):
        rows.append({"card": blob_name.split("/")[-1], "restaurant_id": rid, "language": lang,
                     "item_name_ocr": name, "item_name_en": name_en, "price": price})

menu_df = pd.DataFrame(rows)
print(menu_df.groupby("card").size())
menu_df.head(12)
```

✅ **Check:** six cards listed; the dish counts per card are 9, 9, 9, 7, 9 and 6 — 49 rows in total.
Hindi cards have English in `item_name_en`; English cards have the same text in both name columns.

### 8. Load it into BigQuery

```python
from google.cloud import bigquery
bq = bigquery.Client(project=PROJECT_ID, location=REGION)
table_id = f"{PROJECT_ID}.bhooklagi_{ME}.menu_ocr"
bq.load_table_from_dataframe(menu_df, table_id,
    job_config=bigquery.LoadJobConfig(write_disposition="WRITE_TRUNCATE")).result()
print(bq.get_table(table_id).num_rows, "rows in", table_id)
```

✅ **Check:** it prints the same row count as Step 7, and the table appears under `bhooklagi_$ME` in
the BigQuery console.

### 9. Check every price against the truth

`shared.menu_items` is what the restaurants actually charge. Match on restaurant and price, then
see whether the names agree too.

```python
check = bq.query(f"""
SELECT o.card, o.item_name_en, o.price AS card_price,
       m.item_name AS real_name,
       m.item_id IS NOT NULL                                  AS price_found,
       LOWER(TRIM(o.item_name_en)) = LOWER(TRIM(m.item_name)) AS name_matches
FROM `{table_id}` AS o
LEFT JOIN `{PROJECT_ID}.shared.menu_items` AS m
  ON m.restaurant_id = o.restaurant_id AND m.price = o.price
ORDER BY o.card, card_price
""").to_dataframe()
print("rows:", len(check), "| prices found:", int(check.price_found.sum()),
      "| names match:", int(check.name_matches.fillna(False).sum()))
check[~check.price_found | ~check.name_matches.fillna(False)]
```

✅ **Check:** a summary line and a table of the misses. English cards should match almost perfectly.
The misses on the Hindi cards are the interesting part — decide for each one: **OCR mistake** (wrong
price) or **translation difference** (right dish, different English name)?

### 10. Fix the misses the honest way

Write a small correction dictionary for the translation differences and re-check — this is what a
**glossary** does for you in Translation Advanced:

```python
GLOSSARY = {
    # "what Translate returned": "the name on menu_items",   ✏️ fill from Step 9's misses
}
menu_df["item_name_en"] = menu_df["item_name_en"].replace(GLOSSARY)
bq.load_table_from_dataframe(menu_df, table_id,
    job_config=bigquery.LoadJobConfig(write_disposition="WRITE_TRUNCATE")).result()
print("Reloaded. Rerun the Step 9 cell.")
```

✅ **Check:** after rerunning Step 9, the name matches go up. Any price that is still wrong is an OCR
error — exactly the ₹18-vs-₹180 kind a human must look at before it reaches customers.

## 🧠 Why this matters

If the task is generic — reading text, translating, detecting sentiment — someone has already trained
a better model than you could, on far more data. You call an API: no training data, no training
time. You train your own model only when the labels are yours alone ("*our* delivery bag", not "a
bag"). The job does not end at the API call, though: the value is in parsing and **checking against
the truth** before anything reaches a customer. Document AI is the next step up when you need
structured fields (tables, key–value pairs) out of documents like invoices.

## 🔥 Boss level

Run the same six cards with `ocr.text_detection` instead of `document_text_detection` and compare how
many prices you parse correctly. Which one would you ship, and why? Hint: only `read_card` changes.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `403 Cloud Vision API has not been used in project ... or it is disabled` | API not enabled on the class project | Tell the trainer — it is a project setting, not you |
| `403 ... Grant the caller the roles/serviceusage.serviceUsageConsumer role` | Your account may not bill API calls to the project | Tell a mentor your roll number and email |
| `cards` is an empty list | Wrong folder (older slides say `gs://upes-de-shared/menu-cards/`) | Keep `PREFIX = "bhooklagi/menu-cards/"` |
| `403 ... storage.objects.list` | No read access on the shared bucket | Tell a mentor |
| A price like `7177` for a ₹177 dish | OCR read `₹` as a `7` | That is why Step 9 exists; fix it by hand and note it |
| `ImportError: cannot import name 'translate_v2'` | Library missing in this runtime | Rerun the install cell, then **Runtime → Restart session** and run all |
| Dish names and prices on separate rows | Row `tolerance` too small for this image | Raise `0.015` to `0.02` in `card_rows` |

## 🧹 Clean up

```python
# menu_ocr is tiny and ML Day 5 can reuse it — keep it.
# If you want it gone:
# bq.delete_table(table_id, not_found_ok=True)
```

Save the notebook, then **Runtime → Disconnect and delete runtime**. And never send phone numbers,
UPI IDs or other personal data to an API just because it is convenient.

## 📌 You can now say

"I used Vision OCR and the Translation API to turn Hindi and English menu images into a checked
BigQuery table, with no model training."
Maps to: *Professional Machine Learning Engineer — §1.2 Building AI solutions with ML APIs and
foundation models*.

## Docs

- Detect text in images (OCR): https://cloud.google.com/vision/docs/ocr
- Dense document text: https://cloud.google.com/vision/docs/fulltext-annotations
- OCR language support: https://cloud.google.com/vision/docs/languages
- Translation Basic (v2) Python: https://cloud.google.com/translate/docs/basic/translating-text
- Glossaries (Advanced): https://cloud.google.com/translate/docs/advanced/glossary
- Load a DataFrame into BigQuery: https://cloud.google.com/bigquery/docs/samples/bigquery-load-table-dataframe
