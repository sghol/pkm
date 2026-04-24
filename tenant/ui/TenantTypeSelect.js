// features/tenant/components/TenantTypeSelect.js
import { TENANT_TYPES, getTenantTypeLabel } from "@utils/constants.js";

export function TenantTypeSelect() {
  return Object.values(TENANT_TYPES)
    .map((value) => {
      const label = getTenantTypeLabel(value);
      return `<option value="${value}">${label}</option>`;
    })
    .join("");
}
