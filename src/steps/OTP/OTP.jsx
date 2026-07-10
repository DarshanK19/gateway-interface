import { useRef, useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { client } from "../../api/client";
import {
  buildValidateCustomerPayload,
  buildVerifyCustomerPayload,
  logOneClickDebug,
  validateOneClickCustomer,
  validateOneClickCustomerPayload,
  verifyOneClickCustomer,
} from "../../api/oneClick";
import { useCheckoutStore } from "../../context/CheckoutContext";
import CheckoutHeader from "../../components/CheckoutHeader/CheckoutHeader";
import FooterAmount from "../../components/FooterAmount/FooterAmount";
import { getCheckoutSettings, getNextStepAfterOtp } from "../../utils/checkoutStepRules";
import "../shared/steps.scss";
import { useLabels } from "../../hooks/useLabels";

const OTP_LENGTH = 6;
const RESEND_SECONDS = 10;

const getDefaultOtpDigits = () => Array(OTP_LENGTH).fill("");

const getDisplayContact = (value) => {
  if (typeof value === "string") return value.trim();

  if (value && typeof value === "object") {
    if (typeof value.phone === "string" && value.phone.trim()) {
      return value.phone.trim();
    }
    if (typeof value.contact === "string" && value.contact.trim()) {
      return value.contact.trim();
    }
    if (typeof value.email === "string" && value.email.trim()) {
      return value.email.trim();
    }
  }

  return "";
};

export default function OTP({ sessionId, onBack }) {
  const store = useCheckoutStore();
  const sessionData = store((state) => state.sessionData);
  const setSessionData = store((state) => state.setSessionData);
  const settings = getCheckoutSettings(sessionData);
  const isOneClick = settings.oneClick;

  const [digits, setDigits] = useState(getDefaultOtpDigits);
  const [submitError, setSubmitError] = useState("");
  const [timer, setTimer] = useState(RESEND_SECONDS);
  const [isTimerActive, setIsTimerActive] = useState(true);
  const { getLabel } = useLabels();


  const {
    clearErrors,
    formState: { errors },
    handleSubmit,
    register,
    setValue,
  } = useForm({
    defaultValues: {
      otp: "",
    },
    mode: "onSubmit",
    reValidateMode: "onChange",
  });
  const otpError = errors.otp?.message;

  const inputRefs = useRef([]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (!isTimerActive) return;

    const intervalId = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          clearInterval(intervalId);
          setIsTimerActive(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(intervalId);
  }, [isTimerActive]);

  const mutation = useMutation({
    mutationFn: async (payload) => {
      if (!isOneClick) {
        logOneClickDebug('verify skipped one-click API', {
          sessionId,
          reason: 'one-click checkout disabled',
        });
        return client.post(`/session/${sessionId}/verify-otp`, payload);
      }

      logOneClickDebug('verify start', {
        sessionId,
        otpLength: payload.otp?.length || 0,
      });

      const oneClickPayload = buildVerifyCustomerPayload({
        otp: payload.otp,
        sessionData,
      });
      const validationError = validateOneClickCustomerPayload({
        ...oneClickPayload,
        requireOtp: true,
        requireMerchantId: true,
      });

      if (validationError) {
        logOneClickDebug('verify frontend validation failed', {
          error: validationError,
          payload: {
            ...oneClickPayload,
            otp: oneClickPayload.otp ? `${oneClickPayload.otp.length} digits` : oneClickPayload.otp,
          },
        });
        throw new Error(validationError);
      }

      return verifyOneClickCustomer(oneClickPayload);
    },
    onSuccess: (data) => {
      logOneClickDebug('verify success', {
        isOneClick,
        responseData: data,
      });

      const mergedSession = {
        ...(sessionData || {}),
        ...(data || {}),
        oneClickVerifiedCustomer: isOneClick ? data : sessionData?.oneClickVerifiedCustomer,
      };
      setSessionData({
        ...mergedSession,
        state: getNextStepAfterOtp(mergedSession),
      });
    },
    onError: (e) => {
      logOneClickDebug('verify error', {
        isOneClick,
        error: e.message,
      });
      setSubmitError(e.message);
    },
  });

  const resendMutation = useMutation({
    mutationFn: async () => {
      const oneClickPayload = buildValidateCustomerPayload({
        mobile: String(
          sessionData?.mobile ||
          sessionData?.mobileNumber ||
          sessionData?.contact?.mobile ||
          sessionData?.contact?.phone ||
          ""
        ).replace(/\D/g, ""),
        email: String(sessionData?.email || sessionData?.contact?.email || "").trim(),
        countryCode: sessionData?.country_code || sessionData?.countryCode || "+91",
        sessionData,
      });
      const validationError = validateOneClickCustomerPayload(oneClickPayload);

      if (validationError) {
        logOneClickDebug('resend frontend validation failed', {
          error: validationError,
          payload: oneClickPayload,
        });
        throw new Error(validationError);
      }

      logOneClickDebug('resend validate start', {
        sessionId,
        payload: oneClickPayload,
      });

      return validateOneClickCustomer(oneClickPayload);
    },
    onSuccess: (data) => {
      logOneClickDebug('resend validate success', {
        responseData: data,
      });

      setSessionData({
        ...(sessionData || {}),
        oneClickCustomer: data,
        state: "OTP",
      });
    },
    onError: (e) => {
      logOneClickDebug('resend validate error', {
        error: e.message,
      });
      setSubmitError(e.message);
    },
  });

  const otpRegistration = register("otp", {
    validate: (value) =>
      value.length === OTP_LENGTH || "enter_verification_code_error",
  });
  const { ref: otpRegistrationRef, ...otpRegistrationProps } = otpRegistration;

  const handleChange = (index, val) => {
    const digit = val.replace(/\D/g, "").slice(-1);
    const next = [...digits];
    next[index] = digit;
    setDigits(next);
    setValue("otp", next.join(""), {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: false,
    });
    clearErrors("otp");
    setSubmitError("");

    if (digit && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (event) => {
    event.preventDefault();
    const pastedOtp = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);

    if (!pastedOtp) {
      return;
    }

    const next = Array(OTP_LENGTH).fill("");
    pastedOtp.split("").forEach((digit, index) => {
      next[index] = digit;
    });
    setDigits(next);
    setValue("otp", next.join(""), {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: false,
    });
    clearErrors("otp");
    setSubmitError("");
    inputRefs.current[Math.min(pastedOtp.length, OTP_LENGTH) - 1]?.focus();
  };

  const submitOtp = ({ otp }) => {
    const otpToVerify = otp;
    setSubmitError("");
    logOneClickDebug('verify submit clicked', {
      isOneClick,
      otpLength: otpToVerify?.length || 0,
    });
    mutation.mutate({ otp: otpToVerify });
  };

  const handleResend = () => {
    logOneClickDebug('resend clicked', { isOneClick });
    setSubmitError("");
    setDigits(getDefaultOtpDigits());
    setValue("otp", "");
    clearErrors("otp");
    setTimer(RESEND_SECONDS);
    setIsTimerActive(true);
    inputRefs.current[0]?.focus();

    if (isOneClick) {
      resendMutation.mutate();
    }
  };

  const handleSkipOtp = () => {
    setSessionData({
      ...(sessionData || {}),
      state: getNextStepAfterOtp(sessionData),
    });
  };

  let contact =
    getDisplayContact(sessionData?.mobileNumber) ||
    getDisplayContact(sessionData?.contact) ||
    getDisplayContact(sessionData?.mobile);

  if (contact && !contact.includes("@")) {
    
    const isdCode =
      sessionData?.customerMobileCountryIsdCode ||
      sessionData?.country_code ||
      sessionData?.countryCode;
    
    if (isdCode) {
      const formattedIsd = `+${String(isdCode).replace("+", "")}`;
      if (!contact.startsWith("+")) {
        contact = `${formattedIsd} ${contact}`;
      }
    }
  }

  const formattedAmount = sessionData?.amount || "";
  const formId = "otp-step-form";

  return (
    <div className="main-template opt-sec no-login">
      <CheckoutHeader title={getLabel("otp_verification")} onBack={onBack} />

      <div className="main-body">
        <div className="inner">
          <div className="otp-content">
            <div className="container otp-container">
              <div className="otp-icons">
                <svg viewBox="0 0 45 45.08" width="45" height="45">
                  <use href="#svg-otp-icon"></use>
                </svg>
              </div>

              {contact ? (
                <h5 className="otp-sent-title">
                  {getLabel("enter_otp_message1")} <strong dir="ltr">{contact}</strong> {getLabel("enter_otp_message2")}
                </h5>
              ) : (
                <h5 className="complete-title">
                  {getLabel("enter_verification_code")}
                </h5>
              )}

              <form id={formId} onSubmit={handleSubmit(submitOtp)} noValidate>
                <input
                  type="hidden"
                  {...otpRegistrationProps}
                  ref={otpRegistrationRef}
                />
                <div className="opt-input-wrapper">
                  <div className={`otp-input${otpError ? " invalid" : ""}`} id="otp-verify">
                    {digits.map((digit, index) => (
                      <input
                        key={index}
                        ref={(el) => {
                          inputRefs.current[index] = el;
                        }}
                        type="tel"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleChange(index, e.target.value)}
                        onKeyDown={(e) => handleKeyDown(index, e)}
                        onPaste={handlePaste}
                        aria-invalid={Boolean(otpError)}
                        aria-describedby={otpError ? "otp-error" : undefined}
                        disabled={mutation.isPending}
                      />
                    ))}

                    {otpError && <div id="otp-error" className="error-text">{getLabel(otpError)}</div>}
                  </div>

                  <div className="opt-btn-group">
                    <button
                      type="button"
                      className="primary-link skip-otp"
                      onClick={handleSkipOtp}
                    >
                      {getLabel("skip_otp")}
                    </button>

                    {timer > 0 ? (
                      <span className="otp-timer-sec">
                        {getLabel("resend_otp")}{" "}
                        <strong className="opt-timer-count">
                          {String(Math.floor(timer / 60)).padStart(2, "0")}:
                          {String(timer % 60).padStart(2, "0")}
                        </strong>
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="primary-link resend-otp"
                        onClick={handleResend}
                        disabled={mutation.isPending || resendMutation.isPending}
                      >
                        {resendMutation.isPending ? "Sending..." : getLabel("resend_otp")}
                      </button>
                    )}
                  </div>
                  {submitError && (
                    <div className="form__error" style={{ marginTop: 12 }}>
                      {submitError === "Incorrect OTP" ? getLabel("incorrect_otp") : submitError}
                    </div>
                  )}
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>

      <div className="main-footer">
        {formattedAmount && <FooterAmount amount={formattedAmount} />}

        <div className="action">
          <button
            form={formId}
            type="submit"
            className="btn btn-fill btn-loading-effect"
            disabled={mutation.isPending || resendMutation.isPending}
          >
            {mutation.isPending ? <span className="btn-loader" /> : getLabel("verify")}
          </button>
        </div>
      </div>
    </div>
  );
}
