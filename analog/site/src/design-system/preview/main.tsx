import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import ConfigProvider from "antd/es/config-provider";
import theme from "antd/es/theme";
import enUS from "antd/es/locale/en_US";
import zhCN from "antd/es/locale/zh_CN";
import DesignProvider from "../DesignProvider";
import { controlTheme, foundations } from "../foundations";
import { Catalog } from "./Catalog";
import "./preview.css";

// The preview has its own locale. No writes to the product's saved language.
function Preview() {
  const [zh, setZh] = useState(true);
  const { token } = theme.useToken();
  const values = foundations(token);
  useEffect(() => {
    document.documentElement.lang = zh ? "zh-CN" : "en";
  }, [zh]);
  return (
    <ConfigProvider locale={zh ? zhCN : enUS} theme={controlTheme(values)}>
      <Catalog values={values} zh={zh} toggleLanguage={() => setZh(!zh)} />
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
