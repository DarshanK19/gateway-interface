# Language Translation Debug Guide

## Issues Fixed

### 1. **Missing Translation Keys in `defaultLabels`**
   - **Problem**: `mins`, `order_id`, and `booking_id` were missing from `defaultLabels` in `useLabels.js`
   - **Solution**: Added all three keys with EN and HI translations
   - **File**: `src/hooks/useLabels.js`

### 2. **Language Case Sensitivity**
   - **Problem**: Session data sends languages as uppercase (e.g., 'EN', 'HI') but store normalizes to lowercase
   - **Solution**: 
     - Updated `setLanguage()` in `CheckoutContext.jsx` to normalize to lowercase
     - Updated `LanguageSelector.jsx` to normalize language codes
     - Updated MerchantInfo modal to normalize `supportedLanguages` before comparing
   - **Files**: 
     - `src/context/CheckoutContext.jsx`
     - `src/components/language/LanguageSelector/LanguageSelector.jsx`
     - `src/components/MerchantInfo/MerchantInfo/MerchantInfo.jsx`

### 3. **i18n Integration**
   - **Problem**: `useLabels` wasn't using i18n as fallback
   - **Solution**: Added `useTranslation()` import and fallback in `getLabel()`
   - **File**: `src/hooks/useLabels.js`

## Testing Steps

### Step 1: Start the app
```bash
npm run dev
```

### Step 2: Open browser console and test language switching
```javascript
// Check store language
console.log('Store language:', store.language);

// Check i18n language
console.log('i18n language:', i18n.language);

// Test getLabel
console.log('Order ID:', getLabel('order_id'));
console.log('Booking ID:', getLabel('booking_id'));
```

### Step 3: Verify UI changes
1. Select language from header dropdown (EN → HI)
2. Confirm that:
   - ✅ Booking ID label changes to "बुकिंग आईडी"
   - ✅ Order ID label changes to "ऑर्डर आईडी"
   - ✅ Session expired message shows "सत्र समाप्त"
   - ✅ Timer shows "मिनट" instead of "mins"

### Step 4: Test from modal
1. Click language dropdown in header (timer area)
2. Select HI from modal
3. Verify all labels update immediately

## Translation Keys Reference

```javascript
// English → Hindi mappings
{
  pay_now: 'Pay Now' → 'भुगतान करें',
  processing: 'Processing...' → 'प्रोसेस हो रहा है...',
  mins: 'mins' → 'मिनट',
  session_expired: 'Session Expired' → 'सत्र समाप्त',
  restart_checkout: 'Restart Checkout' → 'चेकआउट पुनः प्रारंभ करें',
  secure_checkout: 'Secure Checkout' → 'सुरक्षित चेकआउट',
  order_id: 'Order ID' → 'ऑर्डर आईडी',
  booking_id: 'Booking ID' → 'बुकिंग आईडी',
}
```

## Flow Diagram

```
User selects language from dropdown
    ↓
LanguageSelector.handleChange() normalizes to lowercase ('hi')
    ↓
Updates store: setLanguage('hi')
    ↓
Updates i18n: i18n.changeLanguage('hi')
    ↓
MerchantInfo/MerchantHeader components re-render (consume store.language)
    ↓
useLabels() returns translations from defaultLabels['key']['hi']
    ↓
UI displays: "बुकिंग आईडी: <value>"
```

## If Still Not Working

1. **Clear browser cache**: Hard refresh (Ctrl+Shift+R)
2. **Check console for errors**: Look for i18n initialization errors
3. **Verify store updates**: Add console.log in `useLabels` hook
4. **Check HTML renders**: Inspect element to see if it shows key or translation
