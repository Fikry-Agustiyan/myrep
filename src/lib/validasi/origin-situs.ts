export function ambilOriginHttpsMurni(nilai: string | null | undefined): string | null {
  if (!nilai || nilai.trim() !== nilai) {
    return null;
  }
  let url: URL;
  try {
    url = new URL(nilai);
  } catch {
    return null;
  }
  if (
    url.protocol !== "https:" ||
    !url.hostname ||
    url.username !== "" ||
    url.password !== "" ||
    (url.pathname !== "" && url.pathname !== "/") ||
    url.search !== "" ||
    url.hash !== ""
  ) {
    return null;
  }
  return url.origin;
}
