// features/tenant/services/tenantService.js
import { api } from "@api/fetch.js";
import { endpoints } from "@api/endpoints.js";

export const tenantService = {
  async provision(data) {
    return await api.post(endpoints.tenants.provision(), data);

  },

  async list() {
    return await api.get(endpoints.tenants.list());
  },

  async get(id) {
    return await api.get(endpoints.tenants.get(id));
  }
};
