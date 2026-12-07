import React, { useState, useEffect } from 'react';
import { FiCheck, FiTruck, FiPackage, FiHome, FiExternalLink } from 'react-icons/fi';
import axiosInstance from '../../api/axiosInstance';
import toast from 'react-hot-toast';
import './OrderTracking.css';

const OrderTracking = () => {
  const [orderId, setOrderId] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [loading, setLoading] = useState(false);
  const [shipmentDetails, setShipmentDetails] = useState(null);

  const [trackingData, setTrackingData] = useState({
    statusMessage: "Enter your order details above to track your package status.",
    steps: [
      { title: "ORDER PLACED", date: "PENDING", status: "pending" },
      { title: "ORDER CONFIRMED", date: "PENDING", status: "pending" },
      { title: "SHIPPED", date: "PENDING", status: "pending" },
      { title: "DELIVERED", date: "PENDING", status: "pending" }
    ]
  });

  const performTracking = async (searchOrderId, searchMobile) => {
    if (!searchOrderId?.trim() || !searchMobile?.trim()) {
      toast.error("Please enter both Order ID and Mobile Number.");
      return;
    }

    try {
      setLoading(true);
      const response = await axiosInstance.post('/velocity/track-order', {
        orderId: searchOrderId.trim(),
        mobileNumber: searchMobile.trim(),
      });

      if (response?.data?.success && response?.data?.data) {
        const shipment = response.data.data;
        setShipmentDetails(shipment);

        const rawStatus = String(shipment.status || "CONFIRMED").toUpperCase();
        const isDelivered = rawStatus === "DELIVERED";
        const isOutForDelivery = rawStatus === "OUT_FOR_DELIVERY";
        const isShipped =
          rawStatus === "SHIPPED" ||
          rawStatus === "IN_TRANSIT" ||
          rawStatus === "MANIFESTED" ||
          rawStatus === "PICKED_UP" ||
          isOutForDelivery ||
          isDelivered;

        const updatedSteps = [
          {
            title: "ORDER PLACED",
            date: shipment.createdAt ? new Date(shipment.createdAt).toLocaleString() : "COMPLETED",
            status: "completed",
          },
          {
            title: "ORDER CONFIRMED",
            date: "COMPLETED",
            status: "completed",
          },
          {
            title: "SHIPPED",
            date: shipment.awbCode
              ? `AWB: ${shipment.awbCode} (${shipment.courierName || "Velocity Express"})`
              : "PENDING",
            status: isDelivered ? "completed" : isShipped ? "current" : "pending",
          },
          {
            title: isOutForDelivery ? "OUT FOR DELIVERY" : "DELIVERED",
            date: isDelivered ? "DELIVERED SUCCESSFULLY" : isOutForDelivery ? "ON THE WAY" : "PENDING",
            status: isDelivered ? "completed" : isOutForDelivery ? "current" : "pending",
          },
        ];

        setTrackingData({
          statusMessage: `Status: ${rawStatus.replace(/_/g, " ")} | Courier: ${shipment.courierName || "Velocity Shipping Partner"}`,
          steps: updatedSteps,
        });
        toast.success("Order status retrieved successfully!");
      } else {
        toast.error("Order not found or details mismatch.");
      }
    } catch (error) {
      console.error("Tracking error:", error);
      toast.error(error?.response?.data?.message || "Failed to fetch order tracking details.");
    } finally {
      setLoading(false);
    }
  };

  const handleTrackOrder = (e) => {
    e.preventDefault();
    performTracking(orderId, mobileNumber);
  };

  // Support pre-filled parameters from URL query strings (e.g. from OrderConfirmation or notifications)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramOrderId = params.get('orderId');
    const paramPhone = params.get('phone');

    if (paramOrderId) {
      setOrderId(paramOrderId);
    }
    if (paramPhone) {
      setMobileNumber(paramPhone);
    }

    if (paramOrderId && paramPhone) {
      performTracking(paramOrderId, paramPhone);
    }
  }, []);

  return (
    <div className="order-tracking-container">
      {/* Header section / Breadcrumb notice */}
      <div className="tracking-header-top">
        <span className="order-updates-label">ORDER UPDATES</span>
        <h1 className="tracking-main-title">WHERE IS YOUR<br />ORDER?</h1>
        <p className="tracking-subtitle">
          Enter your order details to follow your delivery from our doorstep to yours.
        </p>
      </div>

      <div className="tracking-content-grid">
        {/* Left Form Card */}
        <div className="tracking-form-card">
          <form onSubmit={handleTrackOrder}>
            <div className="input-group">
              <label htmlFor="orderId">ORDER ID / NUMBER</label>
              <input
                type="text"
                id="orderId"
                placeholder="e.g. HZORD-..."
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                required
              />
            </div>

            <div className="input-group">
              <label htmlFor="mobileNumber">REGISTERED MOBILE NUMBER</label>
              <input
                type="text"
                id="mobileNumber"
                placeholder="10-digit mobile number"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="track-btn" disabled={loading}>
              {loading ? "TRACKING..." : "TRACK MY ORDER"} <span className="arrow-icon">→</span>
            </button>
          </form>

          <p className="form-footer-note">
            “You can find your Order ID in your order confirmation screen or notification message.”
          </p>

          {shipmentDetails && (
            <div style={{ marginTop: "20px", padding: "14px", background: "#FAF7EE", borderRadius: "8px", border: "1px solid #E5D7B7" }}>
              <h4 style={{ margin: "0 0 6px 0", fontSize: "14px", color: "#614C1D" }}>Shipment Information</h4>
              <p style={{ margin: "2px 0", fontSize: "13px", color: "#333" }}>
                <strong>Order:</strong> #{shipmentDetails.orderNumber}
              </p>
              {shipmentDetails.courierName && (
                <p style={{ margin: "2px 0", fontSize: "13px", color: "#333" }}>
                  <strong>Courier:</strong> {shipmentDetails.courierName}
                </p>
              )}
              {shipmentDetails.awbCode && (
                <p style={{ margin: "2px 0", fontSize: "13px", color: "#333" }}>
                  <strong>AWB Code:</strong> {shipmentDetails.awbCode}
                </p>
              )}
              {shipmentDetails.trackingUrl && (
                <a
                  href={shipmentDetails.trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{ display: "inline-flex", alignItems: "center", gap: "4px", marginTop: "8px", color: "#0284C7", fontSize: "13px", fontWeight: "600" }}
                >
                  Download Shipping Label <FiExternalLink size={13} />
                </a>
              )}
            </div>
          )}
        </div>

        {/* Right Timeline Card */}
        <div className="tracking-timeline-card">
          <div className="timeline-banner-quote">
            "{trackingData.statusMessage}"
          </div>

          <div className="timeline-list">
            {trackingData.steps.map((step, index) => (
              <div key={index} className={`timeline-item ${step.status}`}>
                <div className="timeline-icon-node">
                  {step.status === 'completed' ? (
                    <FiCheck className="icon-inner" />
                  ) : step.status === 'current' ? (
                    <FiTruck className="icon-inner truck" />
                  ) : index === 3 ? (
                    <FiPackage className="icon-inner muted" />
                  ) : (
                    <FiHome className="icon-inner muted" />
                  )}
                </div>
                <div className="timeline-details">
                  <h4 className="timeline-title">{step.title}</h4>
                  <span className="timeline-date">{step.date}</span>
                </div>
              </div>
            ))}
          </div>

          {shipmentDetails?.trackingHistory && shipmentDetails.trackingHistory.length > 0 && (
            <div style={{ marginTop: "24px", paddingTop: "16px", borderTop: "1px dashed #E5E7EB" }}>
              <h4 style={{ margin: "0 0 12px 0", fontSize: "14px", fontWeight: "600", color: "#1F2937" }}>
                Courier Journey Activities
              </h4>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {shipmentDetails.trackingHistory.map((act, i) => (
                  <div key={i} style={{ fontSize: "12px", background: "#F9FAFB", padding: "8px 12px", borderRadius: "6px" }}>
                    <div style={{ fontWeight: "600", color: "#111827" }}>{act.activity}</div>
                    <div style={{ color: "#6B7280", marginTop: "2px" }}>
                      {act.date} {act.location ? `• ${act.location}` : ""}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default OrderTracking;
