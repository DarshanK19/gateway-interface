import { useCheckoutStore } from '../../../context/CheckoutContext';
import { modalRegistry } from '../modalRegistry';

export default function ModalRoot() {
  const store = useCheckoutStore();
  const modal = store((state) => state.modal);
  const closeModal = store((state) => state.closeModal);

  if (!modal?.type) return null;

  const ModalComponent = modalRegistry[modal.type];
  if (!ModalComponent) return null;

  return <ModalComponent {...(modal.props || {})} show onClose={closeModal} />;
}
