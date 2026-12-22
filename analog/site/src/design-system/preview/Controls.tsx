import { useMemo, useState } from "react";
import Button from "antd/es/button";
import Input from "antd/es/input";
import Pagination from "antd/es/pagination";
import Segmented from "antd/es/segmented";
import Select from "antd/es/select";
import Switch from "antd/es/switch";
import Tabs from "antd/es/tabs";
import Tooltip from "antd/es/tooltip";
import FileTextOutlined from "@ant-design/icons/es/icons/FileTextOutlined";
import GithubOutlined from "@ant-design/icons/es/icons/GithubOutlined";
import RedoOutlined from "@ant-design/icons/es/icons/RedoOutlined";
import SearchOutlined from "@ant-design/icons/es/icons/SearchOutlined";
import FilterOutlined from "@ant-design/icons/es/icons/FilterOutlined";
import LinkArrow from "../../components/LinkArrow";
import ModelFilter from "../../components/ModelFilter";
import { messages } from "../../lib/i18n";
import { pageHref } from "../../lib/pageLocation";
import { benchmarkControls as sizes } from "../foundations";
import { FilterChips } from "../FilterChips";
import {
  formatPassRate,
  isOpenWeightModel,
  vendorColor,
  vendorLogo,
  VENDOR_NAMES,
} from "../../lib/format";
import type { Leaderboard, LeaderboardEntry } from "../../lib/types";

type Size = "small" | "middle" | "large";

export function Buttons({ zh, taskCount }: { zh: boolean; taskCount?: number }) {
  const locale = zh ? "zh" : "en";
  const [size, setSize] = useState<Size>("middle");
  const [disabled, setDisabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const reset = () => {
    setSize("middle");
    setLoading(false);
    setDisabled(false);
  };
  const controls = [
    [zh ? "禁用" : "Disabled", disabled, setDisabled],
    [zh ? "加载中" : "Loading", loading, setLoading],
  ] as const;
  return (
    <>
      <nav className="example-nav" aria-label={zh ? "站点导航示例" : "Site navigation example"}>
        <a className="site-nav-link" href={pageHref("/", locale)} aria-current="page">{zh ? "概览" : "Overview"}</a>
        <a className="site-nav-link" href={pageHref("/tasks", locale)}>
          {zh ? "任务库" : "Tasks"} <b className="site-task-count">{taskCount}</b>
        </a>
        <a className="site-nav-link" href={pageHref("/changelog", locale)}>{zh ? "更新日志" : "Changelog"}</a>
        <a href="https://arxiv.org/abs/2609.33356" target="_blank" rel="noreferrer">arXiv <LinkArrow navigation /></a>
      </nav>
      <p className="caption">
        {zh ? "当前项下划线" : "Active underline"} {sizes.navIndicatorHeight}px · {zh ? "外链箭头 · 导航" : "External arrows · navigation"} {sizes.navigationArrow}px · {zh ? "按钮" : "buttons"} {sizes.buttonArrow}px
      </p>
      <div className="button-settings">
        <Segmented<Size>
          aria-label={zh ? "按钮尺寸" : "Button size"}
          value={size}
          onChange={setSize}
          options={[
            { value: "small", label: zh ? "小" : "Small" },
            { value: "middle", label: zh ? "中" : "Medium" },
            { value: "large", label: zh ? "大" : "Large" },
          ]}
        />
        {controls.map(([name, value, update]) => (
          <label key={name}>
            <Switch aria-label={name} size="small" checked={value} onChange={update} />
            {name}
          </label>
        ))}
        <Button type="text" onClick={reset} icon={<RedoOutlined />}>
          {zh ? "重置" : "Reset"}
        </Button>
      </div>
      <div className="button-demo preview-box">
        {(["primary", "filled", "default", "text", "icon"] as const).map((kind, i) => {
          const name = (
            zh
              ? ["主要按钮", "填充按钮", "描边按钮", "文字按钮", "图标按钮"]
              : ["Primary", "Filled", "Outlined", "Text", "Icon"]
          )[i];
          const example = kind === "icon" ? (zh ? "筛选器" : "Filters") : name;
          const link = [
            "https://arxiv.org/abs/2609.33356",
            "https://github.com/MiniMax-AI/Chip-First-Exam",
            "#tabs",
            "#colors",
            "#filters",
          ][i];
          const icon = [
            <FileTextOutlined />,
            <GithubOutlined />,
            undefined,
            undefined,
            <FilterOutlined />,
          ][i];
          const control = (
            <Button
              size={size}
              disabled={disabled}
              loading={loading}
              href={disabled || loading ? undefined : link}
              target={i < 2 ? "_blank" : undefined}
              rel={i < 2 ? "noreferrer" : undefined}
              type={kind === "primary" ? "primary" : kind === "text" ? "text" : undefined}
              color={kind === "filled" ? "default" : undefined}
              variant={kind === "filled" ? "filled" : undefined}
              aria-label={kind === "icon" ? example : undefined}
              icon={icon}
            >
              {
                [
                  zh ? "阅读论文" : "Read paper",
                  "GitHub",
                  zh ? "查看 Tab" : "View tabs",
                  zh ? "查看颜色" : "Colors",
                  null,
                ][i]
              }
              {i < 2 && <LinkArrow />}
            </Button>
          );
          return (
            <figure key={kind}>
              <div>{kind === "icon" ? <Tooltip title={example}>{control}</Tooltip> : control}</div>
              <figcaption>{name}</figcaption>
            </figure>
          );
        })}
      </div>
    </>
  );
}

export function Switches({ zh, data }: { zh: boolean; data: Leaderboard | null }) {
  const [axis, setAxis] = useState("metricRelease");
  const labels = messages[zh ? "zh" : "en"];
  const axes = ["metricRelease", "metricCost", "metricSteps", "metricLatency", "metricTokens"] as const;
  const [metric, setMetric] = useState("passAt1");
  const [group, setGroup] = useState("all");
  const entries = data?.entries ?? [];
  const open = entries.filter(isOpenWeightModel);
  const groups = [
    { key: "all", name: zh ? "全部模型" : "All models", short: zh ? "全部" : "All", items: entries },
    { key: "open", name: zh ? "开放权重" : "Open weight", short: zh ? "开放" : "Open", items: open },
    {
      key: "closed",
      name: zh ? "闭源" : "Closed",
      short: zh ? "闭源" : "Closed",
      items: entries.filter((e) => !isOpenWeightModel(e)),
    },
  ];
  const key = metric === "passAt1" ? "passAt1" : "specScore";
  return (
    <div className="preview-box switch-demo benchmark-compact">
      <div className="axis-example">
        <h3>{zh ? "图表横轴" : "Chart axis"}</h3>
        <Tabs
          className="metric-tabs"
          activeKey={axis}
          onChange={setAxis}
          animated={{ inkBar: true, tabPane: false }}
          items={axes.map((key) => ({ key, label: labels[key] }))}
        />
        <p className="caption">
          {zh ? "高度" : "Height"} {sizes.metricTabHeight}px · {zh ? "默认间距" : "Default gap"} {sizes.metricTabGap}px ·{" "}
          {zh ? "滑动下划线" : "Sliding underline"} {sizes.navIndicatorHeight}px
        </p>
      </div>
      <div className="sample-heading">
        <h3>{zh ? "分段选择" : "Segmented control"}</h3>
        <Segmented
          aria-label={zh ? "成绩指标" : "Metric"}
          value={metric}
          onChange={setMetric}
          options={[
            { value: "passAt1", label: "Pass@1" },
            { value: "specScore", label: "SpecScore" },
          ]}
        />
      </div>
      <Tabs
        activeKey={group}
        onChange={setGroup}
        animated={{ inkBar: true, tabPane: false }}
        items={groups.map(({ key: tab, name, short, items }) => ({
          key: tab,
          label: (
            <>
              <span className="tab-long">{name}</span>
              <span className="tab-short">{short}</span> <span className="tab-count">{items.length}</span>
            </>
          ),
          children: (
            <div className="bars">
              {[...items]
                .sort((a, b) => b[key] - a[key])
                .slice(0, 3)
                .map((e) => (
                  <div key={e.id}>
                    <span>{e.model}</span>
                    <div>
                      <i style={{ width: e[key] * 100 + "%", backgroundColor: vendorColor(e.vendor) }} />
                    </div>
                    <b>{formatPassRate(e[key])}</b>
                  </div>
                ))}
            </div>
          ),
        }))}
      />
      <p className="caption">
        {zh
          ? "示例取当前分组中所选指标最高的三个模型配置"
          : "Three highest scoring configurations for the selected group and metric"}
      </p>
    </div>
  );
}

const PAGE_SIZE = 5;
export function Filters({ zh, entries }: { zh: boolean; entries: LeaderboardEntry[] }) {
  const options = useMemo(
    () =>
      Array.from(new Set(entries.map((e) => e.vendor)))
        .map((value) => ({ value, label: VENDOR_NAMES[value] ?? value, color: vendorColor(value) }))
        .sort((a, b) => a.label.localeCompare(b.label, "en")),
    [entries],
  );
  const vendors = options.map((v) => v.value);
  const [selected, setSelected] = useState(vendors);
  const [models, setModels] = useState<Set<string> | null>(null);
  const [term, setTerm] = useState("");
  const [access, setAccess] = useState("all");
  const [page, setPage] = useState(1);
  const results = entries.filter(
    (e) =>
      (models === null || models.has(e.id)) &&
      selected.includes(e.vendor) &&
      (access === "all" || isOpenWeightModel(e) === (access === "open")) &&
      [e.model, VENDOR_NAMES[e.vendor], e.vendor]
        .join(" ")
        .toLowerCase()
        .includes(term.trim().toLowerCase()),
  );
  function choose(next: string[]) {
    setSelected(next);
    setPage(1);
  }
  function reset() {
    choose(vendors);
    setModels(null);
    setTerm("");
    setAccess("all");
  }
  return (
    <div className="filter-demo preview-box benchmark-compact">
      <div className="sample-heading model-example">
        <div>
          <h3>{zh ? "模型多选" : "Model picker"}</h3>
          <p className="caption">
            {zh ? "桌面端面板" : "Desktop panel"} {sizes.modelPanelWidth} × {sizes.modelPanelHeight}px · {zh ? "行高" : "row"} {sizes.modelRowHeight}px
          </p>
        </div>
        <ModelFilter
          entries={entries}
          labels={messages[zh ? "zh" : "en"]}
          selected={models}
          onChange={(next) => { setModels(next); setPage(1); }}
        />
      </div>
      <div className="search-row">
        <Input
          aria-label={zh ? "搜索模型或厂商" : "Search by model or vendor"}
          placeholder={zh ? "搜索模型或厂商" : "Search by model or vendor"}
          prefix={<SearchOutlined />}
          allowClear
          value={term}
          onChange={(e) => {
            setTerm(e.target.value);
            setPage(1);
          }}
        />
        <Select
          aria-label={zh ? "权重类型" : "Weight access"}
          value={access}
          onChange={(v) => {
            setAccess(v);
            setPage(1);
          }}
          options={[
            { value: "all", label: zh ? "全部权重类型" : "All weights" },
            { value: "open", label: zh ? "开放权重" : "Open weight" },
            { value: "closed", label: zh ? "闭源" : "Closed" },
          ]}
        />
        <Button icon={<RedoOutlined />} onClick={reset}>
          {zh ? "重置" : "Reset"}
        </Button>
      </div>
      <div className="sample-heading">
        <h3>{zh ? "模型厂商" : "Vendors"}</h3>
        <div>
          <Button
            size="small"
            type="text"
            disabled={selected.length === vendors.length}
            onClick={() => choose(vendors)}
          >
            {zh ? "全选" : "Select all"}
          </Button>
          <Button size="small" type="text" disabled={!selected.length} onClick={() => choose([])}>
            {zh ? "清空" : "Clear"}
          </Button>
        </div>
      </div>
      <FilterChips
        label={zh ? "模型厂商" : "Vendors"}
        options={options}
        selected={selected}
        onChange={choose}
      />
      <div className="results">
        <div className="result-heading">
          <strong aria-live="polite">
            {zh ? "模型配置" : "Models"} {results.length} / {entries.length}
          </strong>
          <span>Pass@1</span>
          <span>SpecScore</span>
        </div>
        {results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((entry) => (
          <div key={entry.id}>
            <span className="model">
              {vendorLogo(entry.vendor) && (
                <img width={16} height={16} src={vendorLogo(entry.vendor)!} alt="" />
              )}
              {entry.model} <small>{entry.effort}</small>
            </span>
            <span>{formatPassRate(entry.passAt1)}</span>
            <span>{formatPassRate(entry.specScore)}</span>
          </div>
        ))}
        {!results.length && (
          <p role="status">
            {zh ? "没有匹配的模型" : "No models match"}{" "}
            <Button type="link" onClick={reset}>
              {zh ? "重置筛选" : "Reset filters"}
            </Button>
          </p>
        )}
      </div>
      <Pagination
        aria-label={zh ? "模型分页" : "Model pages"}
        current={page}
        onChange={setPage}
        total={results.length}
        pageSize={PAGE_SIZE}
        showSizeChanger={false}
        hideOnSinglePage
        showLessItems
        size="small"
        align="end"
      />
    </div>
  );
}
