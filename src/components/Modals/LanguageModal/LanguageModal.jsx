import React from 'react';
import Modal from '../BaseModal/BaseModal';
import supportedLanguagesMapping from '../../../Languages/supported_languages.json';
import './LanguageModal.scss';

export default function LanguageModal({ show, onClose, supportedLanguages, language, setLanguage }) {
  return (
    <Modal title="Select Language" show={show} onClose={onClose} scope="panel" className="language-detail-modal">
      <div className="language-sec">
        <ul>
          {supportedLanguages.map(({ languageCode, languageName }) => {
            return (
              <li
                key={languageCode}
                className={language?.toLowerCase() === languageCode?.toLowerCase() ? 'selected' : ''}
                onClick={() => { setLanguage(languageCode); onClose(); }}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { setLanguage(languageCode); onClose(); } }}
                role="button"
                tabIndex={0}
              >
                {supportedLanguagesMapping[languageName.toLowerCase()] || languageName}
              </li>
            );
          })}
        </ul>
      </div>
    </Modal>
  );
}
