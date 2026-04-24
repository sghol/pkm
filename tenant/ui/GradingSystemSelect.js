import { GRADING_SYSTEMS, getGradingSystemLabel } from "@utils/constants.js";

export function GradingSystemSelect() {
  return Object.values(GRADING_SYSTEMS)
    .map((value) => {
      const label = getGradingSystemLabel(value);
      return `<option value="${value}">${label}</option>`;
    })
    .join("");
}
