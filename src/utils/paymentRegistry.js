// Payment method registry - maps payment types to components
import { createElement } from 'react';
import Card from '../payments/Card/Card';
import UPI from '../payments/UPI/UPI';
import Netbanking from '../payments/Netbanking/Netbanking';
import Wallet from '../payments/Wallet/Wallet';
import EMI from '../payments/EMI/EMI';
import PayLater from '../payments/PayLater/PayLater';
import ENach from '../payments/ENach/ENach';
import NeftRtgsStep from '../components/payment/NeftRtgsStep/NeftRtgsStep';
import PaymentMethodPlaceholder from '../payments/PaymentMethodPlaceholder/PaymentMethodPlaceholder';

const BharatQr = (props) => createElement(PaymentMethodPlaceholder, {
  ...props,
  title: 'Bharat QR',
  description: 'Scan the Bharat QR code from your banking app to continue.',
  submitLabel: 'Generate QR',
  payload: { endpoint: 'bharat-qr', body: { method: 'BHARAT_QR' } },
});

const DigitalRupee = (props) => createElement(PaymentMethodPlaceholder, {
  ...props,
  title: 'Digital Rupee e₹',
  description: 'Continue with your supported digital rupee wallet.',
  payload: { endpoint: 'digital-rupee', body: { method: 'DIGITAL_RUPEE' } },
});

const PayReward = (props) => createElement(PaymentMethodPlaceholder, {
  ...props,
  title: 'Pay with Rewards',
  description: 'Redeem available reward points and continue to payment.',
  payload: { endpoint: 'pay-reward', body: { method: 'PAY_REWARD' } },
});

export const paymentRegistry = {
  CARD: Card,
  UPI: UPI,
  NETBANKING: Netbanking,
  WALLET: Wallet,
  EMI: EMI,
  PAY_LATER: PayLater,
  BHARAT_QR: BharatQr,
  DIGITAL_RUPEE: DigitalRupee,
  NEFT_RTGS: NeftRtgsStep,
  ENACH: ENach,
  PAY_REWARD: PayReward,
};

export const getPaymentComponent = (type) => {
  if (!type) return null;
  return paymentRegistry[type.toUpperCase()] || null;
};
