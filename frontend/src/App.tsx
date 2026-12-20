import { useEffect, useState } from "react";
import { t, pick, LANG_LABEL, Lang } from "./i18n";

// Screen order: 0 welcome, 1-4 the four tree areas, 5 report.
const SCREEN_AREAS: (string | null)[] = [null, "situation", "needs", "where_language", "circumstances", null];

export default function App() {
  const [lang, setLang] = useState<Lang>("uk");
  const [screen, setScreen] = useState(0);
  const [tree, setTree] = useState<any>(null);
  const [regions, setRegions] = useState<any[]>([]);
  const [selections, setSelections] = useState<Record<string, string[]>>({});
  const [location, setLocation] = useState("");
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/tree")
      .then((r) => r.json())
      .then(setTree)
      .catch((e) => setError(String(e)));
    fetch("/api/regions")
      .then((r) => r.json())
      .then(setRegions)
      .catch(() => {});
  }, []);

  // Merge every selected option's `gives` into one answer object (mirrors the
  // backend's rule `when` testing).
  function computeAnswers(): any {
    const answers: any = { tags: [], categories: [], flags: [] };
    if (!tree) return answers;
    for (const node of tree.nodes) {
      const sel = selections[node.id] || [];
      for (const optId of sel) {
        const opt = (node.options || []).find((o: any) => o.id === optId);
        const g = (opt && opt.gives) || {};
        if (g.tags) answers.tags.push(...g.tags);
        if (g.categories) answers.categories.push(...g.categories);
        if (g.flags) answers.flags.push(...g.flags);
        if (g.help_language) answers.help_language = g.help_language;
        if (g.urgency) answers.urgency = g.urgency;
        if (g.safety !== undefined) answers.safety = g.safety;
      }
    }
    if (location) answers.location = location;
    return answers;
  }

  async function submit() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: computeAnswers() }),
      });
      if (!res.ok) throw new Error("report " + res.status);
      const data = await res.json();
      setReport(data);
      setScreen(5);
      window.scrollTo(0, 0);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  }

  function toggle(nodeId: string, optId: string, multi: boolean) {
    setSelections((prev) => {
      const cur = prev[nodeId] || [];
      if (multi) {
        return { ...prev, [nodeId]: cur.includes(optId) ? cur.filter((x) => x !== optId) : [...cur, optId] };
      }
      return { ...prev, [nodeId]: cur.includes(optId) ? [] : [optId] };
    });
  }

  function reset() {
    setScreen(0);
    setSelections({});
    setLocation("");
    setReport(null);
    window.scrollTo(0, 0);
  }

  // ----- node renderer -----
  function renderNode(node: any) {
    const multi = node.type === "multi_choice";
    const sel = selections[node.id] || [];
    return (
      <div className="node" key={node.id}>
        <h3 className="q">{pick(node.question, lang)}</h3>
        {node.help && <p className="help">{pick(node.help, lang)}</p>}

        {node.type === "region_picker" && (
          <select className="select" value={location} onChange={(e) => setLocation(e.target.value)}>
            <option value="">{lang === "uk" ? "— оберіть регіон —" : "— choose a region —"}</option>
            {regions.map((r) => (
              <option key={r.id} value={r.en}>
                {lang === "uk" ? r.uk : r.en}
              </option>
            ))}
          </select>
        )}

        {(node.type === "single_choice" || node.type === "multi_choice") && (
          <div className="options">
            {(node.options || []).map((o: any) => {
              const active = sel.includes(o.id);
              return (
                <button
                  key={o.id}
                  type="button"
                  className={"opt" + (active ? " active" : "")}
                  onClick={() => toggle(node.id, o.id, multi)}
                >
                  <span className="check">{multi ? (active ? "✓" : "") : active ? "●" : "○"}</span>
                  <span>{pick(o.label, lang)}</span>
                </button>
              );
            })}
          </div>
        )}

        {node.if_not_sure && <p className="ifnotsure">{pick(node.if_not_sure, lang)}</p>}
        {node.optional && <span className="optional">{t(lang, "optional")}</span>}
      </div>
    );
  }

  function renderArea(areaId: string) {
    const area = (tree?.areas || []).find((a: any) => a.id === areaId);
    const nodes = (tree?.nodes || []).filter((n: any) => n.area === areaId);
    return (
      <div className="area">
        {area && <h2 className="area-title">{pick(area.title, lang)}</h2>}
        {area && area.intro && <p className="area-intro">{pick(area.intro, lang)}</p>}
        {nodes.map((n: any) => renderNode(n))}
      </div>
    );
  }

  function renderWelcome() {
    return (
      <div className="welcome">
        <div className="wordmark">
          Почуй <span>мене</span>
        </div>
        <p className="tagline">{lang === "uk" ? "знайди підтримку в Україні" : "find support in Ukraine"}</p>

        <div className="lang-pick">
          <p className="lang-q">{t(lang, "languageQuestion")}</p>
          <div className="lang-btns">
            <button className={lang === "uk" ? "lang active" : "lang"} onClick={() => setLang("uk")}>
              Українська
            </button>
            <button className={lang === "en" ? "lang active" : "lang"} onClick={() => setLang("en")}>
              English
            </button>
          </div>
        </div>

        {tree && (
          <>
            <p className="intro">{pick(tree.intro, lang)}</p>
            <p className="disclaimer">{pick(tree.disclaimer, lang)}</p>
          </>
        )}

        <button className="btn primary big" onClick={() => setScreen(1)} disabled={!tree}>
          {t(lang, "start")}
        </button>
      </div>
    );
  }

  // Turn URLs / emails inside a plain-text field into real links (the seed keeps
  // contact details as one human-readable string).
  function linkify(text: string): any[] {
    if (!text) return [];
    const re = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9.-]+)+\b|\b(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(?:\/[^\s;,)]*)?/g;
    const out: any[] = [];
    let last = 0;
    let m: RegExpExecArray | null;
    let k = 0;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) out.push(text.slice(last, m.index));
      const tok = m[0];
      const isEmail = tok.includes("@");
      const href = isEmail ? "mailto:" + tok : /^https?:\/\//i.test(tok) ? tok : "https://" + tok;
      out.push(
        <a key={k++} className="svc-link" href={href} target="_blank" rel="noopener noreferrer">
          {tok}
        </a>
      );
      last = m.index + tok.length;
    }
    if (last < text.length) out.push(text.slice(last));
    return out;
  }

  function renderService(s: any) {
    const langs = s.languages || {};
    const delivery = (langs.delivery || []).map((l: string) => (LANG_LABEL[l] && LANG_LABEL[l][lang]) || l).join(", ");
    const covLabel = t(lang, "coverage_" + (s.coverage || "national"));
    const name = pick(s.name, lang);
    const org = pick(s.org, lang);
    const eligibility = pick(s.eligibility, lang);
    const contact = pick(s.contact, lang);
    const notes = pick(s.notes, lang);
    return (
      <div className="service" key={s.id}>
        <div className="svc-name">{name}</div>
        <div className="svc-org">{org}</div>
        <div className="svc-fit">
          <span className="fit-chip">{covLabel}</span>
          {delivery && <span className="fit-chip">{t(lang, "deliveredIn")} {delivery}</span>}
        </div>
        {eligibility && (
          <p className="svc-line">
            <strong>{t(lang, "eligibility")}:</strong> {eligibility}
          </p>
        )}
        {contact && (
          <p className="svc-line">
            <strong>{t(lang, "contact")}:</strong> {linkify(contact)}
          </p>
        )}
        {notes && <p className="svc-notes">{notes}</p>}
      </div>
    );
  }

  function renderReport() {
    if (!report) return null;
    return (
      <div className="report">
        {report.witnessed && report.story && (
          <div className="reflect">
            <p className="reflect-label">{t(lang, "youToldUs")}</p>
            <p className="reflect-story">“{report.story}”</p>
          </div>
        )}
        <h2 className="report-title">{t(lang, "helpForYou")}</h2>
        <p className="report-sub">
          {t(lang, "helpSubtitle")} {t(lang, "servicesFoundLine").replace("{n}", String(report.total_services))}
        </p>

        {report.total_services === 0 && <p className="noresults">{t(lang, "noResults")}</p>}

        {report.groups.map((g: any) => (
          <div className="group" key={g.category}>
            <h3 className="group-title">{t(lang, "cat_" + g.category)}</h3>
            {g.services.map((s: any) => renderService(s))}
          </div>
        ))}

        {report.caveats && report.caveats.length > 0 && (
          <div className="caveats">
            <h3 className="caveats-title">{t(lang, "goodToKnow")}</h3>
            {report.caveats.map((c: any) => (
              <div className="caveat" key={c.id}>
                <p className="caveat-watch">{pick(c.watch_out, lang)}</p>
                {c.next_step && (
                  <p className="caveat-next">
                    {t(lang, "nextSteps")}: {pick(c.next_step, lang)}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        <button className="btn" onClick={reset}>
          {t(lang, "startOver")}
        </button>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="header">
        <div className="brand" onClick={reset}>
          Почуй mene
        </div>
        {screen > 0 && (
          <div className="lang-switch">
            <button className={lang === "uk" ? "on" : ""} onClick={() => setLang("uk")}>
              UK
            </button>
            <button className={lang === "en" ? "on" : ""} onClick={() => setLang("en")}>
              EN
            </button>
          </div>
        )}
      </header>

      <main className="main">
        {error && <div className="error">{error}</div>}
        {!tree && !error && <div className="loading">…</div>}

        {tree && screen === 0 && renderWelcome()}

        {tree && screen >= 1 && screen <= 4 && (
          <div className="step">
            <div className="progress">
              {t(lang, "step")} {screen} / 4
            </div>
            {renderArea(SCREEN_AREAS[screen] as string)}
            <div className="nav">
              <button className="btn" onClick={() => setScreen(screen - 1)}>
                {t(lang, "back")}
              </button>
              {screen < 4 ? (
                <button className="btn primary" onClick={() => setScreen(screen + 1)}>
                  {t(lang, "next")}
                </button>
              ) : (
                <button className="btn primary" onClick={submit} disabled={loading}>
                  {loading ? "…" : t(lang, "seeMyHelp")}
                </button>
              )}
            </div>
          </div>
        )}

        {tree && screen === 5 && renderReport()}
      </main>

      <footer className="footer">{t(lang, "poweredBy")}</footer>
    </div>
 );
}