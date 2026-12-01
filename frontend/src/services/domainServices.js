import api from './api';

export const catalogService = {
  getPublicCatalog: () => api.get('/catalog/catalog').then((r) => r.data),
  getModelsByBrand: (brandId) => api.get(`/catalog/${brandId}/models`).then((r) => r.data),
  getAdminCatalog: () => api.get('/catalog/admin/all').then((r) => r.data),
  createBrand: (data) => api.post('/catalog/brands', data).then((r) => r.data),
  updateBrand: (id, data) => api.put(`/catalog/brands/${id}`, data).then((r) => r.data),
  deleteBrand: (id) => api.delete(`/catalog/brands/${id}`).then((r) => r.data),
  createModel: (data) => api.post('/catalog/models', data).then((r) => r.data),
  updateModel: (id, data) => api.put(`/catalog/models/${id}`, data).then((r) => r.data),
  deleteModel: (id) => api.delete(`/catalog/models/${id}`).then((r) => r.data),
  createOption: (data) => api.post('/catalog/options', data).then((r) => r.data),
  updateOption: (id, data) => api.put(`/catalog/options/${id}`, data).then((r) => r.data),
  deleteOption: (id) => api.delete(`/catalog/options/${id}`).then((r) => r.data)
};

export const customerService = {
  getDashboard: () => api.get('/customer/dashboard').then((r) => r.data)
};

export const complaintService = {
  createComplaint: (formData) =>
    api.post('/complaints', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data),
  getMyComplaints: (params) => api.get('/complaints/my', { params }).then((r) => r.data),
  getComplaintById: (id) => api.get(`/complaints/${id}`).then((r) => r.data),
  getAllComplaintsAdmin: (params) => api.get('/complaints/admin/all', { params }).then((r) => r.data),
  decideComplaint: (id, data) => api.patch(`/complaints/${id}/decision`, data).then((r) => r.data),
  assignWorker: (id, data) => api.patch(`/complaints/${id}/assign`, data).then((r) => r.data)
};

export const adminService = {
  getOverview: () => api.get('/admin/overview').then((r) => r.data),
  getCustomers: (search = '') => api.get('/admin/customers', { params: { search } }).then((r) => r.data),
  getCustomerDetails: (id) => api.get(`/admin/customers/${id}`).then((r) => r.data),
  updateCustomer: (id, data) => api.put(`/admin/customers/${id}`, data).then((r) => r.data),
  getWorkers: (search = '') => api.get('/admin/workers', { params: { search } }).then((r) => r.data),
  createWorker: (data) => api.post('/admin/workers', data).then((r) => r.data),
  updateWorker: (id, data) => api.put(`/admin/workers/${id}`, data).then((r) => r.data)
};

export const workerService = {
  getDashboard: () => api.get('/worker/dashboard').then((r) => r.data),
  updateJobStatus: (id, data) => api.patch(`/worker/jobs/${id}/status`, data).then((r) => r.data)
};

export const billService = {
  listBills: (params) => api.get('/bills', { params }).then((r) => r.data),
  createBill: (data) => api.post('/bills', data).then((r) => r.data),
  updateBill: (id, data) => api.put(`/bills/${id}`, data).then((r) => r.data),
  approveOrReject: (id, data) => api.patch(`/bills/${id}/approval`, data).then((r) => r.data),
  downloadPDF: async (id, billNumber = 'invoice') => {
    const res = await api.get(`/bills/${id}/pdf`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `${billNumber}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
  listPayments: () => api.get('/bills/payments/list').then((r) => r.data),
  initiatePayment: (data) => api.post('/bills/payments', data).then((r) => r.data),
  verifyRazorpayPayment: (data) => api.post('/bills/payments/razorpay/verify', data).then((r) => r.data),
  confirmPayment: (id, data) => api.patch(`/bills/payments/${id}/confirm`, data).then((r) => r.data)
};

export const reviewService = {
  listReviews: () => api.get('/reviews').then((r) => r.data),
  createReview: (formData) =>
    api.post('/reviews', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data)
};

export const notificationService = {
  list: () => api.get('/notifications').then((r) => r.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch('/notifications/read-all').then((r) => r.data)
};
