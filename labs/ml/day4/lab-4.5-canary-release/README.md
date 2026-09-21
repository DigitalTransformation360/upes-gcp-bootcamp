# ML 4.5 — Bonus: Canary release

> ⏱ **25 min** · 👤 Solo, on the trainer's shared endpoint · 💸 ₹0 for you (the trainer pays for one endpoint for ~1 hour) · 📶 Easy–medium · ML Day 4 · Wrap

> BhookLagi, the DPL and everyone in this story are made up for this workshop. The order data is
> generated, not real. Where we use real public data, it is credited on the slide.

## The story

Version 2 of the ETA model looks better on paper. Kabir wants it live *now*. Riya says: *"Paper isn't
production. Give it 10% of real traffic, watch it, and be ready to pull it back in one command."* That
is a **canary release**, named after the canary miners carried underground: if something is wrong, the
small bird notices first, not the whole mine.

**By the end you will have** sent real prediction requests to a shared endpoint serving v1 and v2
side by side, measured the 90/10 split yourself, compared the two versions' answers, and watched a
rollback happen.

> 🏷️ Vertex AI is now **Gemini Enterprise Agent Platform**. The CLI still says `gcloud ai endpoints`
> and the API host is still `aiplatform.googleapis.com`.

> 💸 **Why only one endpoint?** An online endpoint keeps a machine running for every deployed model,
> every hour, busy or not. 65 of them would blow the class budget in an afternoon. So the trainer
> deploys **one** for everyone, runs this lab, and undeploys it straight after. You only send requests.

## You will build

```mermaid
flowchart LR
  S[You: curl × 40] --> E{Endpoint<br/>bhooklagi-eta-shared<br/>traffic split}
  E -- 90% --> V1[trainer-eta-sklearn v1<br/>n1-standard-2]
  E -- 10% --> V2[trainer-eta-sklearn v2<br/>n1-standard-2]
  T[Trainer] -. update traffic split .-> E
  T -. rollback: v1 = 100% .-> E
```

## Before you start

- [ ] `echo $PROJECT_ID $REGION` prints two values
- [ ] The trainer has said **"the endpoint is up"**. It takes them ~15 minutes to deploy, so don't
      start before that.
- [ ] 🩹 **Catch-up:** nothing to catch up. You use the **trainer's** model today. (Your own model
      only matters for the Boss level; ML 4.2's catch-up covers it.)

## Steps

### 1. Find the shared endpoint

```bash
export ENDPOINT_ID=$(gcloud ai endpoints list --region=$REGION \
  --filter="display_name=bhooklagi-eta-shared" --format="value(name.basename())")
echo "ENDPOINT_ID=$ENDPOINT_ID"
```

✅ **Check:** `ENDPOINT_ID=` followed by a long number. Empty? The trainer hasn't deployed yet, or you
are missing the Agent Platform user role. Tell a mentor.

### 2. See what's behind it

```bash
gcloud ai endpoints describe $ENDPOINT_ID --region=$REGION \
  --format="yaml(displayName,deployedModels[].id,deployedModels[].displayName,deployedModels[].modelVersionId,trafficSplit)"
```

✅ **Check:** two `deployedModels` (one with `modelVersionId: '1'`, one with `'2'`) and a
`trafficSplit` map giving each deployed-model ID a percentage. Right now it may say 100 / 0: the
trainer flips it to 90 / 10 live in front of you. Note which **deployed-model ID** is v2.

### 3. Ask it one question

The model eats the same 7 numbers as yours:
`[hour, day_of_week, is_match_day, item_count, amount, avg_prep_min, area_idx]`.
Here: 8 p.m., a Sunday, match day, 3 items, ₹450, 18-minute kitchen, Bidholi (area 1).

```bash
mkdir -p ~/day4/canary && cd ~/day4/canary
cat > request.json <<'EOF'
{"instances": [[20, 1, 1, 3, 450, 18, 1]]}
EOF
gcloud ai endpoints predict $ENDPOINT_ID --region=$REGION --json-request=request.json
```

✅ **Check:** you get back a prediction, a number of minutes like `[31.4]`, plus the ID of the
deployed model that answered. Run it three more times. Mostly the same ID, right?

### 4. Measure the split yourself (40 requests)

The REST response tells you *which* deployed model answered. We tally them.

```bash
cd ~/day4/canary
TOKEN=$(gcloud auth print-access-token)
URL="https://$REGION-aiplatform.googleapis.com/v1/projects/$PROJECT_ID/locations/$REGION/endpoints/$ENDPOINT_ID:predict"
for i in $(seq 1 40); do
  curl -s -X POST "$URL" \
    -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
    -d @request.json \
  | jq -r '"\(.deployedModelId) version=\(.modelVersionId) eta=\(.predictions[0])"'
done | tee canary.txt | sort | uniq -c
```

✅ **Check:** two lines, something like `36 … version=1 eta=31.4` and `4 … version=2 eta=29.8`.
With 90/10 you'll see **roughly** 2–8 answers from v2. It's random per request, so your neighbour's
count differs. Add up the whole row's counts and it gets closer to 10%.

> ⚠️ VERIFY-ON-GCP: that the REST response carries `deployedModelId` and `modelVersionId` (and the
> `describe` format paths in step 2).

### 5. Compare the two versions

Same order, two answers. How different are they, and which is closer to reality?

```bash
cd ~/day4/canary
sort -u -k2,2 canary.txt
```

✅ **Check:** one line per version with its `eta=`. Write down the difference in minutes.

Now think like the on-call engineer. Before giving v2 more traffic, what would you compare?

| Signal | Where to look | Bad sign |
|---|---|---|
| Errors | endpoint **Monitoring** tab: error rate per deployed model | v2 errors > v1 errors |
| Latency | same tab: prediction latency | v2 slower at p95 |
| Prediction shape | log predictions, compare averages per version | v2 always 5 min lower (too optimistic → late orders) |
| Business result | later: real `delivered_min` vs each version's ETA (like ML 4.3 step 7) | v2's MAE isn't better on live data |

### 6. Watch the rollback

The trainer now runs **one** command that sends 100% back to v1 (see `TESTING.md` T5.4). Then re-run
the loop:

```bash
cd ~/day4/canary
TOKEN=$(gcloud auth print-access-token)
for i in $(seq 1 20); do
  curl -s -X POST "$URL" \
    -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
    -d @request.json | jq -r '"version=\(.modelVersionId)"'
done | sort | uniq -c
```

✅ **Check:** `20 version=1`. No redeploy, no downtime, no app change: only the split moved. That is
why you canary.

## 🧠 Why this matters

Offline metrics (your test MAE) say a model *should* be better. Only live traffic proves it. The
rollout patterns: **canary** (a small % first, grow if healthy), **A/B test** (split to measure a
business metric, usually 50/50 for a set time), **blue/green** (two full copies, switch all at once),
and **shadow** (v2 sees copies of real requests but its answers are never used). An endpoint's traffic
split gives you canary and A/B with one setting, and rollback is a split change. Pair it with Model
Registry aliases so "which version is champion" and "which version gets traffic" stay in sync.

## 🔥 Boss level

Do the same canary on **your own Cloud Run service** for free: deploy a v2 revision of `eta-api-$ME`
with the v2 model and `MODEL_VERSION=v2`, using `--no-traffic --tag v2`, then send it 10% with
`gcloud run services update-traffic`. Tally `model_version` from 40 curls like step 4, then roll back
to 100% on the first revision. Hint: `--to-tags` and `--to-revisions` in the Cloud Run "rollouts,
rollbacks and traffic migration" docs.

## 😵 When it breaks

| What you see | Why | Fix |
|---|---|---|
| `ENDPOINT_ID=` is empty | The endpoint isn't deployed (yet or anymore), or you lack `aiplatform.endpoints.list` | Wait for the trainer's "go"; otherwise a mentor adds `roles/aiplatform.user` |
| `403 ... aiplatform.endpoints.predict` | Same missing role | Mentor adds `roles/aiplatform.user` |
| `401 Request had invalid authentication credentials` | Access tokens expire after about an hour | Re-run `TOKEN=$(gcloud auth print-access-token)` |
| `jq: error ... Cannot iterate over null` | The response was an error, not a prediction | Run one `curl` without `| jq` and read the error message |
| `429 ... Quota exceeded for online prediction requests` / `RESOURCE_EXHAUSTED` | The whole class is looping at once | Wait 30 seconds and loop 20 times instead of 40 |
| Every answer is version 1 | The split is still 100/0 | Normal before the trainer's flip. Re-run step 2 to see the split |

## 🧹 Clean up

The trainer undeploys both models and deletes the endpoint (see `TESTING.md` T5.5). You tidy up your
side:

```bash
rm -rf ~/day4/canary
gcloud run services delete eta-api-$ME --region $REGION --quiet 2>/dev/null || true
gcloud artifacts docker images delete \
  $REGION-docker.pkg.dev/$PROJECT_ID/cloud-run-source-deploy/eta-api-$ME \
  --delete-tags --quiet 2>/dev/null || true
```

The last two lines remove your ML 4.2 Cloud Run service and its image if you kept them for the Boss level.

✅ **Check:** `gcloud run services list --region $REGION --filter="metadata.name=eta-api-$ME"` prints
nothing. A few minutes after the trainer's clean-up, step 1 returns an empty `ENDPOINT_ID`.

## 📌 You can now say

"I tested a canary release of a new model version behind a traffic-split online endpoint, measured the
split from live responses, and saw a zero-downtime rollback."
Maps to: *PMLE §4.1 Serving models (A/B testing different versions of a model)* and *§4.2 Scaling
online model serving (deploying to endpoints, rollouts)*.

## Docs

Written without live doc access; uncertain items are marked ⚠️ VERIFY-ON-GCP and listed in
`../TESTING.md`.

- Deploy a model to an endpoint / traffic split: https://cloud.google.com/vertex-ai/docs/general/deployment
- Get online predictions from a custom-trained model: https://cloud.google.com/vertex-ai/docs/predictions/get-online-predictions
- `gcloud ai endpoints predict`: https://cloud.google.com/sdk/gcloud/reference/ai/endpoints/predict
- `gcloud ai endpoints deploy-model`: https://cloud.google.com/sdk/gcloud/reference/ai/endpoints/deploy-model
- Cloud Run traffic migration: https://cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration
