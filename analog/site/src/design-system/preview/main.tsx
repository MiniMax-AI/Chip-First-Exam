import { StrictMode, useLayoutEffect, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import ConfigProvider from "antd/es/config-provider";
import theme from "antd/es/theme";
import enUS from "antd/es/locale/en_US";
import zhCN from "antd/es/locale/zh_CN";
import DesignProvider from "../DesignProvider";
import { controlTheme, foundations } from "../foundations";
import { Catalog } from "./Catalog";
import { queryLocale, replacePageLocale, subscribe } from "../../lib/pageLocation";
import "./preview.css";

// The preview has its own locale. No writes to the product's saved language.
function Preview() {
  const zh = useSyncExternalStore(subscribe, () => queryLocale(location.search) !== "en");
  const { token } = theme.useToken();
  const values = foundations(token);
  useLayoutEffect(() => {
    document.documentElement.lang = zh ? "zh-CN" : "en";
  }, [zh]);
  return (
    <ConfigProvider locale={zh ? zhCN : enUS} theme={controlTheme(values)}>
      <Catalog values={values} zh={zh} toggleLanguage={() => replacePageLocale(zh ? "en" : "zh")} />
    </ConfigProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DesignProvider>
      <Preview />
    </DesignProvider>
  </StrictMode>,
);
