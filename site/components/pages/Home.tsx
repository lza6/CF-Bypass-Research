import { DICT, PAGES, type Locale } from "@/content/site";
import { withBasePath } from "@/lib/paths";
import { BENCHMARKS, formatValue } from "@/data/benchmarks";
import { faqPage, softwareApplication, website } from "@/lib/jsonld";
import JsonLd from "@/components/JsonLd";
import SceneShell from "@/components/SceneShell";
import Parallax from "@/components/Parallax";
import {
  LinkedRows,
  LinkedScene,
  SceneLinkProvider,
} from "@/components/SceneLink";
import PipelineStepper from "@/components/PipelineStepper";
import MetricCountUp from "@/components/MetricCountUp";
import Reveal from "@/components/Reveal";
import CodeBlock from "@/components/CodeBlock";
import { ButtonLink, Card, Notice, Section, TableWrap } from "@/components/ui";

const CURL = `curl -X POST http://127.0.0.1:8878/solve \\
  -H "Authorization: Bearer $TOKEN" \\
  -H "Content-Type: application/json" \\
  -d '{"url":"https://example.com","want":"clearance"}'`;

const GO = `client := cfsolve.New("http://127.0.0.1:8878", cfsolve.WithToken(token))
req, _ := http.NewRequestWithContext(ctx, http.MethodGet, "https://example.com", nil)
resp, err := client.Do(ctx, req) // cache hit → no Python, no browser`;

const PY = `import httpx
r = httpx.post(
    "http://127.0.0.1:8878/solve",
    headers={"Authorization": f"Bearer {token}"},
    json={"url": "https://example.com", "want": "clearance"},
    timeout=90,
)
print(r.json())  # cf_clearance + user_agent + attempts`;

export default function Home({ locale }: { locale: Locale }) {
  const d = DICT[locale];
  const wallRows = [
    "solve.cfsolve.same-site",
    "solve.camoufox.same-site",
    "turnstile.official",
  ]
    .map((id) => BENCHMARKS.find((b) => b.id === id))
    .filter((b): b is NonNullable<typeof b> => Boolean(b));

  const summaryRows = [
    "solve.cfsolve.same-site",
    "replay.cached.p99",
    "route.auto.no-shield",
    "clearance.bytes",
  ]
    .map((id) => BENCHMARKS.find((b) => b.id === id))
    .filter((b): b is NonNullable<typeof b> => Boolean(b));

  return (
    <SceneLinkProvider>
      <JsonLd data={softwareApplication(locale)} />
      <JsonLd data={website(locale)} />
      <JsonLd data={faqPage(locale)} />

      <section className="hero">
        <div className="container hero__grid">
          <div>
            <span className="hero__eyebrow">
              {locale === "zh"
                ? "AUTHORIZED TESTING ONLY"
                : "AUTHORIZED TESTING ONLY"}
            </span>
            <h1>
              <em>{d.home.h1Accent}</em>
              {d.home.h1Rest}
            </h1>
            <p className="hero__lede">{d.home.lede}</p>
            <div className="hero__actions">
              <ButtonLink href={PAGES.docs[locale]}>
                {d.home.ctaPrimary}
              </ButtonLink>
              <ButtonLink href={`${PAGES.docs[locale]}#api`} variant="ghost">
                {d.home.ctaSecondary}
              </ButtonLink>
            </div>
            <div className="metrics">
              {d.home.metrics.map((metric) => {
                const benchmark = BENCHMARKS.find(
                  (item) => item.id === metric.benchmarkId,
                );
                if (!benchmark) return null;
                return (
                  <MetricCountUp
                    key={metric.benchmarkId}
                    value={formatValue(benchmark, locale)}
                    label={metric.label}
                    note={
                      <>
                        {benchmark.conditions[locale]} ·{" "}
                        <span className="nowrap">{benchmark.measuredAt}</span>
                      </>
                    }
                  />
                );
              })}
            </div>
          </div>
          <Parallax className="hero-scene">
            <LinkedScene locale={locale} />
          </Parallax>
        </div>
      </section>

      <Section title={d.home.capabilitiesTitle}>
        <div className="grid grid--3">
          {d.home.capabilities.map((item, index) => (
            <Reveal key={item.title} delay={index * 0.04}>
              <Card>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
              </Card>
            </Reveal>
          ))}
        </div>
      </Section>

      <Section
        title={d.home.pipelineTitle}
        lede={d.home.pipelineLede}
        id="pipeline"
      >
        <div className="grid grid--2">
          <SceneShell variant="pipeline" locale={locale} />
          <PipelineStepper
            stages={d.home.stages}
            currentLabel={d.home.stageCurrent}
            hint={d.home.stageHint}
            label={d.home.pipelineTitle}
          />
        </div>
        <div className="pipeline__extra">
          <h3>{d.home.sceneTitle}</h3>
          <p>{d.home.sceneLede}</p>
          <TableWrap
            label={
              locale === "zh" ? "场景等价数据表" : "Scene equivalence table"
            }
          >
            <table>
              <caption>
                {locale === "zh"
                  ? "场景 A 的等价数据（静态降级时同样可见）"
                  : "Equivalent data for scene A (also visible in static fallback)"}
              </caption>
              <thead>
                <tr>
                  <th scope="col">
                    {locale === "zh" ? "挑战类型" : "Challenge"}
                  </th>
                  <th scope="col">{locale === "zh" ? "实测" : "Measured"}</th>
                  <th scope="col">{locale === "zh" ? "条件" : "Conditions"}</th>
                </tr>
              </thead>
              <tbody>
                <LinkedRows
                  rows={wallRows.map((row) => ({
                    id: row.id,
                    label: row.label[locale],
                    value: formatValue(row, locale),
                    conditions: row.conditions[locale],
                  }))}
                />
              </tbody>
            </table>
          </TableWrap>
        </div>
      </Section>

      <Section title={d.home.dataTitle} lede={d.home.dataLede}>
        <TableWrap label={locale === "zh" ? "关键数字表" : "Key metrics table"}>
          <table>
            <caption>
              {locale === "zh"
                ? "四个关键数字；每个都带日期与条件。"
                : "Four key numbers, each with its date and conditions."}
            </caption>
            <thead>
              <tr>
                <th scope="col">{locale === "zh" ? "场景" : "Scenario"}</th>
                <th scope="col">{locale === "zh" ? "值" : "Value"}</th>
                <th scope="col">{locale === "zh" ? "条件" : "Conditions"}</th>
                <th scope="col">{locale === "zh" ? "日期" : "Date"}</th>
              </tr>
            </thead>
            <tbody>
              {summaryRows.map((row) => (
                <tr key={row.id}>
                  <td>{row.label[locale]}</td>
                  <td className="num">{formatValue(row, locale)}</td>
                  <td>{row.conditions[locale]}</td>
                  <td className="num">{row.measuredAt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
        <p style={{ marginTop: 12 }}>
          <a href={withBasePath(PAGES.benchmarks[locale])}>
            {d.home.dataCta} →
          </a>
        </p>
      </Section>

      <Section title={d.home.limitationsTitle}>
        <Notice>
          <ul>
            {d.home.limitations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Notice>
      </Section>

      <Section title={d.home.faqTitle}>
        <div className="faq">
          {d.home.faqs.map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <div>{item.a}</div>
            </details>
          ))}
        </div>
      </Section>

      <Section title={d.home.codeTitle} lede={d.home.codeLede} id="code">
        <div className="grid grid--2">
          <CodeBlock
            code={CURL}
            label="curl"
            copyLabel={locale === "zh" ? "复制" : "Copy"}
            copiedLabel={locale === "zh" ? "已复制" : "Copied"}
            failedLabel={locale === "zh" ? "复制失败" : "Copy failed"}
          />
          <CodeBlock
            code={GO}
            label="Go"
            copyLabel={locale === "zh" ? "复制" : "Copy"}
            copiedLabel={locale === "zh" ? "已复制" : "Copied"}
            failedLabel={locale === "zh" ? "复制失败" : "Copy failed"}
          />
        </div>
        <div style={{ marginTop: 16 }}>
          <CodeBlock
            code={PY}
            label="Python"
            copyLabel={locale === "zh" ? "复制" : "Copy"}
            copiedLabel={locale === "zh" ? "已复制" : "Copied"}
            failedLabel={locale === "zh" ? "复制失败" : "Copy failed"}
          />
        </div>
      </Section>

      <Section tight>
        <div className="cta">
          <div>
            <h2 style={{ margin: 0, fontSize: 28, letterSpacing: "-0.02em" }}>
              {d.home.ctaTitle}
            </h2>
            <p style={{ color: "var(--muted)", marginTop: 10 }}>
              {d.home.ctaBody}
            </p>
          </div>
          <div className="hero__actions" style={{ marginTop: 0 }}>
            <ButtonLink href={`${PAGES.docs[locale]}#api`}>
              {d.home.ctaSecondary}
            </ButtonLink>
            <ButtonLink href={PAGES.security[locale]} variant="ghost">
              {DICT[locale].nav.security}
            </ButtonLink>
          </div>
        </div>
      </Section>
    </SceneLinkProvider>
  );
}
