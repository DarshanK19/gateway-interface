import OrderSummaryModal from './OrderSummaryModal/OrderSummaryModal';
import PaymentCancellationModal from './PaymentCancellationModal/PaymentCancellationModal';
import AdditionalInfoModal from './AdditionalInfoModal/AdditionalInfoModal';
import AppliedOfferSuccessModal from './AppliedOfferSuccessModal/AppliedOfferSuccessModal';
import OfferRemoveModal from './OfferRemoveModal/OfferRemoveModal';
import OfferNotApplicableModal from './OfferNotApplicableModal/OfferNotApplicableModal';
import ConfirmationModal from './ConfirmationModal/ConfirmationModal';
import { MODAL_TYPES } from './modalTypes';

export const modalRegistry = {
  [MODAL_TYPES.ORDER_SUMMARY]: OrderSummaryModal,
  [MODAL_TYPES.PAYMENT_CANCELLATION]: PaymentCancellationModal,
  [MODAL_TYPES.ADDITIONAL_INFO]: AdditionalInfoModal,
  [MODAL_TYPES.APPLIED_OFFER_SUCCESS]: AppliedOfferSuccessModal,
  [MODAL_TYPES.OFFER_REMOVE_MODAL]: OfferRemoveModal,
  [MODAL_TYPES.OFFER_NOT_APPLICABLE_MODAL]: OfferNotApplicableModal,
  [MODAL_TYPES.CONFIRMATION_MODAL]: ConfirmationModal,
};

