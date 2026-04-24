// tenant/ui/PlanWithFeatures/PlanWithFeatures.js
import { loadCSS, unloadCSS } from "@utils/dom.js";
import { planService } from "../../services/plan.js";

const cssPath = "/src/features/tenant/ui/PlanCard/PlanCard.css";

export function PlanCard() {
  return {
    async render() {
      const response = await planService.list();
      const plans = response.plans;
      return buildHTML(plans);
    },

    mount() {
      loadCSS(cssPath);
      setupCardSelection();
    },

    cleanup() {
      unloadCSS(cssPath);
    },
  };
}

function buildHTML(plans) {
  if (plans.length === 0) {
    return `<p class="no-plans">No plans available.</p>`;
  }

  const cards = plans.map(buildPlanCard).join("");
  return `<div class="plan-list">${cards}</div>`;
}

function buildPlanCard(plan) {
  return `
    <div class="plan-card" data-plan-id="${plan.id}">
      <input
        type="radio"
        name="plan_id"
        value="${plan.id}"
        id="plan_${plan.id}"
        class="plan-radio"
      >
      <div class="plan-card-header">
        <span class="plan-title">${plan.title}</span>
        <span class="plan-price">${plan.price} ${plan.currency}</span>
      </div>
      <ul class="plan-features">
        ${buildFeatureList(plan.features)}
      </ul>
    </div>
  `;
}

function buildFeatureList(features) {
  if (features.length === 0) {
    return `<li class="no-features">No features listed.</li>`;
  }

  return features
    .map(
      (f) => `
        <li class="plan-feature-item">
          <span class="feature-name">${f.feature_name}</span>
          <span class="feature-title">${f.feature_title}</span>
        </li>
      `
    )
    .join("");
}

function setupCardSelection() {
  const cards = document.querySelectorAll(".plan-card");

  cards.forEach((card) => {
    card.addEventListener("click", () => {
      cards.forEach((c) => c.classList.remove("plan-card--selected"));
      card.classList.add("plan-card--selected");
      const radio = card.querySelector(".plan-radio");
      if (radio) {
        radio.checked = true;
        radio.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
  });
}
