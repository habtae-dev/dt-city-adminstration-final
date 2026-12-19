import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import useFetch from '../../hooks/useFetch';
import { fetchPlaceById, fetchPlaces, asArray } from '../../api/publicApi';
import { PageShell, DataState, Picture, Prose, T } from '../../components/ui';

const CATEGORIES = {
  Park: ['Parks', 'መናፈሻዎች'],
  Monument: ['Monuments', 'ሐውልቶች'],
  Museum: ['Museums', 'ሙዚየሞች'],
};

const CATEGORY_ICONS = {
  Park: '🌳',
  Monument: '🗿',
  Museum: '🏛️',
};

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'from', 'this', 'are',
  'in', 'of', 'to', 'debre', 'tabor', 'city',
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

function placePath(place) {
  const placeCat = (place?.category || 'Park').toLowerCase();
  const base = `/explore/${placeCat}`;
  const slug = slugify(place?.name_en || place?.name_am || '');
  return slug ? `${base}/${place.id}-${slug}` : `${base}/${place.id}`;
}

function scorePlace(current, candidate) {
  let score = 0;

  // 1. ተመሳሳይ ቦታ / አካባቢ (location)
  const curLoc = `${current.location_en || ''} ${current.location_am || ''}`.trim().toLowerCase();
  const candLoc = `${candidate.location_en || ''} ${candidate.location_am || ''}`.trim().toLowerCase();
  if (curLoc && candLoc) {
    if (curLoc === candLoc) {
      score += 3;
    } else {
      const curTokens = curLoc.split(/[\s,.-]+/).filter((w) => w.length > 2);
      if (curTokens.some((token) => candLoc.includes(token))) {
        score += 2;
      }
    }
  }

  // 2. ተመሳሳይ ምድብ (Park / Monument / Museum)
  if (
    current.category &&
    candidate.category &&
    String(current.category).toLowerCase() === String(candidate.category).toLowerCase()
  ) {
    score += 2;
  }

  // 3. በስም ወይም በገለጻ ውስጥ ተመሳሳይ ቁልፍ ቃላት (keywords)
  const getWords = (p) =>
    `${p.name_en || ''} ${p.description_en || ''}`
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 3 && !STOP_WORDS.has(w));

  const curWords = new Set(getWords(current));
  const candWords = new Set(getWords(candidate));
  let overlap = 0;
  curWords.forEach((w) => {
    if (candWords.has(w)) overlap += 1;
  });
  score += Math.min(overlap, 3);

  return score;
}

function PlaceThumbFallback({ category, title }) {
  return (
    <div
      aria-label={title || 'Place thumbnail'}
      className="flex h-16 w-20 shrink-0 items-center justify-center rounded border border-slate-200 bg-gradient-to-br from-[#003366] to-[#005a9e] text-xl text-white"
    >
      <span aria-hidden="true">{CATEGORY_ICONS[category] || '📍'}</span>
    </div>
  );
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
        {copied
          ? lang === 'am'
            ? 'ተቀድቷል ✓'
            : 'Copied ✓'
          : lang === 'am'
            ? 'ሊንክ ቅዳ'
            : 'Copy Link'}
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

function RelatedPlacesSidebar({ currentItem, lang, pick }) {
  const [items, setItems] = useState([]);

  useEffect(() => {
    let cancelled = false;
    if (!currentItem) {
      setItems([]);
      return;
    }

    fetchPlaces({ page: 1, limit: 20 })
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res?.data)
            ? res.data
            : Array.isArray(res?.items)
              ? res.items
              : [];

        const others = list.filter((p) => String(p.id) !== String(currentItem.id));

        const ranked = others
          .map((p) => ({ place: p, score: scorePlace(currentItem, p) }))
          .sort((a, b) => b.score - a.score || b.place.id - a.place.id)
          .slice(0, 5);

        setItems(ranked);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      });

    return () => {
      cancelled = true;
    };
  }, [currentItem]);

  if (!items.length) return null;

  return (
    <aside className="lg:col-span-4 lg:sticky lg:top-24">
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="text-base font-bold text-[#003366]">
            {lang === 'am' ? 'ተዛማጅ መዳረሻዎች' : 'Related Places'}
          </h2>
          <div className="mt-1.5 flex gap-1">
            <span className="h-1 w-6 rounded-full bg-[#cc0000]" />
            <span className="h-1 w-12 rounded-full bg-[#004280]" />
          </div>
        </div>

        <div className="divide-y divide-gray-100">
          {items.map(({ place, score }) => {
            const imgs = asArray(place.images);
            const thumb = imgs[0] || null;
            const title = pick(place, 'name');
            const placeCat = place.category || 'Park';

            return (
              <Link
                key={place.id}
                to={placePath(place)}
                className="group flex items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                {thumb ? (
                  <Picture src={thumb} alt={title} className="h-16 w-20 shrink-0 rounded object-cover" />
                ) : (
                  <PlaceThumbFallback category={placeCat} title={title} />
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="line-clamp-2 text-sm font-semibold text-gray-900 transition-colors group-hover:text-[#004280]">
                    {title}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500">
                    <span>{T(lang, ...(CATEGORIES[placeCat] || [placeCat, placeCat]))}</span>
                    {score >= 2 && (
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

export default function PlaceDetailPage({ category: propCategory }) {
  const { lang, pick } = useLanguage();
  const { id: rawId } = useParams();
  const id = extractId(rawId);
  const [activeImage, setActiveImage] = useState(null);

  const state = useFetch(() => (id ? fetchPlaceById(id) : Promise.resolve(null)), [id]);

  useEffect(() => {
    window.scrollTo(0, 0);
    setActiveImage(null);
  }, [id]);

  const item = state.data;
  useEffect(() => {
    if (!item) return;
    document.title = `${pick(item, 'name')} - ${T(lang, 'Debre Tabor City Portal', 'የደብረ ታቦር ከተማ ፖርታል')}`;

    const canonicalPath = placePath(item);
    if (typeof window !== 'undefined' && window.location.pathname !== canonicalPath) {
      window.history.replaceState(null, '', canonicalPath);
    }
  }, [item, lang, pick]);

  const normalizedCategory = propCategory
    ? propCategory.charAt(0).toUpperCase() + propCategory.slice(1).replace(/s$/, '')
    : 'Park';

  const catInfo = CATEGORIES[normalizedCategory] || ['Explore', 'መዳረሻዎች'];

  return (
    <PageShell
      eyebrow={T(lang, 'Explore Debre Tabor', 'ደብረ ታቦርን ይጎብኙ')}
      title={T(lang, ...catInfo)}
    >
      <DataState state={state}>
        {(currentItem) => {
          if (!currentItem) return null;
          const images = asArray(currentItem.images);
          const currentImg = activeImage || images[0];
          const itemCategory = currentItem.category || normalizedCategory;
          const listPath = `/explore/${itemCategory.toLowerCase()}`;
          const titleText = pick(currentItem, 'name');

          return (
            <div className="space-y-6">
              <Link
                to={listPath}
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#004280] hover:underline"
              >
                ← {T(lang, `Back to ${CATEGORIES[itemCategory]?.[0] || 'Places'}`, `ወደ ${CATEGORIES[itemCategory]?.[1] || 'መዳረሻዎች'} ተመለስ`)}
              </Link>

              <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
                <article className="overflow-hidden rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-10 lg:col-span-8">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded bg-blue-50 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-[#004280]">
                      {T(lang, ...(CATEGORIES[itemCategory] || [itemCategory, itemCategory]))}
                    </span>
                    {pick(currentItem, 'location') && (
                      <span className="text-sm text-gray-500">📍 {pick(currentItem, 'location')}</span>
                    )}
                  </div>

                  <h1 className="mt-3 text-2xl font-bold text-[#003366] sm:text-3xl">
                    {titleText}
                  </h1>

                  {images.length > 0 && (
                    <div className="mt-6 space-y-3">
                      <div className="h-72 w-full overflow-hidden rounded-xl bg-gray-100 sm:h-[420px]">
                        <Picture src={currentImg} alt={titleText} className="h-full w-full object-cover" />
                      </div>

                      {images.length > 1 && (
                        <div className="flex gap-2 overflow-x-auto pb-2">
                          {images.map((src) => (
                            <button
                              key={src}
                              type="button"
                              onClick={() => setActiveImage(src)}
                              className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border-2 transition ${
                                currentImg === src ? 'border-[#003366] opacity-100' : 'border-transparent opacity-70 hover:opacity-100'
                              }`}
                            >
                              <Picture src={src} alt="" className="h-full w-full object-cover" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="mt-6 border-t border-gray-100 pt-6">
                    <Prose text={pick(currentItem, 'description')} />
                  </div>

                  {currentItem.google_maps_url && (
                    <div className="mt-8 border-t border-gray-100 pt-6">
                      <a
                        href={currentItem.google_maps_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-xl bg-[#004280] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#003366]"
                      >
                        📍 {T(lang, 'Open in Google Maps', 'በጉግል ካርታ ይመልከቱ')} →
                      </a>
                    </div>
                  )}

                  <div className="mt-8 border-t border-slate-200 pt-5">
                    <ShareBar title={titleText} lang={lang} />
                  </div>
                </article>

                <RelatedPlacesSidebar currentItem={currentItem} lang={lang} pick={pick} />
              </div>
            </div>
          );
        }}
      </DataState>
    </PageShell>
  );
}
