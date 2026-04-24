
// core imports
import { loadTemplate, loadCSS, unloadCSS } from "@utils/loader.js";
import { renderTemplate } from "@utils/template.js";
import { getTenantTypeLabel } from "@const/tenants.js";
import { getScoringSystemLabel } from "@const/scoring.js";

// import tenant services
import { tenantService } from "@services/tenant.js";

// tenant ui
import { TenantStatusOptions } from "./TenantStatusOptions.js";
// ui components
import { toast } from "@ui/Toast/Toast.js";

// html and css files path
const basePath = "/src/pages/tenant/Detail";
const htmlPath = `${basePath}/Detail.html`;
const cssPath = `${basePath}/Detail.css`;

// List all storded tenants
export function Detail(params) {
  const tenantId = params.id;
  return {
    async render() {
      const tenant = await tenantService.get(tenantId);
      const ftResp = await tenantService.getFeatures(tenantId);
      const features = ftResp.features;

      console.log(tenant);

      let template = await loadTemplate(htmlPath);
      template = renderTemplate(template, {
        name: tenant.name,
        type: getTenantTypeLabel(tenant.type),
        domain: tenant.domain ? tenant.domain : "تعیین نشده",
        slug: tenant.slug,
        scoringSystem: getScoringSystemLabel(tenant.scoring_system),
        statusOptions: TenantStatusOptions(tenant.status),
        created_at: tenant.created_at,
        updated_at: tenant.updated_at,
      });

      const rowTemplate = await loadTemplate(`${basePath}/TableRow.html`);
      let featuresRows = "";
      for (const f of features) {
        featuresRows += renderTemplate(rowTemplate, {
          name: f.title,
          enabled: f.enabled ? "فعال" : "غیرفعال",
          limit: f.limit,
        });
      }
      template = renderTemplate(template, { features: featuresRows });
      return template;
    },

    mount() {
      loadCSS(cssPath);

      const form = document.querySelector(".detail__form");
      const saveBtn = document.querySelector('[data-action="save"]');

      // Store original values
      const originalValues = new FormData(form);
      const original = {};
      for (const [key, value] of originalValues.entries()) {
        original[key] = value;
      }

      // Check for changes
      function checkChanges() {
        const current = new FormData(form);
        let hasChanges = false;

        for (const [key, value] of current.entries()) {
          if (original[key] !== value) {
            hasChanges = true;
            break;
          }
        }

        saveBtn.disabled = !hasChanges;
      }

      // Save changes
      async function saveChanges() {
        const current = new FormData(form);
        const changes = {};

        for (const [key, value] of current.entries()) {
          if (original[key] !== value) {
            changes[key] = value;
          }
        }

        if (Object.keys(changes).length === 0) return;

        try {
          console.log(changes);
          await tenantService.update(tenantId, changes);
          //
          // Update original values
          for (const [key, value] of Object.entries(changes)) {
            original[key] = value;
          }

          saveBtn.disabled = true;
          console.log("Tenant updated successfully");
          toast.success("مرکز با موفقیت به روزرسانی شد.");
        } catch (error) {
          console.error("Failed to update tenant:", error);
        }
      }

      // Listen to all inputs and selects
      form.addEventListener("input", checkChanges);
      form.addEventListener("change", checkChanges);
      // Save button click
      saveBtn.addEventListener("click", saveChanges);
    },

    cleanup() {
      unloadCSS(cssPath);
    },
  };
}
