import { useCheckoutStore } from "../../../context/CheckoutContext";
import Modal from "../BaseModal/BaseModal";
import "./AdditionalInfoModal.scss";

const AdditionalInfoModal = ({ show, onClose }) => {
  const store = useCheckoutStore();
  const sessionData = store((state) => state.sessionData);

  const merchantParams = Object.entries(sessionData || {})
    .filter(
      ([key, value]) =>
        key.startsWith("merchantParam") && key !== "merchantParam1" && value,
    )
    .reduce((acc, [key, value]) => {
      const baseName = key.replace("merchantParam", "");
      if (!acc.some(([k]) => k.includes(baseName))) {
        acc.push([key, value]);
      }
      return acc;
    }, []);

  if (!show) return null;

  return (
    <Modal
      title="Additional Information"
      show={show}
      onClose={onClose}
      scope="panel"
      className="addition-info-modal"
    >
      <div className="inner-content">
        <div className="container">
          <div className="addition-info-parm">
            {merchantParams.length > 0 ? (
              merchantParams.map(([key, merchantParams]) => (
                <p key={key}>{merchantParams}</p>
              ))
            ) : (
              <p>No Additional Information available.</p>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
};

export default AdditionalInfoModal;
