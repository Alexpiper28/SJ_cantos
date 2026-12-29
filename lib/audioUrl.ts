export function normalizeAudioUrl(raw: FormDataEntryValue | null | undefined) {
  const text = String(raw ?? "").trim();
  if (!text) return null;

  // Convert Google Drive share links into direct download links.
  // Example: https://drive.google.com/file/d/FILE_ID/view?usp=sharing
  const match = text.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
  if (match && match[1]) {
    return `https://drive.google.com/uc?export=download&id=${match[1]}`;
  }

  return text;
}
