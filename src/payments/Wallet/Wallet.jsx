import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { client } from "../../api/client";
import CheckoutHeader from "../../components/CheckoutHeader/CheckoutHeader";
import FooterAmount from "../../components/FooterAmount/FooterAmount";
import OffersPanel from "../../components/OffersPanel/OffersPanel";
// import countries from "../../data/countries.json";
import { useCheckoutStore } from "../../context/CheckoutContext";
import { useOffers } from "../../hooks/useOffers";
import { sessionConfig as baseSessionConfig } from "../../config/sessionConfig";
import {
  getCountryDisplay,
  sessionConfig,
} from "../../utils/sessionConfigHelpers";
import { formatAmount, getCurrencySymbol } from "../../utils/currencyFormatter";
import "../../steps/shared/steps.scss";
import "../shared/payments.scss";

const RESEND_SECONDS = 4;
const WALLET_IDS_REQUIRING_PROCEED = new Set([
  "OlaMoney",
  "ICICIPockets",
  "MoneyOnMobile",
  "PayCash",
  "MobileWallet",
  "VodafoneMPesa",
]);

const WALLET_IDS_REQUIRING_MOBILE_INPUT = new Set([
  "OlaMoney",
  "ICICIPockets",
  "MoneyOnMobile",
  "PayCash",
  "VodafoneMPesa",
]);

const WALLET_OTP_IMAGE_MAP = {
  Airtel: "/checkout/svg/wallet/airtel.svg",
  Paytm: "/checkout/svg/wallet/Paytm.svg",
  Mobikwik: "/checkout/svg/wallet/Mobikwik.svg",
  OlaMoney: "/checkout/svg/wallet/OlaMoney.svg",
  JioMoney: "/checkout/svg/wallet/JioMoney.svg",
  FreeCharge: "/checkout/svg/wallet/FreeCharge.svg",
  GoCard: "/checkout/svg/wallet/GoCard.svg",
  ICICIPockets: "/checkout/svg/wallet/ICICIPockets.svg",
  ItzCash: "/checkout/svg/wallet/ItzCash.svg",
  MoneyOnMobile: "/checkout/svg/wallet/MoneyOnMobile.svg",
  PayCash: "/checkout/svg/wallet/PayCash.svg",
  MobileWallet: "/checkout/svg/wallet/TheMobileWallet.svg",
  VodafoneMPesa: "/checkout/svg/wallet/VodafoneMPesa.svg",
  YESBank: "/checkout/svg/wallet/YESBank.svg",
};

export default function Wallet({ sessionId, onBack }) {
  const store = useCheckoutStore();
  const setSessionData = store((state) => state.setSessionData);
  const sessionData = store((state) => state.sessionData);
  const appliedOffer = store((state) => state.appliedOffer);
  const { availableOffers, availableCoupons } = useOffers();
  const hasOffers = (availableOffers && availableOffers.length > 0) || (availableCoupons && availableCoupons.length > 0);

  const walletConfigs =
    baseSessionConfig.wallets ?? sessionConfig.wallets ?? [];
  const defaultCountry = getCountryDisplay();
  const [selectedWallet, setSelectedWallet] = useState(
    walletConfigs[0]?.id || "",
  );
  const [mobileNumbers, setMobileNumbers] = useState({});
  const [otpDigits, setOtpDigits] = useState(["", "", "", ""]);
  const [error, setError] = useState("");
  const [showOTP, setShowOTP] = useState(false);
  const [redirectUrl, setRedirectUrl] = useState("");
  const [resendCountdown, setResendCountdown] = useState(RESEND_SECONDS);
  const [walletFlowStep, setWalletFlowStep] = useState("idle");
  const [responseStatus, setResponseStatus] = useState("processing");
  const [paymentResult, setPaymentResult] = useState("");
  const [externalWindowTimer, setExternalWindowTimer] = useState(null);
  const [externalWindowStage, setExternalWindowStage] = useState("loader");
  const [showFinalResponse, setShowFinalResponse] = useState(false);
  const countries = sessionData?.countryList || [];
  const defaultCountryOption =
    countries.find((country) => country.code === defaultCountry.dialCode) ??
    countries.find((country) => country.name === "India") ??
    countries[0];
  const [selectedCountry, setSelectedCountry] = useState(defaultCountryOption);
  const [isCountryModalOpen, setIsCountryModalOpen] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const filteredWalletCountries = countries.filter((country) => {
    const searchValue = countrySearch.trim().toLowerCase();
    if (!searchValue) return true;
    return `${country.name} ${country.code}`
      .toLowerCase()
      .includes(searchValue);
  });

  useEffect(() => {
    const openWalletCountryModal = (event) => {
      const countrySelector = event.target.closest(
        ".selectContainer, .country-code-select",
      );

      if (!countrySelector) {
        return;
      }

      console.log("[Wallet] country selector clicked:", countrySelector);
      event.preventDefault();
      event.stopPropagation();
      setIsCountryModalOpen(true);
    };

    document.addEventListener("click", openWalletCountryModal, true);
    document.addEventListener("pointerdown", openWalletCountryModal, true);
    return () => {
      document.removeEventListener("click", openWalletCountryModal, true);
      document.removeEventListener("pointerdown", openWalletCountryModal, true);
    };
  }, []);

  useEffect(() => {
    const existingModal = document.getElementById("wallet-country-modal-root");
    existingModal?.remove();

    if (!isCountryModalOpen) {
      return undefined;
    }

    const modal = document.createElement("div");
    modal.id = "wallet-country-modal-root";
    modal.className = "modal country-modal active show";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.style.display = "block";
    modal.style.position = "absolute";
    modal.style.inset = "0";
    modal.style.zIndex = "1400";
    modal.innerHTML = `
      <div class="modal-content">
        <div class="modal-header" id="wallet-country-code-modal-title">
          Select country code
          <button type="button" class="close countryCodeModalClose">&#x2715;</button>
        </div>
        <div class="modal-body">
          <div class="inner-content">
            <div class="container">
              <div class="form-group${countrySearch ? " active" : ""}">
                <input type="text" class="search-box form-control" placeholder=" " value="${countrySearch}" />
                <label class="control-label">Search country...</label>
              </div>
              <div class="country-list" id="countryList">
                ${filteredWalletCountries
                  .map(
                    (country) =>
                      `<div class="country-item${country.name === selectedCountry.name && country.code === selectedCountry.code ? " active" : ""}" data-code="${country.code}" data-name="${country.name}" data-flag="${country.flag}" role="button" tabindex="0"><img src="${country.flag}" alt="${country.name}" /> (${country.code}) ${country.name}</div>`,
                  )
                  .join("")}
                ${!filteredWalletCountries.length ? '<div class="country-empty">No countries found</div>' : ""}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    const closeModal = () => setIsCountryModalOpen(false);
    const content = modal.querySelector(".modal-content");
    const searchInput = modal.querySelector(".search-box");
    const closeButton = modal.querySelector(".countryCodeModalClose");

    modal.addEventListener("click", closeModal);
    content?.addEventListener("click", (event) => event.stopPropagation());
    closeButton?.addEventListener("click", closeModal);
    searchInput?.addEventListener("input", (event) =>
      setCountrySearch(event.target.value),
    );
    modal.querySelectorAll(".country-item").forEach((item) => {
      item.addEventListener("click", () => {
        const country = {
          name: item.getAttribute("data-name"),
          code: item.getAttribute("data-code"),
          flag: item.getAttribute("data-flag"),
        };
        setSelectedCountry(country);
        document
          .querySelectorAll(".wallet-sec .selected-flag")
          .forEach((flagElement) => {
            flagElement.setAttribute("src", country.flag);
            flagElement.setAttribute("alt", country.name);
          });
        document
          .querySelectorAll(".wallet-sec .selected-code")
          .forEach((codeElement) => {
            codeElement.textContent = country.code;
          });
        setCountrySearch("");
        setIsCountryModalOpen(false);
      });
    });

    const checkoutFrame =
      document.querySelector(".main-section") ||
      document.querySelector(".wrapper .content") ||
      document.querySelector("#root");
    checkoutFrame.appendChild(modal);

    return () => modal.remove();
  }, [
    isCountryModalOpen,
    countrySearch,
    filteredWalletCountries,
    selectedCountry,
  ]);
  const externalWalletWindowRef = useRef(null);

  const selectedConfig = walletConfigs.find(
    (wallet) => wallet.id === selectedWallet,
  );
  const currency = sessionData?.currency || sessionData?.order?.currency || "INR";
  const currencySymbol = getCurrencySymbol(currency);
  const formattedAmount =
    sessionData?.pricing?.total ?? sessionData?.amount ?? "";
  const otp = otpDigits.join("");
  const selectedRequiresProceed = selectedConfig
    ? (selectedConfig.requiresProceed ??
      WALLET_IDS_REQUIRING_PROCEED.has(selectedConfig.id))
    : false;
  const selectedRequiresMobileInput = selectedConfig
    ? (selectedConfig.requiresMobileInput ??
      WALLET_IDS_REQUIRING_MOBILE_INPUT.has(selectedConfig.id))
    : false;

  const mutation = useMutation({
    mutationFn: (payload) =>
      client.post(`/session/${sessionId}/pay/wallet`, payload),
    onSuccess: (data) => {
      setSessionData(data);
      if (data.state === "OTP_VERIFICATION") {
        setShowOTP(true);
        return;
      }
      setRedirectUrl(data.redirect_url || "");
    },
    onError: (e) => setError(e.message),
  });

  const otpMutation = useMutation({
    mutationFn: (payload) =>
      client.post(`/session/${sessionId}/verify-payment-otp`, payload),
    onSuccess: (data) => {
      setSessionData(data);
      setShowOTP(false);
    },
    onError: (e) => setError(e.message),
  });

  useEffect(() => {
    if (!showOTP) return undefined;
    if (resendCountdown <= 0) return undefined;

    const interval = setInterval(() => {
      setResendCountdown((current) => {
        if (current <= 1) {
          clearInterval(interval);
          return 0;
        }
        return current - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [showOTP, resendCountdown]);

  useEffect(
    () => () => {
      if (externalWindowTimer) clearTimeout(externalWindowTimer);
    },
    [externalWindowTimer],
  );

  useEffect(() => {
    const handleWalletWindowMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type !== "wallet-payment-status") return;

      handleExternalPaymentStatus(event.data.status);
    };

    window.addEventListener("message", handleWalletWindowMessage);
    return () =>
      window.removeEventListener("message", handleWalletWindowMessage);
  }, []);

  const handleWalletChange = (walletId) => {
    setSelectedWallet(walletId);
    setError("");
  };

  const handleProceedToOtp = () => {
    setError("");
    if (selectedRequiresMobileInput && !mobileNumbers[selectedWallet]?.trim()) {
      setError("Please enter mobile number registered with wallet");
      return;
    }
    setOtpDigits(["", "", "", ""]);
    setResendCountdown(RESEND_SECONDS);
    setShowOTP(true);
  };

  const handlePayNow = () => {
    setError("");
    if (selectedRequiresMobileInput && !mobileNumbers[selectedWallet]?.trim()) {
      setError("Please enter mobile number registered with wallet");
      return;
    }

    if (externalWindowTimer) clearTimeout(externalWindowTimer);
    setWalletFlowStep("confirming");
    setResponseStatus("processing");
    setShowFinalResponse(false);
    setShowFinalResponse(false);
    setShowFinalResponse(false);
    setExternalWindowStage("loader");
    setPaymentResult("");
    openExternalWalletWindow();
  };

  const handleVerifyOtp = () => {
    if (!otp.trim()) {
      setError("Please enter the OTP");
      return;
    }
    if (externalWindowTimer) clearTimeout(externalWindowTimer);
    setWalletFlowStep("confirming");
    setResponseStatus("processing");
    setExternalWindowStage("loader");
    setPaymentResult("");
    openExternalWalletWindow();
  };

  const openExternalWalletWindow = () => {
    const externalWidth = 726;
    const externalHeight = 654;
    const left = (window.screen.width - externalWidth) / 2;
    const top = (window.screen.height - externalHeight) / 2;
    const amountText =
      formattedAmount ||
      `${sessionConfig.order.currencySymbol} ${sessionConfig.order.amount}`;
    const merchantName = sessionConfig.merchant?.name || "Merchant";
    const walletIcon = "/checkout/svg/wallet/paytm.svg";

    const externalWindow = window.open(
      "",
      "walletExternalPayment",
      `width=${externalWidth},height=${externalHeight},left=${left},top=${top},status=no,resizable=yes,toolbar=no,menubar=no,scrollbars=yes,location=no,directories=no`,
    );

    if (!externalWindow) return;

    externalWalletWindowRef.current = externalWindow;
    externalWindow.document.open();
    externalWindow.document.write(`
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>Wallet Payment Confirmation</title>
          <style>
            body { margin: 0; font-family: "Open Sans", Arial, sans-serif; background: #fff; color: #101010; }
            .button-show { margin: 10px; display: none; }
            .button-show button { padding: 10px; border: 0; border-radius: 5px; color: #fff; text-transform: uppercase; margin: 0 5px 8px 0; cursor: pointer; }
            .payment-banks-popup-container { display: block; min-height: 100vh; }
            .payment-banks-popup { padding: 18px; }
            .response-popup-header { display: flex; justify-content: space-between; gap: 16px; padding-bottom: 18px; border-bottom: 1px solid #dcdfe4; }
            .brand-section { display: flex; gap: 12px; align-items: center; }
            .brand-logo img { width: 44px; height: 44px; object-fit: contain; }
            .brand-logo span { display: block; margin-top: 4px; font-size: 10px; color: #787878; text-align: center; }
            .brand-name { max-width: 380px; font-size: 13px; line-height: 18px; font-weight: 600; }
            .response-paying { text-align: right; font-size: 14px; font-weight: 700; }
            .pay-heading { display: block; font-size: 12px; font-weight: 400; color: #787878; }
            .bank-loader-page { min-height: 410px; display: flex; align-items: center; justify-content: center; text-align: center; }
            .progress-icons { position: relative; width: 96px; height: 96px; margin: 0 auto 18px; display: flex; align-items: center; justify-content: center; }
            .progress-circle { position: absolute; inset: 0; border-radius: 50%; background: conic-gradient(#0b68ff var(--progress), #e7ecf5 0deg); transition: background 60ms linear; }
            .progress-circle-inner { position: absolute; inset: 8px; border-radius: 50%; background: #fff; }
            .upi-mobile-icon { position: relative; z-index: 1; width: 34px; height: 34px; object-fit: contain; }
            h4 { margin: 0 0 6px; font-size: 18px; font-weight: 600; }
            p { margin: 0; font-size: 13px; color: #787878; }
          </style>
        </head>
        <body class="response-body">
          <div class="button-show">
            <button style="background-color: green" type="button" onclick="sendStatus('success')">if Successful Payment</button>
            <button style="background-color: green" type="button" onclick="sendStatus('mandate_success')">if Mandate Registered Successfully!</button>
            <button style="background-color: red" type="button" onclick="sendStatus('failure')">if unsuccessful Payment</button>
            <button style="background-color: orange" type="button" onclick="sendStatus('awaited')">if awaited Payment</button>
            <button style="background-color: red" type="button" onclick="sendStatus('decline')">if Declined Payment</button>
            <button style="background-color: blue" type="button" onclick="sendStatus('retry')">Retry</button>
          </div>
          <div class="payment-banks-popup-container">
            <div class="payment-banks-popup">
              <span class="payment-bg"></span>
              <div class="response-popup-header">
                <div class="brand-section">
                  <div class="brand-logo">
                    <img src="/checkout/images/make-my-trip-logo.png" alt="Merchant logo" />
                    <span>ESC</span>
                  </div>
                  <div class="brand-name paymenttext-color"><span>${merchantName}</span></div>
                </div>
                <div class="response-paying">
                  <span class="pay-heading">Paying</span>
                  <span>${amountText}</span>
                </div>
              </div>
              <div class="bank-loader-page">
                <div class="response-body">
                  <div class="payment-details-data">
                    <div class="progress-icons">
                      <div class="progress-circle" id="progressCircle" style="--progress: 0deg"></div>
                      <img src="${walletIcon}" alt="" class="upi-mobile-icon" />
                      <div class="progress-circle-inner"></div>
                    </div>
                    <h4>Redirecting to Wallet Page</h4>
                    <p>Please wait while we process your request</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <script>
            const progressCircle = document.getElementById('progressCircle');
            const paymentBankPopup = document.querySelector('.payment-banks-popup-container');
            const actionScreen = document.querySelector('.button-show');
            let progress = 0;

            function updateProgress() {
              progress += 1;
              if (progress <= 100) {
                progressCircle.style.setProperty('--progress', ((progress / 100) * 360) + 'deg');
                if (progress === 100) {
                  actionScreen.style.display = 'block';
                  paymentBankPopup.style.display = 'none';
                  return;
                }
                setTimeout(updateProgress, 30);
              }
            }

                    function sendStatus(status) {
                        try { window.opener && window.opener.localStorage.setItem('wallet-payment-status', status); } catch (error) {}
                        try {
                            if (window.opener && status === 'success' && typeof window.opener.success_payment === 'function') window.opener.success_payment();
                            else if (window.opener && status === 'failure' && typeof window.opener.fail_payment === 'function') window.opener.fail_payment();
                            else if (window.opener && status === 'awaited' && typeof window.opener.awaited_payment === 'function') window.opener.awaited_payment();
                            else if (window.opener && status === 'decline' && typeof window.opener.decline_payment === 'function') window.opener.decline_payment();
                            else if (window.opener && status === 'mandate_success' && typeof window.opener.mandate_success_payment === 'function') window.opener.mandate_success_payment();
                            else if (window.opener && status === 'retry' && typeof window.opener.retry_payment === 'function') window.opener.retry_payment();
                        } catch (error) {}
              window.opener?.postMessage({ type: 'wallet-payment-status', status }, window.location.origin);
              window.close();
            }

            updateProgress();
          </script>
        </body>
      </html>
    `);
    externalWindow.document.close();
  };

  const handleOtpDigitChange = (index, value) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    setOtpDigits((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });

    if (digit && index < 3) {
      const nextInput = document.querySelector(
        `input[data-otp-index="${index + 1}"]`,
      );
      nextInput?.focus();
    }
  };

  const handleOtpKeyDown = (index, event) => {
    if (event.key === "Backspace" && !otpDigits[index] && index > 0) {
      const prevInput = document.querySelector(
        `input[data-otp-index="${index - 1}"]`,
      );
      prevInput?.focus();
    }
  };

  const handleExternalPaymentStatus = (status) => {
    console.log("[Wallet] external payment status received:", status);
    if (externalWindowTimer) clearTimeout(externalWindowTimer);
    externalWalletWindowRef.current?.close();
    externalWalletWindowRef.current = null;
    setShowFinalResponse(false);
    setResponseStatus(status);
    setPaymentResult(status);
    setShowFinalResponse(true);
    setWalletFlowStep("status-loader");
    setShowFinalResponse(true);
  };

  const closePaymentResult = () => {
    setWalletFlowStep("idle");
    setResponseStatus("processing");
    setPaymentResult("");
    if (paymentResult === "success" || paymentResult === "mandate_success") {
      onBack?.();
    }
  };

  const amountText = `${sessionConfig.order.currencySymbol}${sessionConfig.order.amount}`;
  const responseDetails = {
    amount: sessionConfig.order.amount,
    orderId: "MMTpay_IIgq8hVeek12785",
    reference: "CCAV56987120340",
    date: "25.02.2019 17.09",
  };

  const renderClose = () => (
    <button
      type="button"
      className="close card-main-close"
      onClick={closePaymentResult}
      aria-label="Close"
    >
      ×
    </button>
  );

  const renderStandardRows = ({ splitColumns = false } = {}) => (
    <table border="0" align="center">
      <tbody>
        <tr>
          <td className={splitColumns ? "" : undefined}>
            Amount
            <strong>
              <small className="rupees-text">
                {sessionConfig.order.currencySymbol}
              </small>
              {responseDetails.amount}
            </strong>
          </td>
        </tr>
        <tr>
          <td>
            Order #<strong>{responseDetails.orderId}</strong>
          </td>
        </tr>
        <tr>
          <td>
            CCAvenue Reference #<strong>{responseDetails.reference}</strong>
          </td>
        </tr>
        <tr>
          <td className="no-border">
            Date
            <strong>{responseDetails.date}</strong>
          </td>
        </tr>
      </tbody>
    </table>
  );

  const renderRetryBlock = () => (
    <div className="retry-payments-container payment-border-color">
      <strong>Retry payment of {amountText} with</strong>
      <div className="retry-btn-list">
        <button
          type="button"
          className="btn btn-fill retry-payment"
          onClick={handlePayNow}
        >
          Same Option
        </button>
        <button
          type="button"
          className="btn btn-fill retry-payment-onther"
          onClick={closePaymentResult}
        >
          Another Option
        </button>
      </div>
      <div className="primary-bg" />
    </div>
  );

  const renderGoBack = () => (
    <div className="go-back">
      Go back to{" "}
      <button
        type="button"
        className="primary-link response-go-back"
        onClick={closePaymentResult}
      >
        www.seasonsindia.com
      </button>
    </div>
  );

  const renderResponsePopup = (status) => {
    const normalizedStatus = status === "otp_success" ? "success" : status;

    if (normalizedStatus === "mandate_success") {
      return (
        <div className="thanks-popup-container success-payment-popup maindate-popup active">
          <div className="thanks-popup-content">
            <div className="thanks-popup">
              <div className="popup-header popup-default">
                {renderClose()}
                <h2>
                  <img
                    src="/checkout/images/mandate_registered_successfully.gif"
                    alt=""
                    className="animation-show"
                  />
                  <img
                    src="/checkout/images/payment_successful_green.png"
                    alt=""
                    className="animation-hide"
                  />
                </h2>
                <h5>Mandate Registered Successfully!</h5>
                <p>You will be redirected in 5 seconds</p>
              </div>
              <div className="popup-body">
                <div className="popup-info">
                  <table border="0" align="center">
                    <tbody>
                      <tr>
                        <td colSpan="2">
                          Mandate amount
                          <strong>
                            <small className="rupees-text">
                              {sessionConfig.order.currencySymbol}
                            </small>
                            {responseDetails.amount}
                          </strong>
                        </td>
                      </tr>
                      <tr>
                        <td colSpan="2">
                          Order #<strong>{responseDetails.orderId}</strong>
                        </td>
                      </tr>
                      <tr>
                        <td colSpan="2">
                          CCAvenue Reference #
                          <strong>{responseDetails.reference}</strong>
                        </td>
                      </tr>
                      <tr>
                        <td className="border-right">
                          Mandate Creation Date
                          <strong>{responseDetails.date}</strong>
                        </td>
                        <td>
                          Mandate Type
                          <strong>Fixed</strong>
                        </td>
                      </tr>
                      <tr>
                        <td className="border-right">
                          Start Date
                          <strong>25.02.2019</strong>
                        </td>
                        <td>
                          End Date
                          <strong>26.02.2019</strong>
                        </td>
                      </tr>
                      <tr>
                        <td className="border-right no-border">
                          SI Reference No.
                          <strong>Transaction_123456</strong>
                        </td>
                        <td className="no-border">
                          UMRN No.
                          <strong>SBIN00000044749887</strong>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                {renderGoBack()}
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (normalizedStatus === "success") {
      return (
        <div className="thanks-popup-container success-payment-popup success-popup active">
          <div className="thanks-popup-content">
            <div className="pay-popup">
              <div className="thanks-popup">
                <div className="popup-header popup-default">
                  {renderClose()}
                  <h2>
                    <img
                      src="/checkout/images/mandate_registered_successfully.gif"
                      alt=""
                      className="animation-show"
                    />
                    <img
                      src="/checkout/images/payment_successful_green.png"
                      alt=""
                      className="animation-hide"
                    />
                  </h2>
                  <h5>Payment Successful!</h5>
                  <p>You will be redirected in 5 seconds</p>
                </div>
                <div className="popup-body">
                  <div className="popup-info">{renderStandardRows()}</div>
                  {renderGoBack()}
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (normalizedStatus === "awaited") {
      return (
        <div className="thanks-popup-container awaited-payment-popup active">
          <div className="thanks-popup-content">
            <div className="thanks-popup">
              <div className="popup-header popup-default">
                {renderClose()}
                <h2>
                  <img src="/checkout/images/awaited-icon.png" alt="" />
                </h2>
                <h5 className="unsuccessful-text">
                  <strong>Payment Awaited! </strong>
                </h5>
                <p>You will be redirected in 5 seconds</p>
              </div>
              <div className="popup-body">
                <div className="popup-info">
                  <table border="0" align="center">
                    <tbody>
                      <tr>
                        <td>Amount</td>
                        <td>
                          <strong>
                            <small className="rupees-text">
                              {sessionConfig.order.currencySymbol}
                            </small>
                            {responseDetails.amount}
                          </strong>
                        </td>
                      </tr>
                      <tr>
                        <td>Order #</td>
                        <td>
                          <strong>{responseDetails.orderId}</strong>
                        </td>
                      </tr>
                      <tr>
                        <td>CCAvenue Reference #</td>
                        <td>
                          <strong>{responseDetails.reference}</strong>
                        </td>
                      </tr>
                      <tr>
                        <td>Date</td>
                        <td>
                          <strong>{responseDetails.date}</strong>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                {renderGoBack()}
              </div>
            </div>
          </div>
        </div>
      );
    }

    const isDecline = normalizedStatus === "decline";

    const responseOrder = sessionConfig.order || {};
    useEffect(() => {
      window.success_payment = () => handleExternalPaymentStatus("success");
      window.fail_payment = () => handleExternalPaymentStatus("failure");
      window.awaited_payment = () => handleExternalPaymentStatus("awaited");
      window.decline_payment = () => handleExternalPaymentStatus("decline");
      window.mandate_success_payment = () =>
        handleExternalPaymentStatus("mandate_success");
      window.retry_payment = () => handleExternalPaymentStatus("retry");

      return () => {
        delete window.success_payment;
        delete window.fail_payment;
        delete window.awaited_payment;
        delete window.decline_payment;
        delete window.mandate_success_payment;
        delete window.retry_payment;
      };
    }, []);

    useEffect(() => {
      const terminalStatuses = [
        "success",
        "failure",
        "failed",
        "fail",
        "awaited",
        "decline",
        "declined",
        "mandate_success",
        "otp_success",
        "retry",
      ];
      const onWalletStatusMessage = (event) => {
        const data = event.data;
        const status =
          typeof data === "string"
            ? data
            : data?.status || data?.paymentStatus || data?.result;

        if (!terminalStatuses.includes(status)) {
          return;
        }

        handleExternalPaymentStatus(
          status === "failed" || status === "fail"
            ? "failure"
            : status === "declined"
              ? "decline"
              : status,
        );
      };

      window.addEventListener("message", onWalletStatusMessage);
      return () => window.removeEventListener("message", onWalletStatusMessage);
    }, []);

    useEffect(() => {
      const onWalletStorageStatus = (event) => {
        if (event.key !== "wallet-payment-status" || !event.newValue) {
          return;
        }

        const status =
          event.newValue === "failed" || event.newValue === "fail"
            ? "failure"
            : event.newValue === "declined"
              ? "decline"
              : event.newValue;
        handleExternalPaymentStatus(status);
        window.localStorage.removeItem("wallet-payment-status");
      };

      window.addEventListener("storage", onWalletStorageStatus);
      return () => window.removeEventListener("storage", onWalletStorageStatus);
    }, []);

    useEffect(() => {
      if (
        walletFlowStep !== "confirming" &&
        walletFlowStep !== "status-loader"
      ) {
        return undefined;
      }

      const normalizeWalletStatus = (status) => {
        if (status === "failed" || status === "fail") return "failure";
        if (status === "declined") return "decline";
        return status;
      };

      const intervalId = window.setInterval(() => {
        const storedStatus = window.localStorage.getItem(
          "wallet-payment-status",
        );

        if (!storedStatus) {
          return;
        }

        window.localStorage.removeItem("wallet-payment-status");
        handleExternalPaymentStatus(normalizeWalletStatus(storedStatus));
      }, 250);

      return () => window.clearInterval(intervalId);
    }, [walletFlowStep]);

    const formatDisplayAmount = () =>
      `${responseOrder.currencySymbol || currencySymbol}${responseOrder.amount || "11,995.00"}`;
    const responseMerchantUrl = "www.seasonsindia.com";
    const responseOrderId = responseOrder.orderId || "MMTpay_IIgq8hVeek12785";
    const responseReferenceId = responseOrder.referenceId || "CCAV56987120340";
    const responseDate = responseOrder.date || "25.02.2019 17.09";

    const retrySameWalletOption = () => {
      setPaymentResult("");
      setShowFinalResponse(false);
      setResponseStatus("processing");
      setWalletFlowStep("confirming");
      openExternalWalletWindow();
    };

    const renderResponseRows = (twoColumn = false) => {
      const rows = [
        ["Amount", formatDisplayAmount()],
        ["Order #", responseOrderId],
        ["CCAvenue Reference #", responseReferenceId],
        ["Date", responseDate],
      ];

      return rows.map(([label, value], index) => (
        <tr key={label}>
          {twoColumn ? (
            <>
              <td>{label}</td>
              <td
                className={index === rows.length - 1 ? "no-border" : undefined}
              >
                <strong>{value}</strong>
              </td>
            </>
          ) : (
            <td className={index === rows.length - 1 ? "no-border" : undefined}>
              {label}
              <strong>{value}</strong>
            </td>
          )}
        </tr>
      ));
    };

    const renderRetryPayment = () => (
      <div className="retry-payments-container payment-border-color">
        <strong>Retry payment of {formatDisplayAmount()} with</strong>
        <div className="retry-btn-list">
          <button
            type="button"
            className="btn btn-fill retry-payment"
            onClick={retrySameWalletOption}
          >
            Same Option
          </button>
          <button
            type="button"
            className="btn btn-fill retry-payment-onther"
            onClick={closePaymentResult}
          >
            Another Option
          </button>
        </div>
        <div className="primary-bg" />
      </div>
    );

    const renderResponsePopup = (status) => {
      const normalizedStatus =
        status === "successful" ||
        status === "completed" ||
        status === "complete"
          ? "success"
          : status === "failed" ||
              status === "fail" ||
              status === "error" ||
              status === "unsuccessful"
            ? "failure"
            : status;
      const isSuccess =
        normalizedStatus === "success" || normalizedStatus === "otp_success";
      const isMandateSuccess = normalizedStatus === "mandate_success";
      const isAwaited = normalizedStatus === "awaited";
      const isDecline = normalizedStatus === "decline";
      const isFailure = normalizedStatus === "failure";

      if (
        !isSuccess &&
        !isMandateSuccess &&
        !isAwaited &&
        !isDecline &&
        !isFailure
      ) {
        return null;
      }

      console.log("[Wallet] rendering JSP response popup:", normalizedStatus);

      const containerClassName = [
        "thanks-popup-container",
        isSuccess || isMandateSuccess ? "success-payment-popup" : "",
        isSuccess ? "success-popup" : "",
        isMandateSuccess ? "maindate-popup" : "",
        isAwaited ? "awaited-payment-popup" : "",
        isDecline ? "decline-payment-popup" : "",
        isFailure ? "fail-payment-popup" : "",
        "active",
      ]
        .filter(Boolean)
        .join(" ");

      const headerTitle = isSuccess
        ? "Payment Successful!"
        : isMandateSuccess
          ? "Mandate Registered Successfully!"
          : isAwaited
            ? "Payment Awaited!"
            : isDecline
              ? "Payment Declined!"
              : "Payment Unsuccessful!";

      return (
        <div
          className={containerClassName}
          style={{
            display: "flex",
            position: "fixed",
            inset: 0,
            maxWidth: 768,
            height: "100%",
            margin: "auto",
            zIndex: 100000,
            visibility: "visible",
            opacity: 1,
          }}
        >
          <div className="thanks-popup-content">
            <div className={isSuccess ? "pay-popup" : undefined}>
              <div
                className="thanks-popup"
                style={{ bottom: 0, height: "100%" }}
              >
                <div className="popup-header">
                  <button
                    type="button"
                    className="close card-main-close"
                    onClick={closePaymentResult}
                    aria-label="Close"
                  >
                    &times;
                  </button>
                  <h2>
                    {isSuccess || isMandateSuccess ? (
                      <>
                        <img
                          src="/checkout/images/mandate_registered_successfully.gif"
                          alt=""
                          className="animation-show"
                        />
                        <img
                          src="/checkout/images/payment_successful_green.png"
                          alt=""
                          className="animation-hide"
                        />
                      </>
                    ) : (
                      <img
                        src={
                          isAwaited
                            ? "/checkout/images/awaited-icon.png"
                            : "/checkout/images/payment_unsuccessful.png"
                        }
                        alt=""
                      />
                    )}
                  </h2>
                  <h5
                    className={
                      isAwaited || isDecline || isFailure
                        ? "unsuccessful-text"
                        : undefined
                    }
                  >
                    <strong>{headerTitle}</strong>
                  </h5>
                  {(isDecline || isFailure) && (
                    <h5 className="aborted-text">
                      <strong>
                        {isDecline ? "Payment Declined!" : "Payment Aborted!"}
                      </strong>
                    </h5>
                  )}
                  <p>
                    {isAwaited || isSuccess || isMandateSuccess
                      ? "You will be redirected in 5 seconds"
                      : "Payment processing cancelled by user on the bank page"}
                  </p>
                </div>
                <div className="popup-body">
                  <div className="popup-info">
                    <table border="0" align="center">
                      <tbody>
                        {isMandateSuccess ? (
                          <>
                            <tr>
                              <td colSpan="2">
                                Mandate amount
                                <strong>{formatDisplayAmount()}</strong>
                              </td>
                            </tr>
                            <tr>
                              <td colSpan="2">
                                Order #<strong>{responseOrderId}</strong>
                              </td>
                            </tr>
                            <tr>
                              <td colSpan="2">
                                CCAvenue Reference #
                                <strong>{responseReferenceId}</strong>
                              </td>
                            </tr>
                            <tr>
                              <td className="border-right">
                                Mandate Creation Date
                                <strong>{responseDate}</strong>
                              </td>
                              <td>
                                Mandate Type
                                <strong>Fixed</strong>
                              </td>
                            </tr>
                            <tr>
                              <td className="border-right">
                                Start Date
                                <strong>25.02.2019</strong>
                              </td>
                              <td>
                                End Date
                                <strong>26.02.2019</strong>
                              </td>
                            </tr>
                            <tr>
                              <td className="border-right no-border">
                                SI Reference No.
                                <strong>Transaction_123456</strong>
                              </td>
                              <td className="no-border">
                                UMRN No.
                                <strong>SBIN00000044749887</strong>
                              </td>
                            </tr>
                          </>
                        ) : (
                          renderResponseRows(isAwaited)
                        )}
                      </tbody>
                    </table>
                  </div>
                  {(isDecline || isFailure) && renderRetryPayment()}
                  <div className="go-back">
                    Go back to{" "}
                    <a
                      href={`http://${responseMerchantUrl}/`}
                      title={responseMerchantUrl}
                    >
                      {responseMerchantUrl}
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    };

    return (
      <div
        className={`thanks-popup-container ${isDecline ? "decline-payment-popup" : "fail-payment-popup"} active`}
      >
        <div className="thanks-popup-content">
          <div className="thanks-popup">
            <div className="popup-header popup-default">
              {renderClose()}
              <h2>
                <img src="/checkout/images/payment_unsuccessful.png" alt="" />
              </h2>
              <h5 className="unsuccessful-text">
                <strong>
                  {isDecline ? "Payment Declined! " : "Payment Unsuccessful!"}
                </strong>
              </h5>
              <h5 className="aborted-text">
                <strong>
                  {isDecline ? "Payment Declined! " : "Payment Aborted! "}
                </strong>
              </h5>
              <p>Payment processing cancelled by user on the bank page</p>
            </div>
            <div className="popup-body">
              <div className="popup-info">{renderStandardRows()}</div>
              {renderRetryBlock()}
              {renderGoBack()}
            </div>
          </div>
        </div>
      </div>
    );
  };

  console.log("[Wallet] render status:", {
    walletFlowStep,
    responseStatus,
    paymentResult,
    showFinalResponse,
  });

  const responseStatusCopy = {
    processing: {
      title: "Processing your Payment",
      subtitle: "This will only take a few seconds",
      image: "/checkout/images/successful_sign.gif",
    },
  };

  useEffect(() => {
    const terminalStatuses = [
      "success",
      "failure",
      "awaited",
      "decline",
      "mandate_success",
      "otp_success",
    ];

    if (!terminalStatuses.includes(responseStatus)) {
      document.body.classList.remove("wallet-result-active");
      return;
    }

    console.log("[Wallet] terminal response status applied:", responseStatus);
    document.body.classList.add("wallet-result-active");
    setPaymentResult(responseStatus);
    setShowFinalResponse(true);

    document
      .querySelectorAll(".response-status-container")
      .forEach((element) => {
        element.style.display = "flex";
      });
    document.querySelectorAll(".response-status-loader").forEach((element) => {
      element.style.display = "none";
    });

    window.setTimeout(() => {
      document
        .querySelectorAll(".response-status-container")
        .forEach((element) => {
          element.style.display = "flex";
        });
      document
        .querySelectorAll(".response-status-loader")
        .forEach((element) => {
          element.style.display = "none";
        });
    }, 0);
  }, [responseStatus]);

  useEffect(() => {
    const normalizeStatus = (status) => {
      if (status === "failed" || status === "fail") return "failure";
      if (status === "declined") return "decline";
      return status;
    };
    const status = normalizeStatus(paymentResult || responseStatus);
    const terminalStatuses = [
      "success",
      "failure",
      "awaited",
      "decline",
      "mandate_success",
      "otp_success",
    ];
    const existingModal = document.getElementById("wallet-jsp-response-modal");

    if (!terminalStatuses.includes(status)) {
      existingModal?.remove();
      return;
    }

    existingModal?.remove();

    const modal = document.createElement("div");
    modal.id = "wallet-jsp-response-modal";
    modal.style.position = "fixed";
    modal.style.inset = "0";
    modal.style.zIndex = "100000";
    modal.style.display = "flex";
    modal.style.justifyContent = "center";
    modal.style.alignItems = "center";
    modal.style.maxWidth = "768px";
    modal.style.width = "100%";
    modal.style.height = "100%";
    modal.style.margin = "auto";
    modal.style.paddingRight = window.innerWidth > 767 ? "25px" : "0";

    const amount = `${currencySymbol}11,995.00`;
    const orderId = "MMTpay_IIgq8hVeek12785";
    const referenceId = "CCAV56987120340";
    const date = "25.02.2019 17.09";
    const merchant = "www.seasonsindia.com";
    const isSuccess = status === "success" || status === "otp_success";
    const isMandate = status === "mandate_success";
    const isFailure = status === "failure";
    const isDecline = status === "decline";
    const isAwaited = status === "awaited";
    const containerClass = [
      "thanks-popup-container",
      isSuccess || isMandate ? "success-payment-popup" : "",
      isSuccess ? "success-popup" : "",
      isMandate ? "maindate-popup" : "",
      isFailure ? "fail-payment-popup" : "",
      isDecline ? "decline-payment-popup" : "",
      isAwaited ? "awaited-payment-popup" : "",
      "active",
    ]
      .filter(Boolean)
      .join(" ");
    const title = isSuccess
      ? "Payment Successful!"
      : isMandate
        ? "Mandate Registered Successfully!"
        : isAwaited
          ? "Payment Awaited!"
          : isDecline
            ? "Payment Declined!"
            : "Payment Unsuccessful!";
    const imageMarkup =
      isSuccess || isMandate
        ? '<img src="/checkout/images/mandate_registered_successfully.gif" alt="" class="animation-show" /><img src="/checkout/images/payment_successful_green.png" alt="" class="animation-hide" />'
        : `<img src="${isAwaited ? "/checkout/images/awaited-icon.png" : "/checkout/images/payment_unsuccessful.png"}" alt="" />`;
    const standardRows = isAwaited
      ? `<tr><td>Amount</td><td><strong>${amount}</strong></td></tr><tr><td>Order #</td><td><strong>${orderId}</strong></td></tr><tr><td>CCAvenue Reference #</td><td><strong>${referenceId}</strong></td></tr><tr><td>Date</td><td><strong>${date}</strong></td></tr>`
      : `<tr><td>Amount<strong>${amount}</strong></td></tr><tr><td>Order #<strong>${orderId}</strong></td></tr><tr><td>CCAvenue Reference #<strong>${referenceId}</strong></td></tr><tr><td class="no-border">Date<strong>${date}</strong></td></tr>`;
    const mandateRows = `<tr><td colspan="2">Mandate amount<strong>${amount}</strong></td></tr><tr><td colspan="2">Order #<strong>${orderId}</strong></td></tr><tr><td colspan="2">CCAvenue Reference #<strong>${referenceId}</strong></td></tr><tr><td class="border-right">Mandate Creation Date<strong>${date}</strong></td><td>Mandate Type<strong>Fixed</strong></td></tr><tr><td class="border-right">Start Date<strong>25.02.2019</strong></td><td>End Date<strong>26.02.2019</strong></td></tr><tr><td class="border-right no-border">SI Reference No.<strong>Transaction_123456</strong></td><td class="no-border">UMRN No.<strong>SBIN00000044749887</strong></td></tr>`;
    const retryMarkup =
      isFailure || isDecline
        ? `<div class="retry-payments-container payment-border-color"><strong>Retry payment of ${amount} with</strong><div class="retry-btn-list"><button type="button" class="btn btn-fill retry-payment">Same Option</button><button type="button" class="btn btn-fill retry-payment-onther">Another Option</button></div><div class="primary-bg"></div></div>`
        : "";

    modal.innerHTML = `<div class="${containerClass} wallet-inline-response"><div class="thanks-popup-content"><div class="${isSuccess ? "pay-popup" : ""}"><div class="thanks-popup"><div class="popup-header popup-default"><button type="button" class="close card-main-close" aria-label="Close">&times;</button><h2>${imageMarkup}</h2><h5 class="${isAwaited || isFailure || isDecline ? "unsuccessful-text" : ""}"><strong>${title}</strong></h5>${isFailure || isDecline ? `<h5 class="aborted-text"><strong>${isDecline ? "Payment Declined!" : "Payment Aborted!"}</strong></h5>` : ""}<p>${isFailure || isDecline ? "Payment processing cancelled by user on the bank page" : "You will be redirected in 5 seconds"}</p></div><div class="popup-body"><div class="popup-info"><table border="0" align="center"><tbody>${isMandate ? mandateRows : standardRows}</tbody></table></div>${retryMarkup}<div class="go-back">Go back to <a href="http://${merchant}/" title="${merchant}">${merchant}</a></div></div></div></div></div></div>`;
    const responseFrame = document.querySelector(
      ".response-status-container .response-loader-data",
    );
    if (responseFrame) {
      responseFrame.innerHTML = "";
      responseFrame.appendChild(modal);
      modal.style.position = "absolute";
      modal.style.inset = "0";
      modal.style.maxWidth = "none";
      modal.style.width = "100%";
      modal.style.height = "100%";
      modal.style.paddingRight = "0";
      modal.style.zIndex = "10";
    } else {
      document.body.appendChild(modal);
    }
    const closeWalletResponseModal = () => {
      modal.remove();
      document.body.classList.remove("wallet-result-active");
      setPaymentResult("");
      setResponseStatus("processing");
      setShowFinalResponse(false);
      setWalletFlowStep("idle");
    };
    modal
      .querySelector(".card-main-close")
      ?.addEventListener("click", closeWalletResponseModal);
    modal
      .querySelector(".retry-payment-onther")
      ?.addEventListener("click", closeWalletResponseModal);
    modal.querySelector(".retry-payment")?.addEventListener("click", () => {
      modal.remove();
      setPaymentResult("");
      setResponseStatus("processing");
      setWalletFlowStep("confirming");
      openExternalWalletWindow();
    });

    console.log("[Wallet] mounted JSP response modal imperatively:", status);
    window.setTimeout(
      () => {
        const popup = modal.querySelector(".thanks-popup");
        const header = modal.querySelector(".popup-header");
        if (!popup || !header) {
          return;
        }

        header.classList.remove("popup-default");
        popup.style.height = "100%";
        popup.style.bottom = "0";
      },
      isSuccess || isMandate ? 1000 : 500,
    );
  }, [paymentResult, responseStatus]);

  const walletProcessingPopup =
    walletFlowStep === "confirming" || walletFlowStep === "status-loader" ? (
      <>
        <div
          className="overlay wallet-processing-overlay"
          style={{ display: "block" }}
        />
        <div
          className="response-status-container payment-loader active"
          role="dialog"
          aria-modal="true"
          aria-live="polite"
          style={{ display: "flex" }}
        >
          <div className="response-loader-data">
            <div className="response-status-loader" style={{ bottom: 0 }}>
              <h6>
                {responseStatusCopy[responseStatus]?.title ||
                  responseStatusCopy.processing.title}
                <span className="small-heading">
                  {" "}
                  {responseStatusCopy[responseStatus]?.subtitle ||
                    responseStatusCopy.processing.subtitle}
                </span>
              </h6>
              <div className="loader-img">
                <img
                  src={
                    responseStatusCopy[responseStatus]?.image ||
                    responseStatusCopy.processing.image
                  }
                  alt=""
                  className="response-loader-img"
                />
              </div>
              {responseStatus !== "processing" && (
                <button
                  type="button"
                  className="btn btn-fill response-status-action"
                  onClick={closePaymentResult}
                >
                  {responseStatus === "retry"
                    ? "Retry Payment"
                    : "View Details"}
                </button>
              )}
            </div>
          </div>
        </div>
        {null}
      </>
    ) : null;

  if (showOTP) {
    const mobileNumber = mobileNumbers[selectedWallet] || "9874563210";
    const walletOtpImage =
      selectedConfig?.otpImage || WALLET_OTP_IMAGE_MAP[selectedWallet];
    const otpTitle = selectedRequiresMobileInput ? (
      <>
        Enter OTP sent on <strong>{mobileNumber}</strong>
        <br />
        to access saved cards
      </>
    ) : (
      <>Enter Verification Code to complete the payment</>
    );

    return (
      <div className="main-template opt-sec wallet-otp-sec" id="wallet-otp">
        <CheckoutHeader title="Wallet" onBack={() => setShowOTP(false)} />

        <div className="main-body">
          <div className="inner">
            <div className="otp-content wallet-otp">
              <div className="container otp-container">
                {walletOtpImage ? (
                  <img
                    src={walletOtpImage}
                    alt={selectedConfig?.label || "Wallet"}
                    className="otp-wallet-img"
                  />
                ) : null}

                <h5 className="otp-sent-title">{otpTitle}</h5>

                {selectedRequiresMobileInput ? null : (
                  <h5 className="complete-title">
                    Authorize payment in your selected wallet and enter the code
                    here
                  </h5>
                )}

                <div className="otp-input" id="otp-verify">
                  {otpDigits.map((digit, index) => (
                    <input
                      key={index}
                      data-otp-index={index}
                      type="tel"
                      value={digit}
                      onChange={(e) =>
                        handleOtpDigitChange(index, e.target.value)
                      }
                      onKeyDown={(e) => handleOtpKeyDown(index, e)}
                      placeholder=""
                      maxLength={1}
                    />
                  ))}
                  {error && (
                    <div className="error-text">Enter Verification Code</div>
                  )}
                </div>

                <div className="opt-btn-group">
                  {resendCountdown > 0 ? (
                    <span className="otp-timer-sec">
                      Resend OTP in{" "}
                      <strong className="opt-timer-count">
                        00:0{resendCountdown}
                      </strong>
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="primary-link resend-otp otp-proceed"
                      onClick={() => setResendCountdown(RESEND_SECONDS)}
                    >
                      Resend OTP
                    </button>
                  )}
                </div>

                {error && (
                  <div className="error-text" style={{ marginTop: 12 }}>
                    {error}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="main-footer">
          {formattedAmount && <FooterAmount amount={formattedAmount} />}
          <div className="action">
            <button
              type="button"
              className="btn btn-fill btn-loading-effect"
              disabled={mutation.isPending || otpMutation.isPending}
              onClick={
                sessionData?.state === "OTP_VERIFICATION"
                  ? handleVerifyOtp
                  : handlePayNow
              }
            >
              {mutation.isPending || otpMutation.isPending ? (
                <span className="btn-loader" />
              ) : (
                "Pay Now"
              )}
            </button>
          </div>
        </div>

        {isCountryModalOpen && (
          <div
            className="modal country-modal active show"
            id="countryCodeModal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="wallet-country-code-modal-title"
            style={{ display: "block", position: "absolute", zIndex: 1400 }}
            onClick={() => setIsCountryModalOpen(false)}
          >
            <div
              className="modal-content"
              onClick={(event) => event.stopPropagation()}
            >
              <div
                className="modal-header"
                id="wallet-country-code-modal-title"
              >
                Select country code
                <button
                  type="button"
                  className="close countryCodeModalClose"
                  onClick={() => setIsCountryModalOpen(false)}
                >
                  &#x2715;
                </button>
              </div>
              <div className="modal-body">
                <div className="inner-content">
                  <div className="container">
                    <div
                      className={`form-group${countrySearch ? " active" : ""}`}
                    >
                      <input
                        type="text"
                        className="search-box form-control"
                        placeholder=" "
                        value={countrySearch}
                        onChange={(event) =>
                          setCountrySearch(event.target.value)
                        }
                      />
                      <label className="control-label">Search country...</label>
                    </div>
                    <div className="country-list" id="countryList">
                      {filteredWalletCountries.map((country) => (
                        <div
                          className={`country-item${country.name === selectedCountry.name && country.code === selectedCountry.code ? " active" : ""}`}
                          data-code={country.code}
                          data-flag={country.flag}
                          key={`${country.name}-${country.code}`}
                          role="button"
                          tabIndex={0}
                          onClick={() => {
                            setSelectedCountry(country);
                            setCountrySearch("");
                            setIsCountryModalOpen(false);
                          }}
                          onKeyDown={(event) => {
                            if (event.key === "Enter" || event.key === " ") {
                              event.preventDefault();
                              setSelectedCountry(country);
                              setCountrySearch("");
                              setIsCountryModalOpen(false);
                            }
                          }}
                        >
                          <img src={country.flag} alt={country.name} /> (
                          {country.code}) {country.name}
                        </div>
                      ))}
                      {!filteredWalletCountries.length && (
                        <div className="country-empty">No countries found</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {responseStatus === "processing" &&
        !paymentResult &&
        (walletFlowStep === "confirming" || walletFlowStep === "status-loader")
          ? walletProcessingPopup
          : null}
        {(paymentResult || responseStatus !== "processing") &&
        responseStatus !== "retry"
          ? renderResponsePopup(paymentResult || responseStatus)
          : null}
      </div>
    );
  }

  return (
    <div
      className={`main-template wallet-sec ${(hasOffers ? "available-offer " : "") + (appliedOffer ? "offer-applied" : "")}`}
      id="wallet"
    >
      <CheckoutHeader title="Wallet" onBack={onBack} />

      <div className="main-body">
        <div className="inner">
          <div className="sub-title">Select a Wallet</div>
          <div className="payment-content wallet-content inner-content">
            <div className="container">
              {walletConfigs.map((wallet, index) => {
                const isSelected = selectedWallet === wallet.id;
                const needsProceed =
                  wallet.requiresProceed ??
                  WALLET_IDS_REQUIRING_PROCEED.has(wallet.id);
                const needsMobileInput =
                  wallet.requiresMobileInput ??
                  WALLET_IDS_REQUIRING_MOBILE_INPUT.has(wallet.id);

                return (
                  <div key={wallet.id} className="wallet-types">
                    <div
                      className={`wallet-list wallet-icons ${wallet.cssClass || ""}`}
                    >
                      <div className="wallet-radio">
                        <div className="check-radio">
                          <input
                            type="radio"
                            name="wallet-select"
                            id={`wallet-${wallet.id}`}
                            checked={isSelected}
                            onChange={() => handleWalletChange(wallet.id)}
                          />
                          <label
                            htmlFor={`wallet-${wallet.id}`}
                            className={
                              needsProceed ? "proceed-money" : "wallet-pay-now"
                            }
                          >
                            <span className="title-heading">
                              {wallet.label}
                            </span>
                            <span className="radio-before">
                              <span className="radio-after" />
                            </span>
                          </label>
                        </div>
                      </div>
                    </div>

                    {needsMobileInput && (
                      <div
                        className={`field wallet-field field-wallet-${index} field-wallet-${wallet.id} ${
                          isSelected ? "is-visible" : ""
                        }`}
                        style={{ display: isSelected ? "block" : "none" }}
                      >
                        <div className="form-group input-group mobile-label">
                          <div className="input-group-text">
                            <button
                              type="button"
                              className="select-container country-code-select selectContainer"
                              onClick={() => setIsCountryModalOpen(true)}
                            >
                              <img
                                className="selected-flag"
                                src={defaultCountry.flag}
                                alt={defaultCountry.name}
                              />
                              <span className="selected-code">
                                {defaultCountry.dialCode}
                              </span>
                            </button>
                          </div>
                          <div className="input-group-filed">
                            <input
                              type="tel"
                              className="form-control"
                              placeholder=" "
                              maxLength={10}
                              value={mobileNumbers[wallet.id] || ""}
                              onChange={(e) =>
                                setMobileNumbers((prev) => ({
                                  ...prev,
                                  [wallet.id]: e.target.value
                                    .replace(/\D/g, "")
                                    .slice(0, 10),
                                }))
                              }
                            />
                            <label className="control-label">
                              Mobile Number (Registered with Wallet)
                            </label>
                            <div className="error-text">
                              Enter Mobile Number
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    <span className="payment-hover-bg">
                      <span className="pay-bg" />
                    </span>
                  </div>
                );
              })}

              {error && (
                <div className="error-text" style={{ marginTop: 8 }}>
                  {error}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="main-footer">
        {formattedAmount && <FooterAmount amount={formattedAmount} />}
        <div className="action">
          {selectedRequiresProceed ? (
            <button
              type="button"
              className="btn btn-fill btn-loading-effect otp-proceed-wallet"
              onClick={handleProceedToOtp}
            >
              Proceed
            </button>
          ) : (
            <button
                id="global-pay-now-btn"
                type="button"
                className="btn btn-fill btn-loading-effect"
                disabled={mutation.isPending}
                onClick={handlePayNow}
              >
              {mutation.isPending ? <span className="btn-loader" /> : "Pay Now"}
            </button>
          )}
        </div>
      </div>

      {redirectUrl && (
        <div className="payment__redirect-box">
          <button
            type="button"
            className="btn btn-fill"
            onClick={() => {
              window.location.href = redirectUrl;
            }}
          >
            Continue to wallet
          </button>
        </div>
      )}

      {walletProcessingPopup}
    </div>
  );
}
