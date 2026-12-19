// src/utils/url.js
export function slugify(text = '') {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ሊንክ ለመገንባት፡ /announcements/news/25-annual-highland-greening
export function itemPath(base, item, titleField = 'title') {
  const title =
    item?.[`${titleField}_en`] ||
    item?.title_en ||
    item?.position_title_en ||
    item?.name_en ||
    '';
  const slug = slugify(title);
  return slug ? `${base}/${item.id}-${slug}` : `${base}/${item.id}`;
}

// ከ URL ላይ ID ን ብቻ ለማውጣት፡ "25-annual-highland-greening" -> "25"
export function extractId(param = '') {
  const match = String(param).match(/^(\d+)/);
  return match ? match[1] : param;
}
