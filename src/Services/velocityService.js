import axiosInstance from '../api/axiosInstance';

export const checkServiceability = async (payload) => {
  try {
    const requestData = {
      fromPincode: payload.fromPincode || payload.pickup_pincode || '641301',
      toPincode: payload.toPincode || payload.delivery_pincode || payload.pincode,
      paymentMode: payload.paymentMode || 'cod',
      shipmentType: payload.shipmentType || 'forward',
    };

    const response = await axiosInstance.post('/velocity/check-serviceability', requestData);
    return response.data;
  } catch (error) {
    console.error('Error checking serviceability via Velocity:', error);
    throw error;
  }
};

export const manifestForwardOrder = async (orderPayload) => {
  try {
    const response = await axiosInstance.post('/velocity/manifest-order', orderPayload);
    return response.data;
  } catch (error) {
    console.error('Error manifesting order with Velocity:', error);
    throw error;
  }
};

export const manifestOrderById = async (orderId) => {
  try {
    const response = await axiosInstance.post(`/velocity/manifest/${orderId}`);
    return response.data;
  } catch (error) {
    console.error('Error manifesting order by ID with Velocity:', error);
    throw error;
  }
};

export const trackByOrderNumber = async (orderNumber) => {
  try {
    const response = await axiosInstance.get(`/velocity/track-by-order/${orderNumber}`);
    return response.data;
  } catch (error) {
    console.error('Error fetching live tracking via Velocity:', error);
    throw error;
  }
};

export const trackGuestOrder = async (orderId, mobileNumber) => {
  try {
    const response = await axiosInstance.post('/velocity/track-order', {
      orderId,
      mobileNumber,
    });
    return response.data;
  } catch (error) {
    console.error('Error tracking guest order via Velocity:', error);
    throw error;
  }
};

export const trackByAwb = async (awbCode) => {
  try {
    const response = await axiosInstance.get(`/velocity/track/${awbCode}`);
    return response.data;
  } catch (error) {
    console.error('Error tracking AWB via Velocity:', error);
    throw error;
  }
};

export default {
  checkServiceability,
  manifestForwardOrder,
  manifestOrderById,
  trackByOrderNumber,
  trackGuestOrder,
  trackByAwb,
};
