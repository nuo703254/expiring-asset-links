import { pathToFileURL } from "node:url";
import { infrai } from "./infrai";

const BUCKET = process.env.INFRAI_STORAGE_BUCKET ?? "media-assets";

async function ensureBucket() {
  try {
    await infrai.storage.bucket.get(BUCKET);
  } catch (error) {
    if (!(error instanceof Error) || !error.message.startsWith("STORAGE_BUCKET_NOT_FOUND:")) {
      throw error;
    }
    await infrai.storage.bucket.create(BUCKET);
  }
}

// Mint a time-limited link to a media asset (a preview cut, a paid download, ...).
// The link stops working after ttlMinutes; response_disposition forces the browser
// to download it (with a filename) rather than render it in a tab.
export async function assetLink(
  key: string,
  ttlMinutes = 15,
  filename?: string,
): Promise<{ url: string; expiresInMinutes: number }> {
  await ensureBucket();
  const { url } = await infrai.storage.object.presign(BUCKET, key, {
    op: "get",
    expires_seconds: ttlMinutes * 60,
    response_disposition: filename ? `attachment; filename="${filename}"` : "attachment",
  });
  return { url, expiresInMinutes: ttlMinutes };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assetLink("edits/trailer-v3.mp4", 30, "trailer.mp4").then((l) =>
    console.log("link (valid " + l.expiresInMinutes + "m):", l.url),
  );
}
