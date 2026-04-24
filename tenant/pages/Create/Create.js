// core imports
import { loadHTML, loadCSS, unloadCSS } from "@utils/dom.js";
import { renderData, renderComponent } from "@utils/template.js";

// tenant specific imports 
import { tenantService } from "../../services/tenant.js";
import { featureService } from "../../services/feature.js";

import { TenantTypeSelect } from "../../ui/TenantTypeSelect.js";
import { GradingSystemSelect } from "../../ui/GradingSystemSelect.js";

// tenant ui
import { PlanCard } from "../../ui/PlanCard/PlanCard.js";


// ui components import
import { toast } from "@ui/Toast/Toast.js";
import { Stepper } from "@ui/Stepper/Stepper.js";


// html and css files path
const basePath = "/src/features/tenant/pages/Create";
const htmlPath = `${basePath}/Create.html`;
const cssPath = `${basePath}/Create.css`;

const featureList = await featureService.list();
console.log(featureList);


export function Create() {
  let formElement = null;
  let currentStep = 1;
  let sections = [];
  const planCard = PlanCard();

  const stepper = Stepper(["اطلاعات شعبه", "مدیر شعبه", "امکانات"]);

  function showStep(step) {
    currentStep = step;

    sections.forEach((section, index) => {
      section.classList.toggle("hidden", index + 1 !== step);
    });

    stepper.setStep(step);

    const prevBtn = document.getElementById("prev-step");
    const nextBtn = document.getElementById("next-step");
    const submitBtn = document.getElementById("submit-btn");

    prevBtn.style.display = step === 1 ? "none" : "inline-block";

    if (step === sections.length) {
      nextBtn.style.display = "none";
      submitBtn.style.display = "inline-block";
    } else {
      nextBtn.style.display = "inline-block";
      submitBtn.style.display = "none";
    }
  }

  function nextStep() {
    if (currentStep < sections.length) {
      showStep(currentStep + 1);
    }
  }

  function prevStep() {
    if (currentStep > 1) {
      showStep(currentStep - 1);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();

    const formData = new FormData(formElement);

    const planID = parseInt(formData.get("plan_id"));
    if (!planID) {
      toast.error("لطفا یک پلن انتخاب کنید");
      return;
    }

    const payload = {
      tenant: {
        name: formData.get("tenantName"),
        type: formData.get("tenantType"),
        grading_type: formData.get("gradingSystem"),
      },
      user: {
        first_name: formData.get("firstName"),
        last_name: formData.get("lastName"),
        username: formData.get("username"),
        password: formData.get("password"),
        phone: formData.get("phone"),
      },
      plan_id: planID,
    };

    try {
      const result = await tenantService.provision(payload);
      formElement.reset();
      toast.success(`مرکز آموزشی با شماره ${result.subscription_id} موفقیت ایجاد شد`);
    } catch (error) {
      toast.error("متاسفانه خطایی رخ داد");
      console.error("Failed to provision tenant:", error);
    }
  }


  return {
    async render() {
      // load base template
      let template = await loadHTML(htmlPath);

      // render template component
      template = renderComponent(template, {
        stepper: await stepper.render(),
        planCards: await planCard.render(),
      });

      // render template data and return
      return renderData(template, {
        tenantTypes: TenantTypeSelect(),
        gradingSystem: GradingSystemSelect(),
      });
    },

    mount() {
      loadCSS(cssPath);
      formElement = document.getElementById("create-tenant-form");
      if (formElement) {
        formElement.addEventListener("submit", handleSubmit);
      }

      // Stepper 
      stepper.mount();
      sections = [
        document.getElementById("tenant"),
        document.getElementById("manager"),
        document.getElementById("plans"),
      ];
      document.getElementById("next-step").addEventListener("click", nextStep);
      document.getElementById("prev-step").addEventListener("click", prevStep);
      showStep(1);

      // Plan cards
      planCard.mount()



    },

    cleanup() {
      unloadCSS(cssPath);
      if (formElement) {
        formElement.removeEventListener("submit", handleSubmit);
      }
      stepper.cleanup();
    },
  };
}
