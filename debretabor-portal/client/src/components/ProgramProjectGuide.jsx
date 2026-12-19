// Explains the difference between a Program and a Project on the public pages (projects.category ENUM: Program | Project).
// Same four aspects as the dashboard guide: Scope (ወሰን), Duration (የጊዜ ገደብ), Goal (ግብ), Management (አመራር).
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import { T } from './ui';

const ROWS = [
  { en: 'Scope', am: 'ወሰን',
    Project: ['Narrow and focused on one specific deliverable or task.', 'በአንድ የተወሰነ ውጤት ወይም ተግባር ላይ ያተኮረ፣ ጠባብ ወሰን ያለው።'],
    Program: ['Broad: brings together several related projects.', 'ሰፊ፤ ተያያዥነት ያላቸውን በርካታ ፕሮጀክቶች ያካትታል።'] },
  { en: 'Duration', am: 'የጊዜ ገደብ',
    Project: ['A clear start and end over a short or medium timeframe.', 'በአጭር ወይም መካከለኛ ጊዜ ውስጥ ግልጽ መጀመሪያና መጨረሻ ያለው።'],
    Program: ['Runs over a longer period and may be ongoing.', 'ረዘም ላለ ጊዜ የሚቆይ ሲሆን ቀጣይነት ሊኖረው ይችላል።'] },
  { en: 'Goal', am: 'ግብ',
    Project: ['Delivers a specific output.', 'የተወሰነ ውጤት ያስገኛል።'],
    Program: ['Drives broader strategic and civic outcomes and benefits.', 'ሰፊ ስትራቴጂካዊና ማኅበራዊ ውጤቶችንና ጥቅሞችን ያመጣል።'] },
  { en: 'Management', am: 'አመራር',
    Project: ['Day-to-day execution, schedule and budget.', 'የዕለት ተዕለት አፈጻጸም፣ የጊዜ ሰሌዳና በጀት።'],
    Program: ['Coordinates across projects and keeps them aligned with the overall goal.', 'ፕሮጀክቶችን ያቀናጃል፤ ከጠቅላላው ግብ ጋር ያጣጥማል።'] }
];

export default function ProgramProjectGuide({ category }) {
  const { lang } = useLanguage();
  const other = category === 'Program' ? 'Project' : 'Program';
  const name = { Program: T(lang, 'Programs', 'ፕሮግራሞች'), Project: T(lang, 'Projects', 'ፕሮጀክቶች') };
  const path = { Program: '/projects/programs', Project: '/projects/projects' };

  return (
    <section aria-label={T(lang, 'Programs and projects: the difference', 'በፕሮግራምና በፕሮጀክት መካከል ያለው ልዩነት')} className="mb-8 rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 bg-blue-50 px-5 py-3">
        <h2 className="text-sm font-bold text-[#003366]">
          {T(lang, `What is the difference between a program and a project?`, 'በፕሮግራምና በፕሮጀክት መካከል ያለው ልዩነት ምንድን ነው?')}
        </h2>
        <Link to={path[other]} className="text-xs font-semibold text-[#004280] underline">
          {T(lang, `See ${name[other]}`, `${name[other]} ይመልከቱ`)}
        </Link>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-gray-100">
        {ROWS.map((r) => (
          <div key={r.en} className="p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-[#004280]">{T(lang, r.en, r.am)}</p>
            {/* the category being viewed comes first and is highlighted */}
            {[category, other].map((k) => (
              <p key={k} className={`mt-2 text-xs leading-relaxed ${k === category ? 'text-gray-900' : 'text-gray-500'}`}>
                <span className={`font-bold ${k === category ? 'text-[#003366]' : 'text-gray-500'}`}>{name[k]}: </span>
                {T(lang, ...r[k])}
              </p>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
