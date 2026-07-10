import { useLabels } from '../../hooks/useLabels';

const assetBaseUrl = import.meta.env.BASE_URL;

export default function CountryPickerModal({
  countries,
  type,
  search,
  selectedCountry,
  onSearchChange,
  onClose,
  onSelect,
}) {
  const { getLabel } = useLabels();

  if (!type) return null;

  const isCountryName = type === 'name';
  const getCountryName = (country) => country.name;

  const getCountryCode = (country) => country.dialCode || country.code;

  const filteredCountries = countries.filter((country) => {
    const searchValue = search.trim().toLowerCase();
    if (!searchValue) return true;

    const translatedName = getCountryName(country);
    const searchTarget = isCountryName ? translatedName : `${translatedName} ${country.code}`;

    return searchTarget.toLowerCase().includes(searchValue);
  });

  return (
    <div
      className={`modal country-modal active show${isCountryName ? ' country-name-modal search-modal-sc' : ''}`}
      id={isCountryName ? 'countryNameModal' : 'countryCodeModal'}
      role="dialog"
      aria-modal="true"
      aria-labelledby={isCountryName ? 'country-name-modal-title' : 'country-code-modal-title'}
      style={{ display: 'block' }}
      onClick={onClose}
    >
      <div className="modal-content" onClick={(event) => event.stopPropagation()}>
        <div className="modal-header" id={isCountryName ? 'country-name-modal-title' : 'country-code-modal-title'}>
          {isCountryName ? getLabel('select_country') || 'Select Country' : getLabel('select_country_code')}
          <button
            type="button"
            className={`close ${isCountryName ? 'countryNameModalClose' : 'countryCodeModalClose'}`}
            onClick={onClose}
          >
            &#x2715;
          </button>
        </div>
        <div className="modal-body">
          <div className="inner-content">
            <div className="container">
              <div className={`form-group${search ? ' active' : ''}`}>
                <input
                  type="text"
                  className="search-box form-control"
                  placeholder=" "
                  value={search}
                  onChange={(event) => onSearchChange(event.target.value)}
                />
                <label className="control-label">{getLabel('search_country')}</label>
              </div>

              <div className="country-list" id={isCountryName ? 'countryName' : 'countryList'}>
                {filteredCountries.map((country, index) => {
                  const isSelected = isCountryName
                    ? country.name === selectedCountry
                    : country.code === selectedCountry;
                  return (
                    <div
                      className={`country-item${isSelected ? ' active' : ''}`}
                      data-code={country.code}
                      data-flag={country.flag}
                      key={`${country.name}-${country.code}-${index}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => onSelect(country)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          onSelect(country);
                        }
                      }}
                    >
                      <img src={`${assetBaseUrl}${country.flag}`} alt={getCountryName(country)} />{' '}
                      {isCountryName ? getCountryName(country) : `(${getCountryCode(country)}) ${getCountryName(country)}`}
                    </div>
                  );
                })}
                {!filteredCountries.length && <div className="country-empty">{getLabel('no_countries_found')}</div>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
