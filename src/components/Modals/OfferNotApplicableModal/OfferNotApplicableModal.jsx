import { useCheckoutStore } from '../../../context/CheckoutContext';
import Modal from '../BaseModal/BaseModal';

const assetBaseUrl = import.meta.env.BASE_URL;
const resolveAssetUrl = (src) => {
  if (!src || typeof src !== 'string') return '';
  if (/^(https?:|data:|blob:)/.test(src)) return src;
  if (src.startsWith(assetBaseUrl)) return src;
  if (src.startsWith('/')) return `${assetBaseUrl}${src.slice(1)}`;
  return `${assetBaseUrl}${src}`;
};

export default function OfferNotApplicableModal() {
  const store = useCheckoutStore();
  const closeModal = store((state) => state.closeModal);
  const selectedPaymentMethod = store((state) => state.selectedPaymentMethod);

  const getPaymentTypeLabel = (method) => {
    switch (method) {
      case 'CARD': return 'card';
      case 'NET_BANKING': return 'bank';
      case 'UPI': return 'UPI ID';
      case 'WALLET': return 'wallet';
      case 'EMI': return 'EMI option';
      default: return 'payment option';
    }
  };

  const paymentType = getPaymentTypeLabel(selectedPaymentMethod);

  return (
    <Modal title="Offer Not Applicable" show onClose={closeModal} scope="panel" className="card-offer-not-applicable-modal">
      <div className="offer-not-available-main" style={{ textAlign: 'center', padding: '20px 0' }}>
        <span className="offer-not-icon" style={{ display: 'inline-block', marginBottom: '15px' }}>
          <img src={resolveAssetUrl('/images/coupons_anim_reversed.gif')} alt="Offer not applicable" style={{ maxWidth: '80px' }} />
        </span>
        <h4 style={{ fontSize: '16px', fontWeight: '600', marginBottom: '10px' }}>Selected offer is not applicable for this {paymentType}.</h4>
        <h6 style={{ fontSize: '13px', fontWeight: '400', color: '#303843', marginBottom: '22px' }}>You can proceed to pay without the offer or use another {paymentType}.</h6>
        <button type="button" className="btn btn-fill" onClick={closeModal} style={{ minWidth: '150px', fontSize: '16px', padding: '6px 15px', minHeight: '46px' }}>Okay</button>
      </div>
    </Modal>
  );
}
