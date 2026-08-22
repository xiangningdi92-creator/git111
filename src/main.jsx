import React, { lazy, StrictMode, Suspense, useEffect } from "react";
import { createRoot } from "react-dom/client";

const AvatarApp = lazy(() =>
  import("./avatar/AvatarApp").then((module) => ({
    default: module.AvatarApp,
  })),
);
const StudyApp = lazy(() =>
  import("./study/StudyApp").then((module) => ({
    default: module.StudyApp,
  })),
);

function App() {
  const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
  const routePath =
    basePath && basePath !== "/" && window.location.pathname.startsWith(basePath)
      ? window.location.pathname.slice(basePath.length) || "/"
      : window.location.pathname;
  const isBroadcast =
    new URLSearchParams(window.location.search).get("mode") === "broadcast";
  const isStudy =
    routePath === "/study" || routePath.startsWith("/study/");
  const showStudy = isStudy && !isBroadcast;

  useEffect(() => {
    document.title = showStudy ? "噜噜学习陪伴" : "LULU / Avatar Lab";
    document.documentElement.lang = showStudy ? "zh-CN" : "ru";
  }, [showStudy]);

  return (
    <Suspense fallback={<div className="route-loading">正在准备噜噜的房间...</div>}>
      {showStudy ? <StudyApp /> : <AvatarApp />}
    </Suspense>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
