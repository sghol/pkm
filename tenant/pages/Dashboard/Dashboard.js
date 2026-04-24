// core imports 
import { loadHTML, loadCSS, unloadCSS } from "@core/utils/dom.js";

// ui components

// html and css files path
const htmlPath = "/src/features/tenant/pages/Dashboard/Dashboard.html";
const cssPath = "/src/features/tenant/pages/Dashboard/Dashboard.css";

export function Dashboard() {
  return {
    async render() {
      return await loadHTML(htmlPath);
    },

    mount() {
      loadCSS(cssPath);
    },

    cleanup() {
      unloadCSS(cssPath);
    },
  };
}
