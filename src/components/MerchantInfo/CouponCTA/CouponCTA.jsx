import { useState } from 'react';
import { useStepStore } from '../../../store/stepStore';
import { getSessionConfig } from '../../../config/sessionConfig';
import Modal from '../../Modals/BaseModal/BaseModal';
import './CouponCTA.scss';

export default function CouponCTA() {
  const sessionData = useStepStore((state) => state.sessionData);
  const offers = sessionData?.offers || [];
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="coupon-cta">
      <button id="apply-coupon-btn" onClick={() => setIsModalOpen(true)} className="coupon-cta__btn">
        <div className="coupon-cta__btn-left">
          <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
          </svg>
          <span>{offers.length > 0 ? `${offers.length} offers available` : 'Have a coupon code?'}</span>
        </div>
        <svg id="apply-coupon-arrow" className="coupon-cta__btn-arrow" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>

      <Modal title="Apply Coupon" show={isModalOpen} onClose={() => setIsModalOpen(false)} scope="panel">
        <input type="text" placeholder="Enter coupon code" className="coupon-cta__modal-input" />
        <div className="coupon-cta__modal-actions">
          <button onClick={() => setIsModalOpen(false)} className="coupon-cta__modal-cancel">Cancel</button>
          <button onClick={() => { console.log('Applying coupon: DEMO'); setIsModalOpen(false); }} className="coupon-cta__modal-apply">Apply</button>
        </div>
      </Modal>
    </div>
  );
}
