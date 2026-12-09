// Every photo is a CDN asset pointer in src/assets, named <key>.jpg.asset.json.
const pointers = import.meta.glob<{ url: string }>("../assets/*.asset.json", {
  eager: true,
  import: "default",
});

const urls: Record<string, string> = {};
for (const [path, pointer] of Object.entries(pointers)) {
  const key = path.split("/").pop()?.replace(/\.[a-z]+\.asset\.json$/, "");
  if (key) urls[key] = pointer.url;
}

/** URL of the photo with this key, such as "chair" or "room-elev". */
export function imageUrl(key: string): string {
  return urls[key] ?? "";
}
