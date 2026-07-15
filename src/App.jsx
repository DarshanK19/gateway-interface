import { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { CheckoutProvider, useCheckoutStore } from './context/CheckoutContext';
import { useSession, useSessionStatus } from './hooks/useSession';
import Loader from './components/Loader/Loader';
import Error from './components/Error/Error';
import MerchantInfo from './components/MerchantInfo/MerchantInfo/MerchantInfo';
import StepRenderer from './components/StepRenderer/StepRenderer';
import Result from './steps/Result/Result';
import ThemeProvider from './components/ThemeProvider/ThemeProvider';
import LanguageProvider from './components/LanguageProvider/LanguageProvider';
import SvgSprite from './components/SvgSprite/SvgSprite';
import ModalRoot from './components/Modals/ModalRoot/ModalRoot';
import MerchantValidationFailed from './components/ErrorPages/MerchantValidationFailed/MerchantValidationFailed';
import GenericError from './components/ErrorPages/GenericError/GenericError';
import SessionExpired from './components/ErrorPages/SessionExpired/SessionExpired';
import './App.scss';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      gcTime: 1000 * 60 * 5,
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60,
    },
  },
});

const getCheckoutRequestId = () => {
  const params = new URLSearchParams(window.location.search);
  return (
    params.get('request_id') ||
    params.get('requestId') ||
    params.get('checkout_request_id') ||
    params.get('trackingId') ||
    params.get('tracking_id') ||
    params.get('session_id') ||
    ''
  );
};

const getCheckoutTrackingId = () => {
  return (
    new URLSearchParams(window.location.search).get('trackingId') ||
    new URLSearchParams(window.location.search).get('tracking_id') ||
    new URLSearchParams(window.location.search).get('session_id') ||
    ''
  );
};

function ResultPage({ requestId }) {

  const store = useCheckoutStore();
  const setSessionData = store((state) => state.setSessionData);
  const { data: statusData } = useSessionStatus(requestId);

  useEffect(() => {
    if (statusData) setSessionData(statusData);
  }, [statusData, setSessionData]);

  if (!requestId) {
    return (
      <div className="wrapper">
        <div className="content">
          <div className="info-section">
            <div className="overlay info-overlay" />
            <MerchantInfo requestId={requestId} statusData={statusData} />
          </div>
          <div className="main-section">
            <div className="overlay main-overlay" />
            <GenericError 
              errorCode="Error" 
              errorMessage="Missing payment result request id" 
            />
          </div>
          <div className="spacer">
            <div className="spacer-overlay" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="wrapper standalone-result-page">
      <div className="content">
        <div className="info-section">
          <div className="overlay info-overlay" />
          <MerchantInfo requestId={requestId} statusData={statusData} />
        </div>
        <div className="main-section">
          <div className="overlay main-overlay" />
          <Result sessionId={requestId} />
        </div>
        <div className="spacer">
          <div className="spacer-overlay" />
        </div>
      </div>
    </div>
  );
}

function CheckoutPage({ requestId }) {
  const store = useCheckoutStore();
  const setSessionData = store((state) => state.setSessionData);
  const sessionData = store((state) => state.sessionData);
  const currentStep = store((state) => state.currentStep);
  const isExpiredStore = store((state) => state.isExpired);

  const { data, isLoading, error } = useSession(requestId);

  useEffect(() => {
    if (data) setSessionData(data);
  }, [data, setSessionData]);

  if (!requestId) {
    return (
      <div className="wrapper">
        <div className="content">
          <div className="info-section">
            <div className="overlay info-overlay" />
            <MerchantInfo requestId={requestId} />
          </div>
          <div className="main-section">
            <div className="overlay main-overlay" />
            <GenericError 
              errorCode="Error" 
              errorMessage="Missing checkout request id" 
            />
          </div>
          <div className="spacer">
            <div className="spacer-overlay" />
          </div>
        </div>
      </div>
    );
  }

  const isSessionExpired = isExpiredStore || currentStep === 'EXPIRED' || (error && (error.code === 'SESSION_EXPIRED' || error.type === 'SESSION_EXPIRED'));

  if (isLoading && !data) return <Loader />;
  const shouldShowError = error && !isSessionExpired && (error.status >= 400 || !data);
  if (shouldShowError) {
    return (
      <div className="wrapper">
        <div className="content">
          <div className="info-section">
            <div className="overlay info-overlay" />
            <MerchantInfo requestId={requestId} />
          </div>
          <div className="main-section">
            <div className="overlay main-overlay" />
            <GenericError 
              errorCode={error.code || error.status || 'Error'} 
              errorMessage={error.message || 'Unable to restore checkout session'} 
              errorList={error.errorList}
              returnUrl={error.returnUrl}
              transactionId={error.transactionId}
              merchantOrderNo={error.merchantOrderNo}
              orderUrl={error.orderUrl}
            />
          </div>
          <div className="spacer">
            <div className="spacer-overlay" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="wrapper">
      <div className="content">
        <div className="info-section">
          <div className="overlay info-overlay" />
          <MerchantInfo requestId={requestId} />
        </div>
        <div className="main-section">
          <div className="overlay main-overlay" />
          <StepRenderer sessionId={requestId} />
          {isSessionExpired && (
            <SessionExpired returnUrl={data?.returnUrl || error?.returnUrl || sessionData?.returnUrl} />
          )}
        </div>
        <div className="spacer">
          <div className="spacer-overlay" />
        </div>
      </div>
    </div>
  );

}

function App() {
  const requestId = getCheckoutRequestId();
  const showPaymentResult = getCheckoutTrackingId();
  // alert(showPaymentResult);
  return (
    <QueryClientProvider client={queryClient}>
      <CheckoutProvider sessionId={requestId}>
        <LanguageProvider>
          <ThemeProvider>
            <SvgSprite />
            {showPaymentResult ? (
              <ResultPage requestId={requestId} />
            ) : (
              <CheckoutPage requestId={requestId} />
            )}
            <ModalRoot />
          </ThemeProvider>
        </LanguageProvider>
      </CheckoutProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}

export default App;
