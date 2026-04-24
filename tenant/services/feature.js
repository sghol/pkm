// features/tenant/services/tenantService.js
import { api } from "@api/fetch.js";
import { endpoints } from "@api/endpoints.js";

export const featureService = {
    async get(id) {
        return await api.get(endpoints.features.get(id));
    },
    async list() {
        return await api.get(endpoints.features.list());
    },

}