import { pathToFileURL } from "node:url";
import { infrai } from "./infrai";

const BUCKET = "media-assets";

// Mint a time-limited link to a media asset (a preview cut, a paid download, ...).
// The link stops working after ttlMinutes; response_disposition forces the browser
// to download it (with a filename) rather than render it in a tab.
export async function assetLink(
  key: string,
  ttlMinutes = 15,
  filename?: string,
): Promise<{ url: string; expiresInMinutes: number }> {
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
