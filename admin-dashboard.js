
import { loadTemplate, loadCSS, unloadCSS } from "@utils/loader.js";
import { renderTemplate } from "@utils/template.js";
import { service } from "@api/service.js";
import { smsErrorMsg, getSMSCount } from "@const/magfa.js";

// files path
const basePath = "/src/panels/admin/dashboard";
const htmlPath = `${basePath}/dashboard.html`;
const cssPath = `${basePath}/dashboard.css`;
const dashboardCSS = "/src/components/Dashboard/Dashboard.css";

export default function Dashboard() {
  let balanceFormatted = "";
  let balance = 0;
  let smsCount = 0;
  return {
    async render() {
      // get sms balance
      // try {
      //   const response = await service.sms.balance();
      //   if (response.status > 0) {
      //     balanceFormatted = smsErrorMsg(response.status);
      //   } else {
      //     balanceFormatted = response.balance.toLocaleString("fa-IR");
      //     balance = response.balance;
      //     smsCount = getSMSCount(balance);
      //   }
      // } catch (error) {
      //   console.error(error);
      // }

      const template = await loadTemplate(htmlPath);
      return renderTemplate(template, {
        // balance: balanceFormatted,
        balance: 0,
        smsCount,
      });
    },

    mount() {
      loadCSS(cssPath);
      loadCSS(dashboardCSS);
    },

    cleanup() {
      unloadCSS(cssPath);
      unloadCSS(dashboardCSS);
    },
  };
}
