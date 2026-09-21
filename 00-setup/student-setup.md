# Before Day 1 — read this once ☕

Fifteen minutes the evening before, and Day 1 morning starts with you building things instead of
watching other people fix logins. Nothing here costs you anything, and you will never be asked for a
credit card.

## 1. Tell us which Google account you will use

Your trainer added **one** Google account per student to the lab project. Reply to the form (or the
email) with the exact address you will sign in with, in lowercase.

- A personal Gmail is fine. A `@upes.ac.in` account is fine.
- It must be the **same** account all five days. Adding a second one on Day 3 means new permissions,
  new buckets and a lost morning.
- If you use two accounts on your laptop, decide now which one is the bootcamp one. Chrome profiles
  are your friend: make one profile for this week and stay in it. 🧑‍💻

✅ **Check:** your trainer replied "you're in".

## 2. Know your handle

Everything you build is named after you, so 130 people can share one project without stepping on each
other. Your handle is **your roll number in lowercase, letters and digits only**.

```
R00-00-123  →  r0000123
```

You will type it into Cloud Shell once in Lab 1.1, and it is saved from then on. Your dataset becomes
`bhooklagi_r0000123`, your buckets `upes-de-r0000123-raw` and `-clean`.

✅ **Check:** write your handle on the first page of your notebook. You will need it all week.

## 3. Open the Console once, before the day

1. Go to https://console.cloud.google.com and sign in with the account from step 1.
2. In the top bar, click the project picker (next to the Google Cloud logo) and look for
   **`upes-de-lab-2026`** (or whatever project ID your trainer gave you).
3. Click the **`>_`** icon in the top-right to start **Cloud Shell**. The first start takes a minute —
   it is building you a small free Linux machine that lives in the browser.

✅ **Check:** you see a terminal prompt ending in `$`, and the project picker shows the lab project.

> 😬 **Cannot see the project?** You are signed in with a different account, or your access has not
> been granted yet. Check the account in the top-right circle first, then message your trainer with
> your roll number and the address you used.

## 4. ML track only: sign in to free Colab

The Machine Learning track runs its notebooks in **free Colab**, not on a paid runtime — that is why
this week costs the project almost nothing.

1. Open https://colab.research.google.com with the **same Google account** as step 1.
2. **File → New notebook in Drive**. It should open a blank notebook.
3. Allow pop-ups for `colab.research.google.com` — the sign-in box in every lab is a pop-up, and a
   blocked pop-up is the number-one Day 3 error.

✅ **Check:** an empty notebook opens and a cell with `print("hi")` runs.

(Data Engineering students can skip this. You will use Cloud Shell all week.)

## 5. What to bring

- A **laptop** with Chrome or Edge, charged, plus the charger. Everything runs in the browser — you
  install nothing.
- **Headphones** are useful in the lab blocks, not required.
- A **phone** is perfect for reading the guides while you type on the laptop. It is not enough on its own.
- Your **roll number**. Yes, again. 🙂

> 🛜 Everything runs on the cloud, so a working Wi-Fi connection is the one hard requirement. If the
> room Wi-Fi wobbles, a phone hotspot will get you through a lab.

## 6. What you are allowed to do (and what you are not)

You share one real Google Cloud project with about 130 people and a real budget. So:

| ✅ Do | 🚫 Don't |
|---|---|
| Build everything inside `bhooklagi_<your handle>` and your two buckets | Touch anyone else's dataset, bucket, topic or job |
| Run `bq query --dry_run` before any query that looks big | Run `SELECT *` on a big table "just to see" |
| Run the **🧹 Clean up** step at the end of every lab | Leave a stream, a job or a subscription running at 5 PM |
| Ask a mentor the moment you are stuck for more than 5 minutes | Quietly fall behind for a whole session |

The guides tell you when something is expensive and give you a cheaper path. Follow them and the bill
stays boring. 🙏

## 7. Nice to have (not required)

- A **GitHub account**, if you want to keep your own copy of your work.
- Skim `day1/lab-1.1-hello-cloud/README.md` so the first lab feels familiar.
- If the words *bucket*, *table*, *query* mean nothing yet — good. That is what Day 1 is for.

## 8. The house rules 🏠

1. **Nothing here is real.** BhookLagi, the DPL, the riders and the customers are invented for this
   bootcamp; the order data is generated. Where a lab uses real public data, it says so and credits it.
2. **The project disappears** a few days after the bootcamp. Your *code* is yours to keep — copy
   anything you want out of Cloud Shell before the last afternoon.
3. **Never paste real personal data** (yours or anyone's) into a lab, a notebook or a prompt.
4. **Ask.** Every mentor in the room would rather answer a "silly" question at 10 AM than untangle a
   broken pipeline at 4 PM.

See you on Day 1. 🚀
