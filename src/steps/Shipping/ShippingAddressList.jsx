import { useLabels } from '../../hooks/useLabels';

export default function ShippingAddressList({
  addresses,
  selectedAddressId,
  onSelectAddress,
  onEditAddress,
}) {
  const { getLabel } = useLabels();
  return (
    <div className="address-info-sec">
      <div className="address-info-list">
        {addresses.map((address) => {
          const isSelected = selectedAddressId === address.id;

          return (
            <div
              key={address.id}
              className={`address-info${isSelected ? ' selected' : ''}`}
              role="button"
              tabIndex={0}
              onClick={() => onSelectAddress(address.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelectAddress(address.id);
                }
              }}
            >
              <div className="address-title">
                <button
                  type="button"
                  className="edit-btn"
                  onClick={(event) => {
                    event.stopPropagation();
                    onEditAddress(address);
                  }}
                  aria-label={`Edit ${address.name}`}
                >
                  <svg viewBox="0 0 512 512">
                    <use xlinkHref="#svg-edit" />
                  </svg>
                </button>
                <h5>{address.name}</h5>
                <strong className="address-contact">{address.phone}</strong>
              </div>
              <address>
                <p>{address.address}</p>
                <div className="checkbox">
                  <input
                    type="checkbox"
                    id={`shipping-address-${address.id}`}
                    checked={isSelected}
                    readOnly
                  />
                  <label htmlFor={`shipping-address-${address.id}`}>
                    {getLabel('deliver_to_this_address')}
                    <span className="checkbox-before" />
                    <span className="tick-before" />
                    <span className="tick-after" />
                  </label>
                </div>
              </address>
            </div>
          );
        })}
      </div>
    </div>
  );
}
