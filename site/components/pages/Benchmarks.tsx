import { DICT, PAGES, type Locale } from "@/content/site";
import { withBasePath } from "@/lib/paths";
import { BENCHMARKS, formatValue, sourceUrl } from "@/data/benchmarks";
import { breadcrumb } from "@/lib/jsonld";
import JsonLd from "@/components/JsonLd";
import BarChart from "@/components/BarChart";
import BenchTabsShell from "@/components/BenchTabsShell";
import Related from "@/components/Related";
import { Card, Notice, Section, TableWrap } from "@/components/ui";

export default function Benchmarks({ locale }: { locale: Locale }) {
  const d = DICT[locale];
  const byId = (id: string) => BENCHMARKS.find((b) => b.id === id);
  const latency = [
    byId("solve.cfsolve.same-site"),
    byId("solve.camoufox.same-site"),
    byId("turnstile.official"),
  ].filter((b): b is NonNullable<typeof b> => Boolean(b));
  const scale = [
    byId("tests.python"),
    byId("tests.go"),
    byId("findings.total"),
  ].filter((b): b is NonNullable<typeof b> => Boolean(b));
  const latencyValues = latency.map((b) => b.valueMax ?? b.value);
  const latencyMax = Math.max(1, ...latencyValues);
  const latencyItems = latency.map((b, index) => ({
    label: b.label[locale],
    display: formatValue(b, locale),
    // Linear magnitude against the slowest value: the two solvers land near
    // 0.94 and 1.0, turnstile near 0.31. A ratio scale made them ~3% stubs that
    // the autopass row owned (that row is no longer part of this series).
    weight: latencyValues[index] / latencyMax,
  }));
  const scaleValues = scale.map((b) => b.valueMax ?? b.value);
  const scaleMax = Math.max(1, ...scaleValues);
  const scaleItems = scale.map((b, index) => ({
    label: b.label[locale],
    display: formatValue(b, locale),
    // Log scale: mapping linearly to the max crushed 60 vs 54 into one 5% stub.
    weight:
      scaleMax > 1 ? Math.log10(scaleValues[index]) / Math.log10(scaleMax) : 1,
  }));
  const tabs = [
    {
      id: "latency",
      label: locale === "zh" ? "求解延迟" : "Solve latency",
      note:
        locale === "zh"
          ? "条长 = 耗时 ÷ 最慢值；条越短越快"
          : "Bar = time ÷ slowest value; shorter is faster",
      items: latencyItems,
    },
    {
      id: "scale",
      label: locale === "zh" ? "工程规模（对数）" : "Scale (log)",
      note:
        locale === "zh"
          ? "条长 = log10(值) ÷ log10(最大值)"
          : "Bar = log10(value) ÷ log10(max)",
      items: scaleItems,
    },
  ];

  return (
    <>
      <JsonLd data={breadcrumb(locale, "benchmarks")} />
      <Section titleAs="h1" title={d.benchmarks.title} lede={d.benchmarks.lede}>
        <div className="grid grid--2">
          <Card>
            <h3>{d.benchmarks.methodTitle}</h3>
            <ul
              style={{
                margin: 0,
                paddingLeft: 20,
                color: "var(--muted)",
                fontSize: 14.5,
              }}
            >
              {d.benchmarks.method.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </Card>
          <Card>
            <h3>{d.benchmarks.chartTitle}</h3>
            <BenchTabsShell
              tabs={tabs}
              title={
                locale === "zh"
                  ? "基准数据视图切换"
                  : "Benchmark data view switcher"
              }
              fallback={
                <BarChart
                  items={latencyItems.map((item) => ({
                    label: item.label,
                    value: item.weight,
                    display: item.display,
                  }))}
                  title={
                    locale === "zh" ? "求解延迟（秒）" : "Solve latency (seconds)"
                  }
                />
              }
            />
          </Card>
        </div>
      </Section>

      <Section title={d.benchmarks.tableTitle} tight>
        <TableWrap
          label={locale === "zh" ? "基准数据表" : "Benchmark data table"}
        >
          <table>
            <caption>
              {locale === "zh"
                ? "所有数字来自本机真实运行；日期与来源见列。单位与条件以表中为准。"
                : "All numbers come from real local runs; see the date and source columns. Units and conditions are in the table."}
            </caption>
            <thead>
              <tr>
                <th scope="col">{locale === "zh" ? "指标" : "Metric"}</th>
                <th scope="col">{locale === "zh" ? "值" : "Value"}</th>
                <th scope="col">{locale === "zh" ? "条件" : "Conditions"}</th>
                <th scope="col">{locale === "zh" ? "日期" : "Date"}</th>
                <th scope="col">{locale === "zh" ? "来源" : "Source"}</th>
              </tr>
            </thead>
            <tbody>
              {BENCHMARKS.map((b) => (
                <tr key={b.id}>
                  <td>{b.label[locale]}</td>
                  <td className="num">{formatValue(b, locale)}</td>
                  <td>{b.conditions[locale]}</td>
                  <td className="num">{b.measuredAt}</td>
                  <td>
                    <a
                      href={sourceUrl(b.source)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {b.source}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
        <p style={{ marginTop: 12 }}>
          <a href={withBasePath(PAGES.how[locale])}>
            {locale === "zh" ? "机制与局限说明" : "How it works and its limits"}{" "}
            →
          </a>
        </p>
      </Section>

      <Section title={d.benchmarks.limitationsTitle}>
        <Notice>
          <ul>
            {d.benchmarks.limitations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Notice>
      </Section>
      <Related locale={locale} page="benchmarks" />
    </>
  );
}
