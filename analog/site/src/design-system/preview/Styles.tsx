import { useState } from "react";
import CopyOutlined from "@ant-design/icons/es/icons/CopyOutlined";
import CheckOutlined from "@ant-design/icons/es/icons/CheckOutlined";
import type { Foundations } from "../foundations";

type Props = { values: Foundations; zh: boolean };
const palette = [
  ["ink", "正文"],
  ["muted", "辅助文字"],
  ["quiet", "次要信息"],
  ["line", "分隔线"],
  ["soft", "浅底"],
  ["surface", "画布"],
  ["primary", "主操作"],
  ["accent", "通过"],
  ["mint", "品牌波形"],
  ["focus", "焦点"],
  ["warning", "警告"],
  ["error", "错误"],
] as const;

export function Colors({ values, zh }: Props) {
  const [notice, setNotice] = useState("");
  const [copied, setCopied] = useState("");
  async function copy(key: string, hex: string) {
    try {
      await navigator.clipboard.writeText(hex);
      setCopied(key);
      setNotice(zh ? `已复制 ${hex}` : `Copied ${hex}`);
    } catch {
      setCopied("");
      setNotice(zh ? `请手动复制 ${hex}` : `Copy manually: ${hex}`);
    }
  }
  return (
    <>
      {[0, 6].map((start, i) => (
        <div className="palette" key={start}>
          <div className="sample-heading">
            <h3>{(zh ? ["界面色", "品牌与状态色"] : ["Interface", "Brand & feedback"])[i]}</h3>
            {!i && <span role="status">{notice || (zh ? "点击色块复制 HEX" : "Click to copy HEX")}</span>}
          </div>
          <div className="swatches">
            {palette.slice(start, start + 6).map(([key, label]) => {
              const hex = values.color[key].toUpperCase();
              return (
                <button
                  type="button"
                  key={key}
                  onClick={() => copy(key, hex)}
                  title={`color.${key} · ${hex}`}
                  aria-label={`${zh ? "复制" : "Copy"} ${zh ? label : key} ${hex}`}
                >
                  <span className="sample" style={{ background: hex }}>
                    {copied === key ? <CheckOutlined /> : <CopyOutlined />}
                  </span>
                  <b>{zh ? label : key}</b>
                  <code>{hex}</code>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </>
  );
}

export function Typography({ values, zh }: Props) {
  const rows = [
    ["display", "品牌标题", "Display", "Chip First Exam"],
    ["section", "模块标题", "Heading", zh ? "模型排行榜" : "Leaderboard"],
    [
      "body",
      "正文",
      "Body",
      zh
        ? "每个模型完成 50 道电路任务，每题独立运行 3 次。"
        : "Each model runs 50 circuit tasks, with three attempts per task.",
    ],
    ["control", "控件", "Control", zh ? "选择模型" : "Select models"],
    [
      "note",
      "辅助信息",
      "Caption",
      zh ? "每个点代表一个模型配置" : "Each point represents one model configuration.",
    ],
    ["number", "数据", "Data", "4,950   88.7%"],
    ["code", "等宽代码", "Code", "V(out) = 1.80 V"],
  ] as const;
  return (
    <div className="types">
      {rows.map(([key, cn, en, example]) => {
        const { family, size, line, weight, tracking } = values.typography[key];
        return (
          <div key={key}>
            <span>{zh ? cn : en}</span>
            <div
              className="specimen"
              style={{
                fontFamily:
                  key === "display"
                    ? "var(--font-display)"
                    : key === "code"
                      ? "var(--font-mono)"
                      : "var(--font-sans)",
                fontSize: `min(${size}px, 8.6vw)`,
                lineHeight: line / size,
                fontWeight: weight,
                letterSpacing: tracking + "em",
              }}
            >
              {example}
            </div>
            <div className="spec">
              <span>{family}</span>
              <code>
                {size}/{line} px · {weight}
              </code>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Spacing({ values, zh }: Props) {
  return (
    <>
      <div className="sample-heading">
        <h3>{zh ? "间距" : "Spacing"}</h3>
        <span>{zh ? "以 4 px 为基本单位" : "4 px base unit"}</span>
      </div>
      <div className="ruler">
        {values.space.map((s) => (
          <div key={s}>
            <i style={{ height: s }} />
            <code>{s}</code>
          </div>
        ))}
      </div>
      <div className="geometry">
        <div>
          <h3>{zh ? "圆角" : "Radius"}</h3>
          <div>
            {Object.entries(values.radius).map(([key, r]) => (
              <figure key={key}>
                <i style={{ borderRadius: r }} />
                <code>{r} px</code>
              </figure>
            ))}
          </div>
        </div>
        <div>
          <h3>{zh ? "控件高度" : "Control height"}</h3>
          <div>
            {Object.entries(values.height).map(([key, h]) => (
              <figure key={key}>
                <i
                  style={{ height: h, borderRadius: values.radius[key as keyof typeof values.radius] }}
                />
                <code>{h} px</code>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
