export default function BillingAddressList({
  addresses,
  selectedAddressId,
  onSelectAddress,
  onEditAddress,
  onGstRequiredChange,
  onOpenGstModal,
  showGst = true,
}) {
  return (
    <div className="billing-info-sec">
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
                <strong className="address-contact address-contact-email">{address.email}</strong>
              </div>
              <address>
                <p>{address.address}</p>
                {showGst && (
                  <div className="checkbox save-card gst-checkbox">
                    <input
                      type="checkbox"
                      id={`billing-gst-${address.id}`}
                      className="gstRequireValues"
                      checked={Boolean(address.gstRequired)}
                      onChange={(event) => {
                        event.stopPropagation();
                        onSelectAddress(address.id);
                        onGstRequiredChange(event.target.checked, address.id);
                        if (event.target.checked) onOpenGstModal();
                      }}
                      onClick={(event) => event.stopPropagation()}
                    />
                    <label htmlFor={`billing-gst-${address.id}`} onClick={(event) => event.stopPropagation()}>
                      Require GST invoice for card payments
                      <span className="checkbox-before" />
                      <span className="tick-before" />
                      <span className="tick-after" />
                    </label>
                    <button
                      type="button"
                      className="primary-link view-edit-gst"
                      style={{ display: Boolean(address.gstRequired) ? 'inline-flex' : 'none' }}
                      onClick={(event) => {
                        event.stopPropagation();
                        onSelectAddress(address.id);
                        onOpenGstModal();
                      }}
                    >
                      View Edit
                    </button>
                  </div>
                )}
              </address>
            </div>
          );
        })}
      </div>
    </div>
  );
}
