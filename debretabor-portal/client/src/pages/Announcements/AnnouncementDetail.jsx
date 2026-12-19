import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import useFetch from '../../hooks/useFetch';
import { ANNOUNCEMENT_TYPES } from './announcementTypes';
import { PageShell, DataState, Badge, Picture, DocumentLink, Prose, T } from '../../components/ui';

const TYPE_ICONS = {
  news: '📰',
  tenders: '📋',
  events: '📅',
  notices: '📢',
  vacancies: '💼',
};

const MATCH_FIELDS = {
  news: 'category',
  events: 'location_en',
  vacancies: 'department',
  tenders: 'status',
  notices: 'target_audience',
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'from', 'this', 'are',
  'in', 'of', 'to', 'debre', 'tabor', 'city', 'admin', 'notice',
]);

function slugify(text = '') {
  return String(text)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function extractId(param = '') {
  const match = String(param || '').match(/^(\d+)/);
  return match ? match[1] : param;
}

function itemPath(base, item, titleField = 'title') {
  const title =
    item?.[`${titleField}_en`] ||
    item?.title_en ||
    item?.position_title_en ||
    item?.name_en ||
    '';
  const slug = slugify(title);
  return slug ? `${base}/${item.id}-${slug}` : `${base}/${item.id}`;
}

function getThumb(item, cfg) {
  if (cfg?.imageField && item[cfg.imageField]) return item[cfg.imageField];
  if (cfg?.images) {
    const imgs = cfg.images(item);
    if (Array.isArray(imgs) && imgs[0]) return imgs[0];
  }
  if (item.image_url) return item.image_url;
  if (Array.isArray(item.images) && item.images[0]) return item.images[0];
  if (typeof item.images === 'string') {
    try {
      const parsed = JSON.parse(item.images);
      if (Array.isArray(parsed) && parsed[0]) return parsed[0];
    } catch {
      return null;
    }
  }
  return null;
}

function ThumbFallback({ type, title }) {
  return (
    <div
      aria-label={title || 'Thumbnail'}
      className="flex h-16 w-20 shrink-0 items-center justify-center rounded border border-slate-200 bg-gradient-to-br from-[#003366] to-[#005a9e] text-xl text-white"
    >
      <span aria-hidden="true">{TYPE_ICONS[type] || '🏛️'}</span>
    </div>
  );
}

function getKeywords(row) {
  const text = `${row.title_en || ''} ${row.position_title_en || ''} ${row.content_en || ''} ${row.description_en || ''} ${row.notice_body_en || ''}`;
  return new Set(
    text
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 3 && !STOP_WORDS.has(w))
  );
}

function scoreAnnouncement(type, current, candidate) {
  const field = MATCH_FIELDS[type] || 'category';
  let score = 0;

  const curVal = String(current?.[field] || '').trim().toLowerCase();
  const candVal = String(candidate?.[field] || '').trim().toLowerCase();
  if (curVal && candVal && curVal === candVal) {
    score += 4;
  }

  if (type === 'vacancies' && current.employment_type && candidate.employment_type) {
    if (current.employment_type === candidate.employment_type) score += 2;
  }
  if (type === 'notices' && current.priority && candidate.priority) {
    if (current.priority === candidate.priority) score += 2;
  }
  if (type === 'tenders') {
    if (
      current.submission_place &&
      candidate.submission_place &&
      current.submission_place === candidate.submission_place
    ) {
      score += 1;
    }
    if (candidate.status === 'Open') score += 1;
  }

  const curWords = getKeywords(current);
  const candWords = getKeywords(candidate);
  let overlap = 0;
  curWords.forEach((w) => {
    if (candWords.has(w)) overlap += 1;
  });
  score += Math.min(overlap, 3);

  return score;
}

function ShareBar({ title, lang }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window !== 'undefined' ? window.location.href : '';
  const encUrl = encodeURIComponent(url);
  const encTitle = encodeURIComponent(title || '');

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const nativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({ title, url });
    } catch {
      // cancelled
    }
  };

  const channels = [
    {
      label: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encUrl}`,
      cls: 'bg-[#1877f2] text-white hover:bg-[#145dbf]',
    },
    {
      label: 'Telegram',
      href: `https://t.me/share/url?url=${encUrl}&text=${encTitle}`,
      cls: 'bg-[#0088cc] text-white hover:bg-[#006fa6]',
    },
    {
      label: 'X',
      href: `https://twitter.com/intent/tweet?url=${encUrl}&text=${encTitle}`,
      cls: 'bg-slate-900 text-white hover:bg-slate-700',
    },
    {
      label: lang === 'am' ? 'ኢሜይል' : 'Email',
      href: `mailto:?subject=${encTitle}&body=${encUrl}`,
      cls: 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-100',
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
      <span className="mr-1 text-xs font-bold uppercase tracking-wider text-slate-600">
        {lang === 'am' ? 'አጋራ፡' : 'Share:'}
      </span>
      {channels.map((c) => (
        <a
          key={c.label}
          href={c.href}
          target="_blank"
          rel="noopener noreferrer"
          className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${c.cls}`}
        >
          {c.label}
        </a>
      ))}
      <button
        type="button"
        onClick={copyLink}
        className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-100"
      >
        {copied ? (lang === 'am' ? 'ተቀድቷል ✓' : 'Copied ✓') : (lang === 'am' ? 'ሊንክ ቅዳ' : 'Copy Link')}
      </button>
      {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
        <button
          type="button"
          onClick={nativeShare}
          className="rounded-md bg-[#004280] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#003366]"
        >
          {lang === 'am' ? 'ተጨማሪ' : 'More'}
        </button>
      )}
    </div>
  );
}

function RelatedSidebar({ type, cfg, currentItem, lang, pick }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    let cancelled = false;
    if (!cfg?.fetchList || !currentItem) {
      setItems([]);
      return;
    }

    cfg
      .fetchList({ page: 1, limit: 20 })
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res?.data)
            ? res.data
            : Array.isArray(res?.items)
              ? res.items
              : [];

        const others = list.filter((r) => String(r.id) !== String(currentItem.id));

        const ranked = others
          .map((row) => ({ row, score: scoreAnnouncement(type, currentItem, row) }))
          .sort((a, b) => b.score - a.score || Number(b.row.id) - Number(a.row.id))
          .slice(0, 5);

        setItems(ranked);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });

    return () => {
      cancelled = true;
    };
  }, [type, cfg, currentItem]);

  if (!items.length) return null;

  return (
    <aside className="lg:col-span-4 lg:sticky lg:top-24">
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-base font-bold text-[#003366]">
            {lang === 'am' ? `ተዛማጅ ${cfg.title[1]}` : `Related ${cfg.title[0]}`}
          </h2>
          <div className="mt-1.5 flex gap-1">
            <span className="h-1 w-6 rounded-full bg-[#cc0000]" />
            <span className="h-1 w-12 rounded-full bg-[#004280]" />
          </div>
        </div>

        <div className="divide-y divide-gray-100">
          {items.map(({ row, score }) => {
            const thumb = getThumb(row, cfg);
            const title = pick(row, cfg.titleField);
            const dateText = cfg.date ? cfg.date(row, lang) : '';

            return (
              <Link
                key={row.id}
                to={itemPath(cfg.base, row, cfg.titleField)}
                className="group flex items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                {thumb ? (
                  <Picture src={thumb} alt={title} className="h-16 w-20 shrink-0 rounded" />
                ) : (
                  <ThumbFallback type={type} title={title} />
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="line-clamp-2 text-sm font-semibold text-gray-900 transition-colors group-hover:text-[#004280]">
                    {title}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                    {dateText && <span>{dateText}</span>}
                    {score >= 4 && (
                      <span className="rounded bg-[#004280]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#004280]">
                        {lang === 'am' ? 'ተዛማጅ' : 'Match'}
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </aside>
  );
}

export default function AnnouncementDetail({ type }) {
  const cfg = ANNOUNCEMENT_TYPES[type];
  const { id: rawId } = useParams();
  const id = extractId(rawId);
  const { lang, pick } = useLanguage();
  const state = useFetch(() => cfg.fetchOne(id), [type, id]);
  const [active, setActive] = useState(0);

  useEffect(() => {
    window.scrollTo(0, 0);
    setActive(0);
  }, [type, id]);

  const item = state.data;
  useEffect(() => {
    if (!item) return;
    document.title = `${pick(item, cfg.titleField)} - ${T(lang, 'Debre Tabor City Portal', 'የደብረ ታቦር ከተማ ፖርታል')}`;

    const canonicalPath = itemPath(cfg.base, item, cfg.titleField);
    if (typeof window !== 'undefined' && window.location.pathname !== canonicalPath) {
      window.history.replaceState(null, '', canonicalPath);
    }
  }, [item, lang, cfg, pick]);

  const notFound = state.status === 'error' && /not found/i.test(state.error);
  const shown = notFound ? { ...state, status: 'ready', data: null } : state;

  return (
    <PageShell
      eyebrow={T(lang, ...cfg.title)}
      title={item ? pick(item, cfg.titleField) : T(lang, 'Loading…', 'በመጫን ላይ…')}
    >
      <Link
        to={cfg.base}
        className="mb-6 inline-block text-sm font-semibold text-[#004280] hover:underline"
      >
        ← {T(lang, 'Back to', 'ወደ')} {T(lang, ...cfg.title)}
      </Link>

      <DataState
        state={shown}
        empty={T(lang, 'This item was not found, or is no longer available.', 'ይህ ጽሑፍ አልተገኘም ወይም አሁን አይገኝም።')}
      >
        {(it) => {
          const badge = cfg.badge(it);
          const titleText = pick(it, cfg.titleField);
          const images = cfg.imageField
            ? [it[cfg.imageField]].filter(Boolean)
            : cfg.images
              ? cfg.images(it)
              : [];
          const facts = cfg
            .facts(it, lang, pick)
            .filter((f) => f.value !== null && f.value !== undefined && f.value !== '');

          return (
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              <article className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8 lg:col-span-8">
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  {badge && <Badge tone={badge.tone}>{badge.text}</Badge>}
                  <span className="text-sm text-gray-500">{cfg.date(it, lang)}</span>
                </div>

                {images.length > 0 && (
                  <div className="mb-6">
                    <Picture
                      src={images[active]}
                      alt={titleText}
                      className="h-72 w-full rounded-lg sm:h-96"
                    />
                    {images.length > 1 && (
                      <div className="mt-3 flex gap-2 overflow-x-auto">
                        {images.map((src, i) => (
                          <button
                            key={src}
                            onClick={() => setActive(i)}
                            aria-label={`${T(lang, 'Image', 'ምስል')} ${i + 1}`}
                            className={`h-16 w-24 shrink-0 overflow-hidden rounded border-2 ${
                              i === active ? 'border-[#004280]' : 'border-transparent'
                            }`}
                          >
                            <Picture src={src} alt="" className="h-full w-full" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {facts.length > 0 && (
                  <dl className="mb-6 grid gap-4 rounded-lg bg-gray-50 p-4 sm:grid-cols-2">
                    {facts.map((f) => (
                      <div key={f.label[0]}>
                        <dt className="text-xs font-bold uppercase tracking-wide text-gray-500">
                          {T(lang, ...f.label)}
                        </dt>
                        <dd className="mt-0.5 whitespace-pre-line text-sm font-medium text-gray-900">
                          {f.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}

                <Prose text={pick(it, cfg.bodyField)} />
                {cfg.documentField && it[cfg.documentField] && (
                  <div className="mt-6">
                    <DocumentLink url={it[cfg.documentField]} />
                  </div>
                )}

                <div className="mt-8 border-t border-slate-200 pt-5">
                  <ShareBar title={titleText} lang={lang} />
                </div>
              </article>

              <RelatedSidebar type={type} cfg={cfg} currentItem={it} lang={lang} pick={pick} />
            </div>
          );
        }}
      </DataState>
    </PageShell>
  );
}
