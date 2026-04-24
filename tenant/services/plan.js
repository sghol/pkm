import { api } from "@api/fetch.js";
import { endpoints } from "@api/endpoints.js";

export const planService = {
    async list() {
        return await api.get(endpoints.plans.list());
    },

}