import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
});

// Animals
export const listAnimals = () => api.get('/animals').then(r => r.data);
export const getAnimal = (id) => api.get(`/animals/${id}`).then(r => r.data);
export const createAnimal = (data) => api.post('/animals', data).then(r => r.data);
export const updateAnimal = (id, data) => api.put(`/animals/${id}`, data).then(r => r.data);
export const deleteAnimal = (id) => api.delete(`/animals/${id}`).then(r => r.data);

// Weights
export const listWeights = (animalId) => api.get(`/animals/${animalId}/weights`).then(r => r.data);
export const addWeight = (animalId, data) => api.post(`/animals/${animalId}/weights`, data).then(r => r.data);
export const updateWeight = (weightId, data) => api.put(`/weights/${weightId}`, data).then(r => r.data);
export const deleteWeight = (weightId) => api.delete(`/weights/${weightId}`).then(r => r.data);

// Vaccinations
export const listVaccinations = (animalId) => api.get(`/animals/${animalId}/vaccinations`).then(r => r.data);
export const addVaccination = (animalId, data) => api.post(`/animals/${animalId}/vaccinations`, data).then(r => r.data);
export const updateVaccination = (id, data) => api.put(`/vaccinations/${id}`, data).then(r => r.data);
export const deleteVaccination = (id) => api.delete(`/vaccinations/${id}`).then(r => r.data);

// Photos
export const listPhotos = (animalId) => api.get(`/animals/${animalId}/photos`).then(r => r.data);
export const uploadPhotos = (animalId, files) => {
  const form = new FormData();
  for (const f of files) form.append('photos', f);
  return api.post(`/animals/${animalId}/photos`, form, { headers: { 'Content-Type': 'multipart/form-data' } }).then(r => r.data);
};
export const setProfilePhoto = (photoId) => api.post(`/photos/${photoId}/profile`).then(r => r.data);
export const deletePhoto = (photoId) => api.delete(`/photos/${photoId}`).then(r => r.data);

export default api;
