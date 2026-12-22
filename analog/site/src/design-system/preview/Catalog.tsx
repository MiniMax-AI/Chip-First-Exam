import { useEffect, useState, type CSSProperties } from "react";
import Button from "antd/es/button";
import BgColorsOutlined from "@ant-design/icons/es/icons/BgColorsOutlined";
import FontSizeOutlined from "@ant-design/icons/es/icons/FontSizeOutlined";
import ColumnWidthOutlined from "@ant-design/icons/es/icons/ColumnWidthOutlined";
import BorderOutlined from "@ant-design/icons/es/icons/BorderOutlined";
import AppstoreOutlined from "@ant-design/icons/es/icons/AppstoreOutlined";
import FilterOutlined from "@ant-design/icons/es/icons/FilterOutlined";
import DownloadOutlined from "@ant-design/icons/es/icons/DownloadOutlined";
import TranslationOutlined from "@ant-design/icons/es/icons/TranslationOutlined";
import ArrowUpOutlined from "@ant-design/icons/es/icons/ArrowUpOutlined";
import brand from "./brand.svg";
import RefreshBrand from "../RefreshBrand";
import { LATEST_EDITION, leaderboardDataUrl } from "../../lib/editions";
import { useJson } from "../../lib/useData";
import type { Leaderboard } from "../../lib/types";
import { benchmarkStyle, type Foundations } from "../foundations";
import { Colors, Typography, Spacing } from "./Styles";
import { Buttons, Switches, Filters } from "./Controls";

const sections = [
  { id: "colors", cn: "颜色", en: "Colors", Icon: BgColorsOutlined },
  { id: "typography", cn: "字体", en: "Typography", Icon: FontSizeOutlined },
  { id: "spacing", cn: "间距与圆角", en: "Spacing & radius", Icon: ColumnWidthOutlined },
  { id: "buttons", cn: "按钮", en: "Buttons", Icon: BorderOutlined },
  { id: "tabs", cn: "标签页", en: "Tabs", Icon: AppstoreOutlined },
  { id: "filters", cn: "筛选器", en: "Filters", Icon: FilterOutlined },
];

function Navigation({ zh }: { zh: boolean }) {
  const [active, setActive] = useState("colors");
  useEffect(() => {
    const targets = sections.map(({ id }) => document.getElementById(id)!);
    function update() {
      const bottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const current = targets.filter((el) => el.getBoundingClientRect().top <= 145).at(-1);
      setActive(bottom ? "filters" : (current?.id ?? "colors"));
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  useEffect(() => {
    const item = document.querySelector<HTMLElement>(".directory [aria-current]");
    if (item && item.parentElement!.scrollWidth > item.parentElement!.clientWidth) {
      item.parentElement!.scrollLeft = item.offsetLeft - 16;
    }
  }, [active, zh]);
  return (
    <nav className="directory" aria-label={zh ? "规范目录" : "Contents"}>
      {sections.map(({ id, cn, en, Icon }, i) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={active === id ? "location" : undefined}
          data-group={
            i === 0
              ? zh
                ? "基础样式"
                : "Foundations"
              : i === 3
                ? zh
                  ? "交互组件"
                  : "Components"
                : undefined
          }
        >
          <Icon aria-hidden />
          {zh ? cn : en}
        </a>
      ))}
    </nav>
  );
}

function Signal() {
  return (
    <svg className="signal" viewBox="0 0 300 108" aria-hidden="true">
      <defs>
        <pattern id="grid" x="6" y="6" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" fill="#c7d5d9" />
        </pattern>
      </defs>
      <rect width="300" height="108" fill="url(#grid)" />
      <path d="M7 71H87V39H295" stroke="#9aabb9" fill="none" strokeDasharray="4 4" />
      <path
        d="M7 71H68C86 71 91 15 117 15S154 58 184 48 204 34 229 38 248 39 295 39"
        fill="none"
        stroke="#047857"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <g stroke="#047857" strokeWidth="2" fill="white">
        <circle cx="68" cy="71" r="4" />
        <circle cx="117" cy="15" r="4" />
        <circle cx="229" cy="38" r="4" />
      </g>
    </svg>
  );
}

export function Catalog({
  values,
  zh,
  toggleLanguage,
}: {
  values: Foundations;
  zh: boolean;
  toggleLanguage: () => void;
}) {
  const { data, error } = useJson<Leaderboard>(leaderboardDataUrl());
  // Initial hash navigation can precede both the font swap and the data examples.
  useEffect(() => {
    const hash = window.location.hash;
    if ((!data && !error) || !hash) return;
    let active = true;
    document.fonts.ready.then(() => {
      if (active && window.location.hash === hash) {
        document.getElementById(hash.slice(1))?.scrollIntoView();
      }
    });
    return () => { active = false; };
  }, [data, error]);

  const colors = Object.fromEntries(
    Object.entries(values.color).map(([key, value]) => [`--cfe-${key}`, value]),
  );
  const json = JSON.stringify(values, null, 2);
  const examples = [
    <Colors zh={zh} values={values} />,
    <Typography zh={zh} values={values} />,
    <Spacing zh={zh} values={values} />,
    <Buttons zh={zh} taskCount={data?.stats.tasks} />,
    <Switches zh={zh} data={data} />,
    data ? (
      <Filters zh={zh} entries={data.entries} />
    ) : (
      <p role="status">{error || (zh ? "正在读取模型数据…" : "Loading models…")}</p>
    ),
  ];
  return (
    <div className="catalog" style={{ ...benchmarkStyle, ...colors } as CSSProperties} id="top">
      <header className="bar">
        <div className="frame">
          <RefreshBrand zh={zh} className="brand">
            <img src={brand} alt="" width="28" height="28" />
            <span>Chip First Exam</span>
          </RefreshBrand>
          <span className="edition site-edition">Analog · {LATEST_EDITION.id}</span>
          <div className="actions">
            <Button
              type="text"
              icon={<TranslationOutlined />}
              onClick={toggleLanguage}
              aria-label={zh ? "Switch to English" : "切换至中文"}
            >
              {zh ? "EN" : "中文"}
            </Button>
            <Button
              type="primary"
              icon={<DownloadOutlined />}
              download="cfe-tokens.json"
              href={`data:application/json;charset=utf-8,${encodeURIComponent(json)}`}
            >
              {zh ? (
                "导出变量"
              ) : (
                <span>
                  Export<span className="export-detail"> tokens</span>
                </span>
              )}
            </Button>
          </div>
        </div>
      </header>
      <div className="frame layout">
        <Navigation zh={zh} />
        <main>
          <div className="intro">
            <div>
              <h1>Design System</h1>
              <p>
                {zh
                  ? "Chip First Exam 的基础样式与交互组件"
                  : "Foundations and interactive components for Chip First Exam"}
              </p>
            </div>
            <Signal />
          </div>
          {sections.map(({ id, cn, en }, i) => (
            <section key={id} id={id} aria-labelledby={id + "-title"}>
              <div className="section-title">
                <h2 id={id + "-title"}>{zh ? cn : en}</h2>
                {zh && <span>{en}</span>}
                <small>
                  {String(i + 1).padStart(2, "0")} / {String(sections.length).padStart(2, "0")}
                </small>
              </div>
              {examples[i]}
            </section>
          ))}
          <footer>
            <span>Chip First Exam · Analog {LATEST_EDITION.id}</span>
            <a href="#top">
              {zh ? "回到顶部" : "Back to top"} <ArrowUpOutlined />
            </a>
          </footer>
        </main>
      </div>
    </div>
  );
}
