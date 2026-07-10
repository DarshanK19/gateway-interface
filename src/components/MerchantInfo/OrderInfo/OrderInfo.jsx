import { useStepStore } from '../../../store/stepStore';
import { getSessionConfig } from '../../../config/sessionConfig';
import './OrderInfo.scss';

export default function OrderInfo() {
  const sessionData = useStepStore((state) => state.sessionData);
  const orderId = sessionData?.order_id || sessionData?.order_no || null;
  const bookingId = sessionData?.booking_id || sessionData?.reference_no || null;

  if (!orderId && !bookingId) return null;

  return (
    <div className="order-info">
      {/* <h3 className="order-info__title">Order Details</h3> */}
      <div className="order-info__grid">
        {orderId && (
          <div className="order-info__card">
            <p className="order-info__card-label">Order ID</p>
            <p className="order-info__card-value">{orderId}</p>
          </div>
        )}
        {bookingId && (
          <div className="order-info__card">
            <p className="order-info__card-label">Booking ID</p>
            <p className="order-info__card-value">{bookingId}</p>
          </div>
        )}
      </div>
    </div>
  );
}
