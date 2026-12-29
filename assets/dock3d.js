(function () {
  "use strict";

  const stage = document.getElementById("dock3dStage");
  if (!stage) return;

  const statusEl = document.getElementById("dock3dStatus");
  const btnPocket = document.getElementById("dock3dPocket");
  const btnOverview = document.getElementById("dock3dOverview");
  const btnSurface = document.getElementById("dock3dSurface");
  const btnSpin = document.getElementById("dock3dSpin");
  const btnReset = document.getElementById("dock3dReset");

  let viewer = null;
  let surfaceAdded = false;
  let spinning = false;
  let mode = "pocket";

  function bgColor() {
    const dark = document.documentElement.getAttribute("data-theme") === "dark";
    return dark ? "#0f172a" : "#f8fafc";
  }

  function setStatus(msg) {
    if (!statusEl) return;
    statusEl.textContent = msg || "";
    statusEl.classList.toggle("hidden", !msg);
  }

  function applyView(nextMode) {
    if (!viewer) return;
    mode = nextMode;
    viewer.removeAllSurfaces();
    viewer.setStyle({}, { cartoon: { color: "spectrum", opacity: mode === "pocket" ? 0.78 : 0.95 } });
    // Highlight Erlotinib (AQ4) ligand
    viewer.setStyle({ resn: "AQ4" }, {
      stick: { radius: 0.24, colorscheme: "greenCarbon" },
      sphere: { scale: 0.26, colorscheme: "greenCarbon" }
    });

    if (mode === "pocket") {
      viewer.addStyle(
        { within: { distance: 4.5, sel: { resn: "AQ4" } }, not: { resn: "AQ4" } },
        { stick: { radius: 0.13, colorscheme: "Jmol" } }
      );
      if (surfaceAdded) {
        viewer.addSurface($3Dmol.SurfaceType.VDW, { opacity: 0.45, color: "#cbd5e1" },
          { within: { distance: 6.0, sel: { resn: "AQ4" } }, not: { resn: "AQ4" } });
      }
      viewer.zoomTo({ resn: "AQ4" }, 550);
      viewer.zoom(0.85, 350);
    } else {
      if (surfaceAdded) {
        viewer.addSurface($3Dmol.SurfaceType.VDW, { opacity: 0.35, color: "#cbd5e1" }, { not: { resn: "AQ4" } });
      }
      viewer.zoomTo({}, 550);
    }

    viewer.render();
    btnPocket && btnPocket.classList.toggle("active", mode === "pocket");
    btnOverview && btnOverview.classList.toggle("active", mode === "overview");
    btnSurface && btnSurface.classList.toggle("active", surfaceAdded);
  }

  function initViewer() {
    if (location.protocol === "file:") {
      setStatus("请通过网站打开此页以加载交互式结构。");
      return;
    }
    if (typeof window.$3Dmol === "undefined") {
      setStatus("3D 引擎加载失败，请刷新重试。");
      return;
    }
    setStatus("正在加载公开结构 EGFR (1M17) + Erlotinib…");
    try {
      viewer = window.$3Dmol.createViewer(stage, { backgroundColor: bgColor() });
    } catch {
      setStatus("当前浏览器无法启动 WebGL，请查看下方静态样图。");
      return;
    }

    fetch("assets/demo-egfr-1m17.pdb")
      .then((res) => {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.text();
      })
      .then((pdbText) => {
        viewer.addModel(pdbText, "pdb");
        applyView("pocket");
        setStatus("");
      })
      .catch(() => {
        setStatus("示例结构加载失败，请确认在本地服务或站点环境中打开。");
      });
  }

  btnPocket && btnPocket.addEventListener("click", () => applyView("pocket"));
  btnOverview && btnOverview.addEventListener("click", () => applyView("overview"));
  btnSurface && btnSurface.addEventListener("click", () => {
    surfaceAdded = !surfaceAdded;
    applyView(mode);
  });
  btnSpin && btnSpin.addEventListener("click", () => {
    if (!viewer) return;
    spinning = !spinning;
    viewer.spin(spinning ? "y" : false);
    btnSpin.classList.toggle("active", spinning);
  });
  btnReset && btnReset.addEventListener("click", () => {
    surfaceAdded = false;
    spinning = false;
    if (viewer) viewer.spin(false);
    btnSpin && btnSpin.classList.remove("active");
    applyView("pocket");
  });

  // Sync background with site theme toggle
  const obs = new MutationObserver(() => {
    if (viewer) {
      viewer.setBackgroundColor(bgColor());
      viewer.render();
    }
  });
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initViewer);
  } else {
    initViewer();
  }
})();
