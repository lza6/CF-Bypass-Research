import { DICT, PAGES, type Locale } from "@/content/site";
import { withBasePath } from "@/lib/paths";
import { breadcrumb } from "@/lib/jsonld";
import JsonLd from "@/components/JsonLd";
import CodeBlock from "@/components/CodeBlock";
import { Section, TableWrap } from "@/components/ui";
import Related from "@/components/Related";

export default function Docs({ locale }: { locale: Locale }) {
  const d = DICT[locale];
  return (
    <>
      <JsonLd data={breadcrumb(locale, "docs")} />
      <Section titleAs="h1" title={d.docs.title} lede={d.docs.lede}>
        <CodeBlock
          code={d.docs.quickstart.join("\n")}
          label="PowerShell"
          copyLabel={locale === "zh" ? "复制" : "Copy"}
          copiedLabel={locale === "zh" ? "已复制" : "Copied"}
          failedLabel={locale === "zh" ? "复制失败" : "Copy failed"}
        />
      </Section>

      <Section title={d.docs.endpointsTitle} tight id="api">
        <TableWrap label={locale === "zh" ? "接口端点表" : "Endpoint table"}>
          <table>
            <thead>
              <tr>
                <th scope="col">{locale === "zh" ? "端点" : "Endpoint"}</th>
                <th scope="col">{locale === "zh" ? "说明" : "Description"}</th>
              </tr>
            </thead>
            <tbody>
              {d.docs.endpoints.map((endpoint) => (
                <tr key={endpoint.path}>
                  <td>
                    <code>{endpoint.path}</code>
                  </td>
                  <td>{endpoint.body}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
        <p style={{ marginTop: 12 }}>
          <a href={withBasePath(PAGES.benchmarks[locale])}>
            {locale === "zh"
              ? "各方法的实测延迟数据"
              : "Measured latency per method"}{" "}
            →
          </a>
        </p>
      </Section>

      <Section title={locale === "zh" ? "凭据复用" : "Clearance reuse"} tight>
        <p>
          {locale === "zh"
            ? "cf_clearance 复用：一次求解返回 cookie 与 user_agent；默认 25 分钟（--ttl 1500 秒上限）内用同一对回放，不启动浏览器。超过窗口后请求触发 403 自愈并重解一次。"
            : "Reusing cf_clearance: one solve returns the cookie and user_agent; the same pair replays for 25 minutes by default (--ttl 1500s cap) without starting a browser. After the window, a request triggers the 403 self-heal and re-solves once."}
        </p>
      </Section>

      <Section title={d.docs.linksTitle} tight>
        <ul>
          {d.docs.links.map((link) => (
            <li key={link.href}>
              <a href={link.href} target="_blank" rel="noopener noreferrer">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </Section>
      <Related locale={locale} page="docs" />
    </>
  );
}
