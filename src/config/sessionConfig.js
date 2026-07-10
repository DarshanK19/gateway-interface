// Central config for UI defaults plus helpers to hydrate dynamic values from API.

const isPresent = (value) => value !== undefined && value !== null && value !== '';

const pickFirst = (...values) => values.find(isPresent);

const toArray = (value, fallback = []) => (Array.isArray(value) ? value : fallback);

const defaultSessionConfig = {
  merchant: {
    name: "Edward Hopper House Museum & Study Center",
    nameShort: "Edward Hopper House Museum...",
    logo: "/svg/txnpage_default_logo.png",
    securedBy: "Secured by",
  },
  order: {
    orderId: "MMT12389GHP",
    bookingId: "AFSTRD23FRQYRST5672",
    amount: "11,995.00",
    currency: "INR",
    currencySymbol: "₹",
  },
  session: {
    expiresInSeconds: 900,
  },
  languages: ["EN", "HI", "MR"],
  defaultLanguage: "EN",

  paymentMethods: [
    {
      id: "CARD",
      label: "Card",
      icon: "svg-card",
      step: "save-card",
      offers: 4,
      icons: [
        "/checkout/svg/cards/visa.svg",
        "/checkout/svg/cards/mastercard.svg",
        "/checkout/svg/cards/rupay.svg",
      ],
    },
    {
      id: "UPI",
      label: "UPI",
      icon: "svg-upi",
      step: "upi",
      offers: 4,
      icons: [
        "/svg/upi/googlepay.svg",
        "/svg/upi/phonepe.svg",
        "/svg/upi/paytm.svg",
      ],
    },
    {
      id: "NETBANKING",
      label: "Netbanking",
      icon: "svg-netbanking",
      step: "netbanking",
      offers: 4,
      icons: [
        "/checkout/svg/netbanking/Axis.svg",
        "/checkout/svg/netbanking/SBI.svg",
        "/checkout/svg/netbanking/HDFC.svg",
      ],
    },
    {
      id: "WALLET",
      label: "Wallet",
      icon: "svg-wallet",
      step: "wallet",
      offers: 4,
      icons: [
        "/checkout/svg/wallet/phonepe.svg",
        "/checkout/svg/wallet/airtel.svg",
        "/checkout/svg/wallet/freecharge.svg",
      ],
    },
    {
      id: "EMI",
      label: "EMI",
      icon: "svg-emi",
      step: "emi",
      offers: 4,
      icons: [
        "/checkout/svg/netbanking/Axis.svg",
        "/checkout/svg/netbanking/SBI.svg",
        "/checkout/svg/netbanking/HDFC.svg",
      ],
    },
    {
      id: "PAY_LATER",
      label: "Pay Later",
      icon: "svg-pay-later",
      step: "pay-later",
      offers: 0,
      icons: [],
    },
    {
      id: "BHARAT_QR",
      label: "Bharat QR",
      icon: "svg-bharat-qr",
      step: "bharat-qr",
      offers: 0,
      icons: [],
    },
    {
      id: "DIGITAL_RUPEE",
      label: "Digital Rupee e₹",
      icon: "svg-digital-rupee",
      step: "digital-rupee",
      offers: 0,
      icons: [],
    },
    {
      id: "NEFT_RTGS",
      label: "NEFT/RTGS",
      icon: "svg-neft-rtgs",
      step: "neft-rtgs",
      offers: 0,
      icons: [],
    },
    {
      id: "ENACH",
      label: "E-NACH",
      icon: "svg-e-mandate",
      step: "e-nach",
      offers: 0,
      icons: [],
    },
    {
      id: "PAY_REWARD",
      label: "Pay with Rewards",
      icon: "svg-pay-with-reward",
      step: "pay-with-reward",
      offers: 0,
      icons: [],
    },
  ],

  upiApps: [
    { id: "bhim", label: "Bhim Pay", icon: "/svg/upi/bhim.svg", type: "popup" },
    {
      id: "gpay",
      label: "GPay",
      icon: "/svg/upi/googlepay.svg",
      type: "popup",
    },
    {
      id: "phonepe",
      label: "Phonepe",
      icon: "/svg/upi/phonepe.svg",
      type: "popup",
    },
    { id: "paytm", label: "Paytm", icon: "/svg/upi/paytm.svg", type: "popup" },
    { id: "cred", label: "Cred", icon: "/svg/upi/cred.svg", type: "searching" },
    {
      id: "other",
      label: "Other UPI Apps",
      icon: "/svg/upi/upi.svg",
      type: "searching",
    },
  ],

  netbankingBanks: [
    { id: "ICICIBank", cssClass: "icici ICICIBank-logo" },
    { id: "HDFCBank", cssClass: "hdfc HDFCBank-logo" },
    { id: "BankofIndia", cssClass: "boi Boi-logo BankofIndia-logo" },
    { id: "AxisBank", cssClass: "axis AxisBank-logo" },
    { id: "StateBankofIndia", cssClass: "sbi StateBankofIndia-logo" },
    { id: "KotakMahindraBank", cssClass: "kotak KotakMahindraBank-logo" },
  ],

  netbankingAllBanks: [
    { id: "ICICIBank", name: "ICICI Bank", icon: "/checkout/svg/netbanking/ICICI.svg" },
    { id: "HDFCBank", name: "HDFC Bank", icon: "/checkout/svg/netbanking/HDFC.svg" },
    { id: "AxisBank", name: "Axis Bank", icon: "/checkout/svg/netbanking/Axis.svg" },
    {
      id: "StateBankofIndia",
      name: "State Bank of India",
      icon: "/checkout/svg/netbanking/SBI.svg",
    },
    {
      id: "KotakMahindraBank",
      name: "Kotak Mahindra Bank",
      icon: "/checkout/svg/netbanking/Kotak.svg",
    },
    {
      id: "BankofIndia",
      name: "Bank of India",
      icon: "/checkout/svg/netbanking/BOI.svg",
    },
    {
      id: "BankofBarodaRetail",
      name: "Bank of Baroda",
      icon: "/checkout/svg/netbanking/BOB.svg",
    },
    {
      id: "PunjabNationalBank",
      name: "Punjab National Bank",
      icon: "/checkout/svg/netbanking/PNB.svg",
    },
    {
      id: "CanaraBank",
      name: "Canara Bank",
      icon: "/checkout/svg/netbanking/Canara-Bank.svg",
    },
    {
      id: "UnionBankofIndia",
      name: "Union Bank of India",
      icon: "/checkout/svg/netbanking/UBI.svg",
    },
    { id: "IDBIBank", name: "IDBI Bank", icon: "/checkout/svg/netbanking/IDBI.svg" },
  ],

  wallets: [
    {
      id: "Airtel",
      label: "Airtel",
      cssClass: "airtel-logo-wallet",
      requiresProceed: false,
      requiresMobileInput: false,
    },
    {
      id: "Paytm",
      label: "Paytm",
      cssClass: "paytm-logo-wallet",
      requiresProceed: false,
      requiresMobileInput: false,
    },
    {
      id: "Mobikwik",
      label: "Mobikwik",
      cssClass: "mobikwik",
      requiresProceed: false,
      requiresMobileInput: false,
    },
    {
      id: "OlaMoney",
      label: "OlaMoney(Postpaid-Wallet)",
      cssClass: "olamoney",
      requiresProceed: true,
      requiresMobileInput: true,
    },
    {
      id: "JioMoney",
      label: "JioMoney",
      cssClass: "jiomoney",
      requiresProceed: false,
      requiresMobileInput: false,
    },
    {
      id: "FreeCharge",
      label: "FreeCharge",
      cssClass: "freecharge",
      requiresProceed: false,
      requiresMobileInput: false,
    },
    {
      id: "GoCard",
      label: "Go Card",
      cssClass: "go-card",
      requiresProceed: false,
      requiresMobileInput: false,
    },
    {
      id: "ICICIPockets",
      label: "ICICI Pockets",
      cssClass: "icici-pockets",
      requiresProceed: true,
      requiresMobileInput: true,
    },
    {
      id: "ItzCash",
      label: "Itz Cash Card",
      cssClass: "itz-cash-card",
      requiresProceed: false,
      requiresMobileInput: false,
    },
    {
      id: "MoneyOnMobile",
      label: "Money on Mobile",
      cssClass: "money-on-mobile",
      requiresProceed: true,
      requiresMobileInput: true,
    },
    {
      id: "PayCash",
      label: "PayCash Card",
      cssClass: "paycash-card",
      requiresProceed: true,
      requiresMobileInput: true,
    },
    {
      id: "MobileWallet",
      label: "The Mobile Wallet",
      cssClass: "the-mobile-wallet",
      requiresProceed: true,
      requiresMobileInput: false,
    },
    {
      id: "VodafoneMPesa",
      label: "Vodafone M-Pesa",
      cssClass: "vodafone-m-pesa",
      requiresProceed: true,
      requiresMobileInput: true,
    },
    {
      id: "YESBank",
      label: "YES Bank",
      cssClass: "yes-bank",
      requiresProceed: false,
      requiresMobileInput: false,
    },
  ],

  emiOptions: [
    {
      id: "credit-card-emi",
      label: "Credit Card EMI",
      step: "credit-card-emi",
      emiText: "No Cost EMI starting at ₹99,999.99/month",
      icons: [
        "/checkout/svg/netbanking/SBI.svg",
        "/checkout/svg/netbanking/Axis.svg",
        "/checkout/svg/netbanking/HDFC.svg",
      ],
    },
    {
      id: "debit-card-emi",
      label: "Debit Card EMI",
      step: "debit-card-emi",
      emiText: "EMI starting at ₹99,999.99/month",
      icons: ["/checkout/svg/netbanking/HDFC.svg", "/checkout/svg/netbanking/ICICI.svg"],
    },
    {
      id: "no-cost-emi",
      label: "No Cost EMI",
      step: "no-cost-emi",
      emiText: "No Cost EMI starting at ₹99,999.99/month",
      icons: ["/checkout/svg/netbanking/SBI.svg", "/checkout/svg/netbanking/Axis.svg"],
    },
    {
      id: "cardless-emi",
      label: "Cardless EMI",
      step: "cardless-emi",
      emiText: "No EMI offers available",
      icons: ["/checkout/images/emi/instacred.png"],
    },
  ],

  payLaterOptions: [
    {
      id: "flexipay",
      label: "FlexiPay",
      cssClass: "flexipay-logo",
      requiresCard: true,
      btnTarget: "pay-later-otp-flexipay",
    },
    {
      id: "lazypay",
      label: "LazyPay",
      cssClass: "lazypay-logo",
      requiresCard: false,
      btnTarget: "pay-later-otp-lazypay",
    },
    {
      id: "simplpay",
      label: "SimplPay",
      cssClass: "simpl-pay-logo",
      requiresCard: false,
      btnTarget: "pay-later-otp-simplpay",
    },
    {
      id: "m2p",
      label: "M2P Pay",
      cssClass: "m2p-pay-logo",
      requiresCard: false,
      btnTarget: "pay-later-otp-m2p",
    },
  ],



  neftRtgs: {
    title: "NEFT/RTGS",
    subtitle: "Select NEFT/RTGS",
    howToPayTitle: "How to pay using Neft/rtgs",
    selectAnotherBankLabel: "Select another bank",
    selectBankError: "Please Select bank",
    featuredBanks: [
      {
        id: "ICICIBank",
        label: "ICICI Bank",
        shortLabel: "ICICI",
        icon: "/checkout/svg/netbanking/ICICI.svg",
      },
      {
        id: "HDFCBank",
        label: "HDFC Bank",
        shortLabel: "HDFC",
        icon: "/checkout/svg/netbanking/HDFC.svg",
      },
      {
        id: "BankofIndia",
        label: "Bank of India",
        shortLabel: "BOI",
        icon: "/checkout/svg/netbanking/BOI.svg",
      },
      {
        id: "AxisBank",
        label: "Axis Bank",
        shortLabel: "Axis",
        icon: "/checkout/svg/netbanking/Axis.svg",
      },
      {
        id: "StateBankofIndia",
        label: "State Bank of India",
        shortLabel: "SBI",
        icon: "/checkout/svg/netbanking/SBI.svg",
      },
      {
        id: "KotakMahindraBank",
        label: "Kotak Mahindra Bank",
        shortLabel: "Kotak",
        icon: "/checkout/svg/netbanking/Kotak.svg",
      },
    ],
    beneficiary: {
      dataHeading: "Online via Netbanking",
      stepOne: "1. Login to Netbanking and add Beneficiary Details",
      stepTwo: "2. Transfer amount to the added Beneficiary",
      noteTitle: "Important Note",
      loginUrl: "https://retail.onlinesbi.sbi/retail/login.htm",
      loginLabel: "Login to your Bank",
      offlineChallanUrl: "templates/offline-challan/offline-challan.pdf",
      offlineChallanText: "Download",
      paymentRows: [
        {
          id: "accountNumber",
          label: "Account Number",
          value: "46665 63447 92038 54123",
        },
        { id: "ifsc", label: "IFSC Code", value: "ICICI0000104" },
        {
          id: "bankName",
          label: "Bank Name",
          value: "ICICI Bank, Santacruz, Mumbai",
        },
        {
          id: "beneficiaryName",
          label: "Beneficiary Name",
          value: "ABC Farms",
        },
        { id: "accountType", label: "Account Type", value: "Current Account" },
      ],
      notes: [
        "For OFFLINE PAYMENT, download & print the challan. Visit your bank branch with the printed challan and make payment to the stated beneficiary by March 10, 2021.",
        "Note: We have also sent above details to your email ID.",
      ],
    },
  },

  enach: {
    amount: "₹ 11,600.00",
    frequency: "Monthly",
    scheduleDate: "3/2/2021",
    expiryDate: "3/2/2022",
    merchantName: "Merchant Name",
  },

  defaultCountry: {
    code: "IN",
    dialCode: "+91",
    flag: "/checkout/svg/flag/in.svg",
    name: "India",
  },
  
  emiBankPlans: {
    "credit-card-emi": [
      {
        id: "StateBankofIndia",
        name: "State Bank of India",
        icon: "/checkout/svg/netbanking/SBI.svg",
        emiText: "EMI starting at ₹1,999.17/month",
        hasNoCost: true,
        plans: [
          { tenure: 3, rate: "16%", monthly: "₹3,998.34", interest: "₹321.28", total: "₹11,995.00", principal: "₹11,995.00", isNoCost: true },
          { tenure: 6, rate: "16%", monthly: "₹1,999.17", interest: "₹565.95", total: "₹11,995.00", principal: "₹11,995.00", isNoCost: true },
          { tenure: 9, rate: "16%", monthly: "₹1,423.20", interest: "₹812.00", total: "₹12,807.00", principal: "₹11,995.00", isNoCost: false },
          { tenure: 12, rate: "16%", monthly: "₹1,088.32", interest: "₹1,064.80", total: "₹13,059.80", principal: "₹11,995.00", isNoCost: false },
          { tenure: 18, rate: "16%", monthly: "₹753.97", interest: "₹1,576.34", total: "₹13,571.34", principal: "₹11,995.00", isNoCost: false },
        ]
      },
      {
        id: "AxisBank",
        name: "Axis Bank",
        icon: "/checkout/svg/netbanking/Axis.svg",
        emiText: "EMI starting at ₹1,999.17/month",
        hasNoCost: true,
        plans: [
          { tenure: 3, rate: "16%", monthly: "₹3,998.34", interest: "₹321.28", total: "₹11,995.00", principal: "₹11,995.00", isNoCost: true },
          { tenure: 6, rate: "16%", monthly: "₹1,999.17", interest: "₹565.95", total: "₹11,995.00", principal: "₹11,995.00", isNoCost: true },
          { tenure: 9, rate: "16%", monthly: "₹1,423.20", interest: "₹812.00", total: "₹12,807.00", principal: "₹11,995.00", isNoCost: false },
          { tenure: 12, rate: "16%", monthly: "₹1,088.32", interest: "₹1,064.80", total: "₹13,059.80", principal: "₹11,995.00", isNoCost: false },
          { tenure: 18, rate: "16%", monthly: "₹753.97", interest: "₹1,576.34", total: "₹13,571.34", principal: "₹11,995.00", isNoCost: false },
        ]
      },
      {
        id: "HDFCBank",
        name: "HDFC Bank",
        icon: "/checkout/svg/netbanking/HDFC.svg",
        emiText: "EMI starting at ₹ 753.97/month",
        hasNoCost: false,
        plans: [
          { tenure: 3, rate: "16%", monthly: "₹4,105.43", interest: "₹321.28", total: "₹12,316.28", principal: "₹11,995.00", isNoCost: false },
          { tenure: 6, rate: "16%", monthly: "₹2,093.50", interest: "₹565.95", total: "₹12,520.95", principal: "₹11,995.00", isNoCost: false },
          { tenure: 9, rate: "16%", monthly: "₹1,423.20", interest: "₹812.00", total: "₹12,807.00", principal: "₹11,995.00", isNoCost: false },
          { tenure: 12, rate: "16%", monthly: "₹1,088.32", interest: "₹1,064.80", total: "₹13,059.80", principal: "₹11,995.00", isNoCost: false },
          { tenure: 18, rate: "16%", monthly: "₹753.97", interest: "₹1,576.34", total: "₹13,571.34", principal: "₹11,995.00", isNoCost: false },
        ]
      },
      {
        id: "ICICIBank",
        name: "ICICI Bank",
        icon: "/checkout/svg/netbanking/ICICI.svg",
        emiText: "EMI starting at ₹ 753.97/month",
        hasNoCost: false,
        plans: [
          { tenure: 3, rate: "16%", monthly: "₹4,105.43", interest: "₹321.28", total: "₹12,316.28", principal: "₹11,995.00", isNoCost: false },
          { tenure: 6, rate: "16%", monthly: "₹2,093.50", interest: "₹565.95", total: "₹12,520.95", principal: "₹11,995.00", isNoCost: false },
          { tenure: 9, rate: "16%", monthly: "₹1,423.20", interest: "₹812.00", total: "₹12,807.00", principal: "₹11,995.00", isNoCost: false },
          { tenure: 12, rate: "16%", monthly: "₹1,088.32", interest: "₹1,064.80", total: "₹13,059.80", principal: "₹11,995.00", isNoCost: false },
          { tenure: 18, rate: "16%", monthly: "₹753.97", interest: "₹1,576.34", total: "₹13,571.34", principal: "₹11,995.00", isNoCost: false },
        ]
      },
      {
        id: "BankofBaroda",
        name: "Bank of Baroda",
        icon: "/checkout/svg/netbanking/BOB.svg",
        emiText: "EMI starting at ₹ 753.97/month",
        hasNoCost: false,
        plans: [
          { tenure: 3, rate: "16%", monthly: "₹4,105.43", interest: "₹321.28", total: "₹12,316.28", principal: "₹11,995.00", isNoCost: false },
          { tenure: 6, rate: "16%", monthly: "₹2,093.50", interest: "₹565.95", total: "₹12,520.95", principal: "₹11,995.00", isNoCost: false },
          { tenure: 9, rate: "16%", monthly: "₹1,423.20", interest: "₹812.00", total: "₹12,807.00", principal: "₹11,995.00", isNoCost: false },
          { tenure: 12, rate: "16%", monthly: "₹1,088.32", interest: "₹1,064.80", total: "₹13,059.80", principal: "₹11,995.00", isNoCost: false },
          { tenure: 18, rate: "16%", monthly: "₹753.97", interest: "₹1,576.34", total: "₹13,571.34", principal: "₹11,995.00", isNoCost: false },
        ]
      }
    ],
    "debit-card-emi": [
      {
        id: "HDFCBank",
        name: "HDFC Bank",
        icon: "/checkout/svg/netbanking/HDFC.svg",
        emiText: "EMI starting at ₹ 753.97/month",
        requiresForm: true,
        plans: [
          { tenure: 3, rate: "16%", monthly: "₹4,105.43", interest: "₹321.28", total: "₹12,316.28", principal: "₹11,995.00", isNoCost: false },
          { tenure: 6, rate: "16%", monthly: "₹2,093.50", interest: "₹565.95", total: "₹12,520.95", principal: "₹11,995.00", isNoCost: false },
          { tenure: 9, rate: "16%", monthly: "₹1,423.20", interest: "₹812.00", total: "₹12,807.00", principal: "₹11,995.00", isNoCost: false },
          { tenure: 12, rate: "16%", monthly: "₹1,088.32", interest: "₹1,064.80", total: "₹13,059.80", principal: "₹11,995.00", isNoCost: false },
          { tenure: 18, rate: "16%", monthly: "₹753.97", interest: "₹1,576.34", total: "₹13,571.34", principal: "₹11,995.00", isNoCost: false },
        ]
      },
      {
        id: "ICICIBank",
        name: "ICICI Bank",
        icon: "/checkout/svg/netbanking/ICICI.svg",
        emiText: "EMI starting at ₹ 753.97/month",
        requiresForm: false,
        plans: [
          { tenure: 3, rate: "16%", monthly: "₹4,105.43", interest: "₹321.28", total: "₹12,316.28", principal: "₹11,995.00", isNoCost: false },
          { tenure: 6, rate: "16%", monthly: "₹2,093.50", interest: "₹565.95", total: "₹12,520.95", principal: "₹11,995.00", isNoCost: false },
          { tenure: 9, rate: "16%", monthly: "₹1,423.20", interest: "₹812.00", total: "₹12,807.00", principal: "₹11,995.00", isNoCost: false },
          { tenure: 12, rate: "16%", monthly: "₹1,088.32", interest: "₹1,064.80", total: "₹13,059.80", principal: "₹11,995.00", isNoCost: false },
          { tenure: 18, rate: "16%", monthly: "₹753.97", interest: "₹1,576.34", total: "₹13,571.34", principal: "₹11,995.00", isNoCost: false },
        ]
      }
    ],
    "no-cost-emi": [
      {
        id: "StateBankofIndia",
        name: "State Bank of India",
        icon: "/checkout/svg/netbanking/SBI.svg",
        emiText: "EMI starting at ₹1,999.17/month",
        hasNoCost: true,
        plans: [
          { tenure: 3, rate: "16%", monthly: "₹3,998.34", interest: "₹321.28", total: "₹11,995.00", principal: "₹11,995.00", isNoCost: true },
          { tenure: 6, rate: "16%", monthly: "₹1,999.17", interest: "₹565.95", total: "₹11,995.00", principal: "₹11,995.00", isNoCost: true },
          { tenure: 9, rate: "16%", monthly: "₹1,423.20", interest: "₹812.00", total: "₹12,807.00", principal: "₹11,995.00", isNoCost: false },
          { tenure: 12, rate: "16%", monthly: "₹1,088.32", interest: "₹1,064.80", total: "₹13,059.80", principal: "₹11,995.00", isNoCost: false },
          { tenure: 18, rate: "16%", monthly: "₹753.97", interest: "₹1,576.34", total: "₹13,571.34", principal: "₹11,995.00", isNoCost: false },
        ]
      },
      {
        id: "AxisBank",
        name: "Axis Bank",
        icon: "/checkout/svg/netbanking/Axis.svg",
        emiText: "EMI starting at ₹1,999.17/month",
        hasNoCost: true,
        plans: [
          { tenure: 3, rate: "16%", monthly: "₹3,998.34", interest: "₹321.28", total: "₹11,995.00", principal: "₹11,995.00", isNoCost: true },
          { tenure: 6, rate: "16%", monthly: "₹1,999.17", interest: "₹565.95", total: "₹11,995.00", principal: "₹11,995.00", isNoCost: true },
          { tenure: 9, rate: "16%", monthly: "₹1,423.20", interest: "₹812.00", total: "₹12,807.00", principal: "₹11,995.00", isNoCost: false },
          { tenure: 12, rate: "16%", monthly: "₹1,088.32", interest: "₹1,064.80", total: "₹13,059.80", principal: "₹11,995.00", isNoCost: false },
          { tenure: 18, rate: "16%", monthly: "₹753.97", interest: "₹1,576.34", total: "₹13,571.34", principal: "₹11,995.00", isNoCost: false },
        ]
      }
    ],
    "cardless-emi": [
      {
        id: "InstaCred",
        name: "InstaCred",
        icon: "/checkout/svg/emi/instacred.png",
        requiresMobile: true,
        banks: [
          {
            id: "StateBankofIndia",
            name: "State Bank of India",
            icon: "/checkout/svg/netbanking/SBI.svg",
            emiText: "EMI starting at ₹1,999.17/month",
            plans: [
              { tenure: 3, rate: "16%", monthly: "₹3,998.34", interest: "₹321.28", total: "₹11,995.00", principal: "₹11,995.00", isNoCost: true },
              { tenure: 6, rate: "16%", monthly: "₹1,999.17", interest: "₹565.95", total: "₹11,995.00", principal: "₹11,995.00", isNoCost: true },
            ]
          }
        ]
      }
    ]
  }
};

const getShortMerchantName = (name) => {
  if (!name) return defaultSessionConfig.merchant.nameShort;
  return name.length > 30 ? `${name.slice(0, 27)}...` : name;
};

export const mapApiResponseToSessionConfig = (apiData = {}) => {
  const merchantName = pickFirst(
    apiData.merchant_name,
    apiData.merchantName,
    apiData.merchant?.name
  );

  const orderAmount = pickFirst(
    apiData.amount,
    apiData.order_amount,
    apiData.order_amt,
    apiData.mer_amount,
    apiData.order?.amount
  );

  const currency = pickFirst(
    apiData.currency,
    apiData.order?.currency
  );

  return {
    merchant: {
      ...defaultSessionConfig.merchant,
      name: merchantName || defaultSessionConfig.merchant.name,
      nameShort: getShortMerchantName(merchantName || defaultSessionConfig.merchant.name),
      logo: pickFirst(
        apiData.merchant_logo,
        apiData.merchantLogo,
        apiData.merchant?.logo,
        defaultSessionConfig.merchant.logo
      ),
      securedBy: pickFirst(
        apiData.secured_by,
        apiData.securedBy,
        defaultSessionConfig.merchant.securedBy
      ),
    },
    order: {
      ...defaultSessionConfig.order,
      orderId: pickFirst(
        apiData.order_id,
        apiData.order_no,
        apiData.orderNo,
        apiData.order?.orderId,
        defaultSessionConfig.order.orderId
      ),
      bookingId: pickFirst(
        apiData.booking_id,
        apiData.bookingId,
        apiData.reference_no,
        apiData.order?.bookingId,
        defaultSessionConfig.order.bookingId
      ),
      amount: isPresent(orderAmount) ? String(orderAmount) : defaultSessionConfig.order.amount,
      currency: currency || defaultSessionConfig.order.currency,
      currencySymbol: pickFirst(
        apiData.currency_symbol,
        apiData.currencySymbol,
        currency === 'INR' ? '₹' : undefined,
        defaultSessionConfig.order.currencySymbol
      ),
    },
    session: {
      ...defaultSessionConfig.session,
      expiresInSeconds: Number(
        pickFirst(
          apiData.expires_in_seconds,
          apiData.expiresInSeconds,
          apiData.session_expiry,
          apiData.session?.expiresInSeconds,
          defaultSessionConfig.session.expiresInSeconds
        )
      ),
    },
    languages: toArray(
      pickFirst(apiData.languages, apiData.langs),
      defaultSessionConfig.languages
    ),
    defaultLanguage: pickFirst(
      apiData.default_language,
      apiData.defaultLanguage,
      defaultSessionConfig.defaultLanguage
    ),
    enach: {
      ...defaultSessionConfig.enach,
      amount: pickFirst(apiData.enach_amount, apiData.enach?.amount, defaultSessionConfig.enach.amount),
      frequency: pickFirst(apiData.enach_frequency, apiData.enach?.frequency, defaultSessionConfig.enach.frequency),
      scheduleDate: pickFirst(apiData.schedule_date, apiData.enach?.scheduleDate, defaultSessionConfig.enach.scheduleDate),
      expiryDate: pickFirst(apiData.expiry_date, apiData.enach?.expiryDate, defaultSessionConfig.enach.expiryDate),
      merchantName: merchantName || defaultSessionConfig.enach.merchantName,
    },
    defaultCountry: {
      ...defaultSessionConfig.defaultCountry,
      code: pickFirst(apiData.country_code, apiData.country?.code, defaultSessionConfig.defaultCountry.code),
      dialCode: pickFirst(apiData.dial_code, apiData.country?.dialCode, defaultSessionConfig.defaultCountry.dialCode),
      name: pickFirst(apiData.country_name, apiData.country?.name, defaultSessionConfig.defaultCountry.name),
      flag: pickFirst(apiData.country_flag, apiData.country?.flag, defaultSessionConfig.defaultCountry.flag),
    },
  };
};

export const getSessionConfig = (apiData = {}) => ({
  ...defaultSessionConfig,
  ...mapApiResponseToSessionConfig(apiData),
});

export const sessionConfig = defaultSessionConfig;
