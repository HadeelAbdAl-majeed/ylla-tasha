import api from "./api";

const endpoint = "/api/admin/users";

export const adminUsersService = {
  async list(params, signal) {
    const response = await api.get(endpoint, { params, signal });
    return response.data;
  },

  async show(id) {
    const response = await api.get(`${endpoint}/${id}`);
    return response.data.data;
  },

  async create(payload) {
    const response = await api.post(endpoint, payload);
    return response.data;
  },

  async update(id, payload) {
    const response = await api.put(`${endpoint}/${id}`, payload);
    return response.data;
  },

  async remove(id) {
    const response = await api.delete(`${endpoint}/${id}`);
    return response.data;
  },
};
