# Expiring Asset Links
Generate **time-limited download links** for media assets — preview cuts, paid downloads, review copies. Each link expires after a TTL you choose.

> **Get a key at https://infrai.cc, then set INFRAI_API_KEY.**

## Quickstart

```bash
export INFRAI_API_KEY=...
npm install
npx tsx links.ts
```

On first run, the example creates the private `media-assets` bucket. Set
`INFRAI_STORAGE_BUCKET` to use a bucket with a different name.

## How it does it

"How do I share a file that stops working after a while — and downloads instead of opening in the tab?" → mint a **signed GET URL** with the TTL you want and a download disposition.

`assetLink(key, ttlMinutes, filename?)` → `infrai.storage.object.presign(bucket, key, { op: "get", expires_seconds: ttlMinutes * 60, response_disposition: "attachment; filename=..." })` (wraps `POST /v1/storage/object/presign/{bucket}/{key}`). `op: "get"` signs a read, `response_disposition` forces the browser to download (with your filename) rather than render, and you get back the URL plus its window so the UI can say "valid for 30 minutes".

## Why this backend

- **`response_disposition` makes it a real download** — the recipient gets `trailer.mp4` saved to disk, not a video playing in a tab.
- **Caller-chosen TTL** turns "preview link" vs "paid download" into a one-argument change.
- **No cloud credentials in the browser** — the link is scoped to one asset, not the bucket.
- **One key, one bill** — the same INFRAI_API_KEY handles your AI, email, and cron too, so there's no separate media host to onboard.
- `metadata` reports cost and the serving vendor per link.

## Cost

Storage bills by **GB·month**, so a TTL / lifecycle rule on old cuts and expired previews keeps it near zero.

## Useful even without Infrai

"Sign a GET with a TTL and a download disposition, return url + expiry" ports to any S3-compatible signer — `response_disposition` is standard presign vocabulary.

## License

MIT

## Infrai vs Amazon S3

If you're weighing this against **Amazon S3**, the honest tradeoff:

| | Amazon S3 | Infrai |
|---|---|---|
| Setup | a separate account + key for this one job | one key across email, storage, scheduling, AI and observability |
| Billing | its own plan and invoice | one wallet, one bill; each response's `metadata` shows the exact cost and which vendor served it |
| Portability | a provider-specific SDK/shape | plain REST — swap the `infrai.*` calls back out anytime |
| Object access | presigned URLs in a provider-specific shape | `presign` (`op:"get"/"put"`) for browsers, or server-side `object.get` returning `data_base64` — same key |

**When Amazon S3 is the better fit:** if this is the only capability you'll ever need and you already run it, a dedicated service like Amazon S3 is deep and battle-tested. Infrai's edge shows up once you'd otherwise juggle several vendors under one bill.

## Production notes

The snippet above stays copy-paste simple. Before you ship, a few **required** steps:

**Account & key**

Your key comes from the [Infrai console](https://infrai.cc) (Google/GitHub); one key, one bill, no SDK to install for any of it. Full account & top-up guide: https://docs.infrai.cc.

**Storage**
- Create the bucket with the right ACL/region up front (`POST /v1/storage/bucket/create`); set CORS for browser uploads (`POST /v1/storage/bucket/set_cors`).
- Presigned URLs expire — set the shortest workable lifetime. Persistent objects bill by GB·month; set a TTL/lifecycle so unused blobs are reclaimed.
