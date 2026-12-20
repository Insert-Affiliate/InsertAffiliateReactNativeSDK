# InsertAffiliateReactNative SDK

![Version](https://img.shields.io/badge/version-1.0.0-brightgreen) ![React Native](https://img.shields.io/badge/React%20Native-0.60%2B-blue) ![Platform](https://img.shields.io/badge/platform-iOS%20%7C%20Android-lightgrey)

The official React Native SDK for [Insert Affiliate](https://insertaffiliate.com) - track affiliate-driven in-app purchases and reward your partners automatically.

**What does this SDK do?** It connects your React Native app to Insert Affiliate's platform, enabling you to track which affiliates drive subscriptions and automatically pay them commissions when users make in-app purchases.

## Table of Contents

- [Quick Start (5 Minutes)](#-quick-start-5-minutes)
- [Essential Setup](#%EF%B8%8F-essential-setup)
  - [1. Initialize the SDK](#1-initialize-the-sdk)
  - [2. Configure In-App Purchase Verification](#2-configure-in-app-purchase-verification)
  - [3. Set Up Deep Linking](#3-set-up-deep-linking)
- [Verify Your Integration](#-verify-your-integration)
- [Advanced Features](#-advanced-features)
- [In-App Referrals](#-in-app-referrals)
- [Troubleshooting](#-troubleshooting)
- [Support](#-support)

---

## 🚀 Quick Start (5 Minutes)

Get up and running with minimal code to validate the SDK works before tackling IAP and deep linking setup.

### Prerequisites

- **React Native 0.60+**
- **iOS 13.0+** / **Android API 21+**
- **Company Code** from your [Insert Affiliate dashboard](https://app.insertaffiliate.com/settings)

### Installation

**Step 1:** Install the SDK package

```bash
npm install insert-affiliate-react-native-sdk
```

**Step 2:** Install required peer dependencies

```bash
npm install @react-native-async-storage/async-storage @react-native-clipboard/clipboard @react-native-community/netinfo react-native-device-info axios
```

**Step 3:** Install iOS pods (iOS only)

For **bare React Native** projects:
```bash
cd ios && pod install && cd ..
```

For **Expo managed workflow**: Skip this step - pods are installed automatically when you run `npx expo prebuild` or `npx expo run:ios`.

### Your First Integration

**In `index.js`** - Wrap your app with the provider:

```javascript
import React from 'react';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import { DeepLinkIapProvider } from 'insert-affiliate-react-native-sdk';

const RootComponent = () => {
  return (
    <DeepLinkIapProvider>
      <App />
    </DeepLinkIapProvider>
  );
};

AppRegistry.registerComponent(appName, () => RootComponent);
```

**In `App.tsx`** - Initialize the SDK:

```javascript
import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import { useDeepLinkIapProvider } from 'insert-affiliate-react-native-sdk';

const App = () => {
  const { initialize, isInitialized } = useDeepLinkIapProvider();

  useEffect(() => {
    if (!isInitialized) {
      initialize(
        "YOUR_COMPANY_CODE",  // Get from https://app.insertaffiliate.com/settings
        true                   // Enable verbose logging for setup
      );
    }
  }, [initialize, isInitialized]);

  return (
    <View>
      <Text>My App</Text>
    </View>
  );
};

export default App;
```

**Expected Console Output:**

When the SDK initializes successfully, you'll see:

```
[Insert Affiliate] SDK initialized with company code: YOUR_COMPANY_CODE
[Insert Affiliate] [VERBOSE] SDK marked as initialized
```

**If you see these logs, the SDK is working!** Now proceed to Essential Setup below.

**Important:** Disable verbose logging in production by setting the second parameter to `false`.

---

## ⚙️ Essential Setup

Complete these three required steps to start tracking affiliate-driven purchases.

### 1. Initialize the SDK

You've already done basic initialization above. Here are additional options:

#### Basic Initialization (Recommended for Getting Started)

```javascript
initialize("YOUR_COMPANY_CODE", true);  // verbose logging enabled
```

<details>
<summary><strong>Advanced Initialization Options</strong> (click to expand)</summary>

```javascript
initialize(
  "YOUR_COMPANY_CODE",
  true,    // verboseLogging - Enable for debugging (disable in production)
  true,    // insertLinksEnabled - Enable Insert Links (Insert Affiliate's built-in deep linking)
  true,    // insertLinksClipboardEnabled - Enable clipboard attribution (triggers permission prompt)
  604800,  // affiliateAttributionActiveTime - 7 days attribution timeout in seconds
  true,    // preventAffiliateTransfer - Protect original affiliate from being replaced
  false    // insertLinksClipboardOnly - Match by clipboard only, with no device details sent
);
```

**Parameters:**
- `verboseLogging`: Shows detailed logs for debugging (disable in production)
- `insertLinksEnabled`: Set to `true` if using Insert Links, `false` if using Branch/AppsFlyer
- `insertLinksClipboardEnabled`: Enables clipboard-based attribution for Insert Links
  - Improves attribution accuracy when deep linking fails
  - iOS will show a permission prompt: "[Your App] would like to paste from [App Name]"
- `affiliateAttributionActiveTime`: How long affiliate attribution lasts in seconds (omit for no timeout)
- `preventAffiliateTransfer`: When `true`, prevents a new affiliate link from overwriting an existing affiliate attribution (defaults to `false`)
  - Use this to ensure the first affiliate who acquired the user always gets credit
  - New affiliate links will be silently ignored if the user already has an affiliate
- `insertLinksClipboardOnly`: When `true`, installs from Insert Links on iOS are matched only by the ID copied to the clipboard (default: `false`)
  - The SDK doesn't collect or send device details. It sends the clipboard ID, or nothing if there isn't one
  - It turns on clipboard access by itself, so iOS shows the same paste prompt
  - If the ID isn't on the clipboard, for example because the user declines the paste, the install can't be matched from the link
  - To stop your links collecting visitor details too, turn on **Match installs by the clipboard ID only** in your [dashboard settings](https://app.insertaffiliate.com/settings) once this version of your app is live

</details>

---

### 2. Configure In-App Purchase Verification

**Insert Affiliate requires a receipt verification method to validate purchases.** Choose **ONE** of the following:

| Method | Best For | Setup Time | Complexity |
|--------|----------|------------|------------|
| [**RevenueCat**](#option-1-revenuecat-recommended) | Most developers, managed infrastructure | ~10 min | Simple |
| [**Adapty**](#option-2-adapty) | Paywall A/B testing, analytics | ~10 min | Simple |
| [**Iaptic**](#option-3-iaptic) | Custom requirements, direct control | ~15 min | Medium |
| [**App Store Direct**](#option-4-app-store-direct) | No 3rd party fees (iOS) | ~20 min | Medium |
| [**Google Play Direct**](#option-5-google-play-direct) | No 3rd party fees (Android) | ~20 min | Medium |

<details open>
<summary><h4>Option 1: RevenueCat (Recommended)</h4></summary>

**Step 1: Code Setup**

Complete the [RevenueCat SDK installation](https://www.revenuecat.com/docs/getting-started/installation/reactnative) first, then add to your `App.tsx`:

```javascript
import React, { useEffect } from 'react';
import { AppState } from 'react-native';
import Purchases from 'react-native-purchases';
import { useDeepLinkIapProvider } from 'insert-affiliate-react-native-sdk';

const App = () => {
  const {
    initialize,
    isInitialized,
    setInsertAffiliateIdentifierChangeCallback,
    isAffiliateAttributionValid,
    getAffiliateExpiryTimestamp
  } = useDeepLinkIapProvider();

  useEffect(() => {
    if (!isInitialized) {
      initialize("YOUR_COMPANY_CODE");
    }
  }, [initialize, isInitialized]);

  // Set RevenueCat attributes when affiliate identifier changes
  // Note: Use preventAffiliateTransfer in initialize() to block affiliate changes in the SDK
  useEffect(() => {
    setInsertAffiliateIdentifierChangeCallback(async (identifier, offerCode) => {
      if (identifier) {
        // OPTIONAL: Prevent attribution for existing subscribers
        // Uncomment to ensure affiliates only earn from users they actually brought:
        // const customerInfo = await Purchases.getCustomerInfo();
        // const hasActiveEntitlement = Object.keys(customerInfo.entitlements.active).length > 0;
        // if (hasActiveEntitlement) return; // User already subscribed, don't attribute

        // Sync affiliate to RevenueCat
        await Purchases.setAttributes({
          "insert_affiliate": identifier,
          "affiliateOfferCode": offerCode || "",  // For RevenueCat Targeting
          "insert_timedout": ""  // Clear timeout flag on new attribution
        });
        await Purchases.syncAttributesAndOfferingsIfNeeded();
      }
    });

    return () => setInsertAffiliateIdentifierChangeCallback(null);
  }, [setInsertAffiliateIdentifierChangeCallback]);

  // Handle expired attribution - clear offer code and set timeout timestamp
  // NOTE: insert_affiliate is preserved for renewal webhook attribution
  // insert_timedout stores the TIMESTAMP when attribution expired (storedDate + timeout)
  // Webhook compares this against purchase dates to determine if purchases should be attributed:
  // - Purchases made BEFORE timeout → attributed (initial + all renewals)
  // - Purchases made AFTER timeout → not attributed (initial + all renewals)
  useEffect(() => {
    if (!isInitialized) return;

    const clearExpiredAffiliation = async () => {
      const isValid = await isAffiliateAttributionValid();
      if (!isValid) {
        const expiryTimestamp = await getAffiliateExpiryTimestamp();
        if (!expiryTimestamp) return; // No timeout configured

        await Purchases.setAttributes({
          "affiliateOfferCode": "",
          "insert_timedout": expiryTimestamp.toString()
        });
        await Purchases.syncAttributesAndOfferingsIfNeeded();
      }
    };

    // Check on app initialization
    clearExpiredAffiliation();

    // Check when app returns to foreground
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        clearExpiredAffiliation();
      }
    });

    return () => subscription?.remove();
  }, [isInitialized, isAffiliateAttributionValid, getAffiliateExpiryTimestamp]);

  return <YourAppContent />;
};
```

> **RevenueCat Targeting:** Use the `affiliateOfferCode` attribute in your [RevenueCat Targeting rules](https://www.revenuecat.com/docs/tools/targeting) to show different offerings to affiliates (e.g., extended free trials). Set a rule like `affiliateOfferCode is any of ["oneWeekFree", "twoWeeksFree"]` to target users with specific offer codes.

**Step 2: Webhook Setup**

1. In RevenueCat, [create a new webhook](https://www.revenuecat.com/docs/integrations/webhooks)
2. Configure webhook settings:
   - **Webhook URL**: `https://api.insertaffiliate.com/v1/api/revenuecat-webhook`
   - **Event Type**: "All events"
3. In your [Insert Affiliate dashboard](https://app.insertaffiliate.com/settings):
   - Set **In-App Purchase Verification** to `RevenueCat`
   - Copy the `RevenueCat Webhook Authentication Header` value
4. Back in RevenueCat webhook config:
   - Paste the authentication header value into the **Authorization header** field

**RevenueCat setup complete!** Now skip to [Step 3: Set Up Deep Linking](#3-set-up-deep-linking)

</details>

<details>
<summary><h4>Option 2: Adapty</h4></summary>

**Step 1: Install Adapty SDK**

```bash
npm install react-native-adapty
```

For **bare React Native**: Run `cd ios && pod install && cd ..`

For **Expo managed workflow**: Pods install automatically with `npx expo prebuild` or `npx expo run:ios`.

Complete the [Adapty SDK installation](https://adapty.io/docs/sdk-installation-reactnative) for any additional platform-specific setup.

**Step 2: Code Setup**

```javascript
import React, { useEffect, useRef } from 'react';
import { adapty } from 'react-native-adapty';
import { useDeepLinkIapProvider } from 'insert-affiliate-react-native-sdk';

const ADAPTY_PUBLIC_SDK_KEY = 'YOUR_ADAPTY_PUBLIC_SDK_KEY'; // From https://app.adapty.io/

const App = () => {
  const { initialize, isInitialized, setInsertAffiliateIdentifierChangeCallback } = useDeepLinkIapProvider();
  const adaptyActivationPromiseRef = useRef(null);

  // Initialize Adapty SDK
  useEffect(() => {
    const initAdapty = async () => {
      try {
        adaptyActivationPromiseRef.current = adapty.activate(ADAPTY_PUBLIC_SDK_KEY, {
          __ignoreActivationOnFastRefresh: __DEV__,
        });
        await adaptyActivationPromiseRef.current;
      } catch (error) {
        console.error('Failed to activate Adapty SDK:', error);
      }
    };

    if (!adaptyActivationPromiseRef.current) {
      initAdapty();
    }
  }, []);

  // Initialize Insert Affiliate SDK
  useEffect(() => {
    if (!isInitialized) {
      initialize("YOUR_COMPANY_CODE");
    }
  }, [initialize, isInitialized]);

  // Set Adapty attribute when affiliate identifier changes
  useEffect(() => {
    setInsertAffiliateIdentifierChangeCallback(async (identifier) => {
      if (identifier) {
        if (adaptyActivationPromiseRef.current) {
          try {
            // Wait for Adapty activation before updating profile
            await adaptyActivationPromiseRef.current;

            await adapty.updateProfile({
              codableCustomAttributes: {
                insert_affiliate: identifier,
              },
            });
          } catch (error) {
            console.error('Failed to update Adapty profile with affiliate identifier:', error);
          }
        } else {
          console.error('Adapty SDK is not initialized');
        }
      }
    });

    return () => setInsertAffiliateIdentifierChangeCallback(null);
  }, [setInsertAffiliateIdentifierChangeCallback]);

  return <YourAppContent />;
};
```

**Step 3: Webhook Setup**

1. In your [Insert Affiliate dashboard](https://app.insertaffiliate.com/settings):
   - Set **In-App Purchase Verification** to `Adapty`
   - Copy the **Adapty Webhook URL**
   - Copy the **Adapty Webhook Authorization Header** value

2. In the [Adapty Dashboard](https://app.adapty.io/integrations):
   - Navigate to **Integrations** → **Webhooks**
   - Set **Production URL** to the webhook URL from Insert Affiliate
   - Set **Sandbox URL** to the same webhook URL
   - Paste the authorization header value into **Authorization header value**
   - Enable these options:
     - **Exclude historical events**
     - **Send attribution**
     - **Send trial price**
     - **Send user attributes**
   - Save the configuration

**Step 4: Verify Integration**

To confirm the affiliate identifier is set correctly:
1. Go to [app.adapty.io/profiles/users](https://app.adapty.io/profiles/users)
2. Find the test user who made a purchase
3. Look for `insert_affiliate` in **Custom attributes** with format: `{SHORT_CODE}-{UUID}`

**Adapty setup complete!** Now skip to [Step 3: Set Up Deep Linking](#3-set-up-deep-linking)

</details>

<details>
<summary><h4>Option 3: Iaptic</h4></summary>

**Step 1: Code Setup**

Complete the [Iaptic account setup](https://www.iaptic.com/signup) first, then add to your component:

```javascript
import React, { useEffect, useState } from 'react';
import { useDeepLinkIapProvider } from 'insert-affiliate-react-native-sdk';
import { useIAP } from 'react-native-iap';

const App = () => {
  const { initialize, isInitialized, validatePurchaseWithIapticAPI } = useDeepLinkIapProvider();
  const { currentPurchase } = useIAP();

  useEffect(() => {
    if (!isInitialized) {
      initialize("YOUR_COMPANY_CODE");
    }
  }, [initialize, isInitialized]);

  // Validate purchases with Iaptic
  useEffect(() => {
    if (currentPurchase) {
      validatePurchaseWithIapticAPI(
        currentPurchase,
        'YOUR_IAPTIC_APP_ID',
        'YOUR_IAPTIC_APP_NAME',
        'YOUR_IAPTIC_PUBLIC_KEY'
      ).then((isValid) => {
        console.log(isValid ? "Purchase validated" : "Validation failed");
      });
    }
  }, [currentPurchase]);

  return <YourAppContent />;
};
```

Replace:
- `YOUR_IAPTIC_APP_ID` with your [Iaptic App ID](https://www.iaptic.com/account)
- `YOUR_IAPTIC_APP_NAME` with your [Iaptic App Name](https://www.iaptic.com/account)
- `YOUR_IAPTIC_PUBLIC_KEY` with your [Iaptic Public Key](https://www.iaptic.com/settings)

**Step 2: Webhook Setup**

1. Open [Insert Affiliate settings](https://app.insertaffiliate.com/settings):
   - Set the In-App Purchase Verification method to `Iaptic`
   - Copy the `Iaptic Webhook URL` and `Iaptic Webhook Sandbox URL`
2. Go to [Iaptic Settings](https://www.iaptic.com/settings):
   - Paste the Webhook URLs into the corresponding fields
   - Click **Save Settings**
3. Complete the [Iaptic App Store Server Notifications setup](https://www.iaptic.com/documentation/setup/ios-subscription-status-url)
4. Complete the [Iaptic Google Play Notifications setup](https://www.iaptic.com/documentation/setup/connect-with-google-publisher-api)

**Iaptic setup complete!** Now proceed to [Step 3: Set Up Deep Linking](#3-set-up-deep-linking)

</details>

<details>
<summary><h4>Option 4: App Store Direct</h4></summary>

**Step 1: Apple App Store Notification Setup**

Visit [our docs](https://docs.insertaffiliate.com/direct-store-purchase-integration#1-apple-app-store-server-notifications) and complete the required App Store Server to Server Notifications setup.

**Step 2: Implementing Purchases**

```javascript
import { Platform } from 'react-native';
import { useDeepLinkIapProvider } from 'insert-affiliate-react-native-sdk';
import { requestSubscription } from 'react-native-iap';

const { returnUserAccountTokenAndStoreExpectedTransaction } = useDeepLinkIapProvider();

const handleBuySubscription = async (product) => {
  try {
    let appAccountToken = null;

    if (Platform.OS === 'ios') {
      appAccountToken = await returnUserAccountTokenAndStoreExpectedTransaction();
    }

    await requestSubscription({
      sku: product.productId,
      ...(appAccountToken ? { applicationUsername: appAccountToken } : {}),
    });
  } catch (error) {
    console.error("Error processing subscription:", error);
  }
};
```

**App Store Direct setup complete!** Now proceed to [Step 3: Set Up Deep Linking](#3-set-up-deep-linking)

</details>

<details>
<summary><h4>Option 5: Google Play Direct</h4></summary>

**Step 1: RTDN Setup**

Visit [our docs](https://docs.insertaffiliate.com/direct-google-play-store-purchase-integration) and complete the required Real Time Developer Notifications setup.

**Step 2: Implementing Purchases**

```javascript
import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { useDeepLinkIapProvider } from 'insert-affiliate-react-native-sdk';
import { useIAP } from 'react-native-iap';

const App = () => {
  const { storeExpectedStoreTransaction } = useDeepLinkIapProvider();
  const { currentPurchase } = useIAP();

  useEffect(() => {
    if (currentPurchase && Platform.OS === 'android' && currentPurchase.purchaseToken) {
      storeExpectedStoreTransaction(currentPurchase.purchaseToken);
    }
  }, [currentPurchase, storeExpectedStoreTransaction]);

  return <YourAppContent />;
};
```

**Google Play Direct setup complete!** Now proceed to [Step 3: Set Up Deep Linking](#3-set-up-deep-linking)

</details>

---

### 3. Set Up Deep Linking

**Deep linking lets affiliates share unique links that track users to your app.** Choose **ONE** deep linking provider:

| Provider | Best For | Complexity | Setup Guide |
|----------|----------|------------|-------------|
| [**Insert Links**](#option-1-insert-links-simplest) | Simple setup, no 3rd party | Simple | [View](#option-1-insert-links-simplest) |
| [**Branch.io**](#option-2-branchio) | Robust attribution, deferred deep linking | Medium | [View](#option-2-branchio) |
| [**AppsFlyer**](#option-3-appsflyer) | Enterprise analytics, comprehensive attribution | Medium | [View](#option-3-appsflyer) |

<details open>
<summary><h4>Option 1: Insert Links (Simplest)</h4></summary>

Insert Links is Insert Affiliate's built-in deep linking solution - no third-party SDK required.

**Prerequisites:**
- Complete the [Insert Links setup](https://docs.insertaffiliate.com/insert-links) in the Insert Affiliate dashboard

**Step 1: Initialize with Insert Links enabled**

```javascript
useEffect(() => {
  if (!isInitialized) {
    initialize(
      "YOUR_COMPANY_CODE",
      true,   // verboseLogging
      true,   // insertLinksEnabled
      false   // insertLinksClipboardEnabled (set true for better attribution, triggers permission)
    );
  }
}, [initialize, isInitialized]);
```

**Step 2: Set up the identifier change callback**

Choose the example that matches your IAP verification platform:

**With RevenueCat:**

```javascript
import { useDeepLinkIapProvider } from 'insert-affiliate-react-native-sdk';
import Purchases from 'react-native-purchases';

const App = () => {
  const { setInsertAffiliateIdentifierChangeCallback } = useDeepLinkIapProvider();

  useEffect(() => {
    setInsertAffiliateIdentifierChangeCallback(async (identifier, offerCode) => {
      if (identifier) {
        await Purchases.setAttributes({
          "insert_affiliate": identifier,
          "affiliateOfferCode": offerCode || ""  // For RevenueCat Targeting
        });
        await Purchases.syncAttributesAndOfferingsIfNeeded();
      }
    });

    return () => setInsertAffiliateIdentifierChangeCallback(null);
  }, []);

  return <YourAppContent />;
};
```

> **Note:** For full RevenueCat integration with attribution timeout cleanup, see the [complete example in Option 1](#option-1-revenuecat-recommended) above.

**With Adapty:**

```javascript
import React, { useEffect, useRef } from 'react';
import { useDeepLinkIapProvider } from 'insert-affiliate-react-native-sdk';
import { adapty } from 'react-native-adapty';

const App = () => {
  const { setInsertAffiliateIdentifierChangeCallback } = useDeepLinkIapProvider();
  const adaptyActivationPromiseRef = useRef(null);

  // Initialize Adapty SDK (see Option 2: Adapty for full setup)
  useEffect(() => {
    const initAdapty = async () => {
      try {
        adaptyActivationPromiseRef.current = adapty.activate('YOUR_ADAPTY_PUBLIC_SDK_KEY', {
          __ignoreActivationOnFastRefresh: __DEV__,
        });
        await adaptyActivationPromiseRef.current;
      } catch (error) {
        console.error('Failed to activate Adapty SDK:', error);
      }
    };

    if (!adaptyActivationPromiseRef.current) {
      initAdapty();
    }
  }, []);

  useEffect(() => {
    setInsertAffiliateIdentifierChangeCallback(async (identifier) => {
      if (identifier && adaptyActivationPromiseRef.current) {
        try {
          await adaptyActivationPromiseRef.current;
          await adapty.updateProfile({
            codableCustomAttributes: {
              insert_affiliate: identifier,
            },
          });
        } catch (error) {
          console.error('Failed to update Adapty profile:', error);
        }
      }
    });

    return () => setInsertAffiliateIdentifierChangeCallback(null);
  }, [setInsertAffiliateIdentifierChangeCallback]);

  return <YourAppContent />;
};
```

**With Apphud:**

```javascript
import { useDeepLinkIapProvider } from 'insert-affiliate-react-native-sdk';
import Apphud from 'react-native-apphud';

const App = () => {
  const { setInsertAffiliateIdentifierChangeCallback } = useDeepLinkIapProvider();

  useEffect(() => {
    setInsertAffiliateIdentifierChangeCallback(async (identifier) => {
      if (identifier) {
        await Apphud.setUserProperty("insert_affiliate", identifier, false);
      }
    });

    return () => setInsertAffiliateIdentifierChangeCallback(null);
  }, []);

  return <YourAppContent />;
};
```

**With Iaptic:**

```javascript
import { useDeepLinkIapProvider } from 'insert-affiliate-react-native-sdk';
import InAppPurchase from 'react-native-iaptic';

const App = () => {
  const { setInsertAffiliateIdentifierChangeCallback } = useDeepLinkIapProvider();

  useEffect(() => {
    setInsertAffiliateIdentifierChangeCallback(async (identifier) => {
      if (identifier) {
        InAppPurchase.stop();
        InAppPurchase.initialize({
          iapProducts: iapProductsArray,
          validatorUrlString: "https://validator.iaptic.com/v3/validate?appName=YOUR_APP_NAME&apiKey=YOUR_API_KEY",
          applicationUsername: identifier
        });
      }
    });

    return () => setInsertAffiliateIdentifierChangeCallback(null);
  }, []);

  return <YourAppContent />;
};
```

**With App Store / Google Play Direct:**

```javascript
import { useDeepLinkIapProvider } from 'insert-affiliate-react-native-sdk';

const App = () => {
  const { setInsertAffiliateIdentifierChangeCallback } = useDeepLinkIapProvider();

  useEffect(() => {
    setInsertAffiliateIdentifierChangeCallback(async (identifier) => {
      if (identifier) {
        console.log('Affiliate identifier stored:', identifier);
        // Identifier is stored automatically for direct store integration
      }
    });

    return () => setInsertAffiliateIdentifierChangeCallback(null);
  }, []);

  return <YourAppContent />;
};
```

**Step 3: iOS Native Setup (Required)**

Update your `ios/YourApp/AppDelegate.mm`:

```objc
#import <React/RCTLinkingManager.h>

- (BOOL)application:(UIApplication *)application
            openURL:(NSURL *)url
            options:(NSDictionary<UIApplicationOpenURLOptionsKey,id> *)options
{
  return [RCTLinkingManager application:application openURL:url options:options];
}

- (BOOL)application:(UIApplication *)application continueUserActivity:(NSUserActivity *)userActivity
 restorationHandler:(void(^)(NSArray * __nullable restorableObjects))restorationHandler
{
  return [RCTLinkingManager application:application
                   continueUserActivity:userActivity
                     restorationHandler:restorationHandler];
}
```

> **Note:** The `continueUserActivity` method above is required for Universal Links. Without it, tapping an Insert Link when the app is installed will open Safari instead of the app directly.

#### Universal Links (Optional, Recommended)

Universal Links provide a better user experience than custom URL schemes. When a user taps an Insert Link and already has your app installed, iOS opens the app directly — without loading the browser.

**Prerequisites:**
- Enter your **Apple Team ID** and **iOS Bundle Identifier** in the Insert Affiliate dashboard settings

**Step 3a: Add Associated Domains in Xcode**

Go to your app target → **Signing & Capabilities** → **+ Capability** → **Associated Domains**.

Add:
```
applinks:insertaffiliate.link
```

If you have a custom domain (e.g. `links.yourcompany.com`), also add:
```
applinks:links.yourcompany.com
```

> The `continueUserActivity` method in Step 3 already handles Universal Links via `RCTLinkingManager` — no additional code changes needed.

**Testing Universal Links:**

```bash
# iOS Simulator
xcrun simctl openurl booted "https://insertaffiliate.link/YOUR_COMPANY_CODE/TEST_SHORT_CODE"

# Real device (get UDID from: xcrun devicectl list devices)
xcrun devicectl device process launch -d YOUR_DEVICE_UDID com.apple.mobilesafari "https://insertaffiliate.link/YOUR_COMPANY_CODE/TEST_SHORT_CODE"
```

> Universal Links won't trigger if you type the URL directly into Safari's address bar — tap it from **Notes or Messages** for a real test.

**Step 4: Expo Router Setup (If Using Expo Router)**

If you're using Expo Router, deep links will cause a "This screen does not exist" error because both the Insert Affiliate SDK and Expo Router try to handle the incoming URL. The SDK correctly processes the affiliate attribution, but Expo Router simultaneously attempts to navigate to the URL path (e.g., `/insert-affiliate`), which doesn't exist as a route.

To fix this, create `app/+native-intent.tsx` to intercept Insert Affiliate URLs before Expo Router processes them:

```tsx
// app/+native-intent.tsx
// Tell Expo Router to skip navigation for Insert Affiliate URLs
// The SDK handles these via native Linking - we just prevent router errors

export function redirectSystemPath({ path }: { path: string }): string | null {
  // Skip navigation for Insert Affiliate deep links
  if (path.includes('insert-affiliate') || path.includes('insertAffiliate')) {
    return null; // SDK handles it via Linking API
  }
  return path; // Let Expo Router handle all other URLs normally
}
```

This ensures:
- The Insert Affiliate SDK still receives and processes the URL via the native Linking API
- Expo Router ignores the URL and doesn't attempt navigation
- No "screen not found" errors

See the [Expo Router +native-intent docs](https://docs.expo.dev/router/reference/native-intent/) for more details.

#### Android App Links (Optional, Recommended)

Android App Links provide a better user experience than custom URL schemes. When a user taps an Insert Link and already has your app installed, Android opens the app directly — without loading the browser or showing a disambiguation dialog.

**Prerequisites:**
- Enter your **Android Bundle Identifier** (package name) and **SHA-256 Certificate Fingerprints** in the Insert Affiliate dashboard settings

**Step 1: Add intent filter to AndroidManifest.xml**

Add this inside your main `<activity>` tag in `android/app/src/main/AndroidManifest.xml`:

```xml
<intent-filter android:autoVerify="true">
    <action android:name="android.intent.action.VIEW" />
    <category android:name="android.intent.category.DEFAULT" />
    <category android:name="android.intent.category.BROWSABLE" />
    <data android:scheme="https" android:host="insertaffiliate.link" />
</intent-filter>
```

If you have a custom domain, add another intent filter with your domain.

**Step 2: Set launch mode**

Add `android:launchMode="singleTop"` to your main activity to prevent it being recreated when an App Link is tapped:

```xml
<activity
    android:name=".MainActivity"
    android:launchMode="singleTop"
    ...>
```

> No additional code changes needed — the SDK's `Linking.addEventListener` already receives App Link URLs and routes them to the correct handler automatically.

**Testing Deep Links:**

```bash
# iOS Simulator - custom URL scheme
xcrun simctl openurl booted "YOUR_IOS_URL_SCHEME://TEST_SHORT_CODE"

# iOS Simulator - Universal Links
xcrun simctl openurl booted "https://insertaffiliate.link/YOUR_COMPANY_CODE/TEST_SHORT_CODE"

# Android Emulator / Device
adb shell am start -a android.intent.action.VIEW -d "https://insertaffiliate.link/YOUR_COMPANY_CODE/TEST_SHORT_CODE"
```

**Insert Links setup complete!** Skip to [Verify Your Integration](#-verify-your-integration)

</details>

<details>
<summary><h4>Option 2: Branch.io</h4></summary>

Branch.io provides robust attribution and deferred deep linking capabilities.

**Key Integration Steps:**
1. Install and configure [Branch SDK for React Native](https://help.branch.io/developers-hub/docs/react-native)
2. Subscribe to Branch deep link events
3. Extract `~referring_link` from Branch callback
4. Pass to Insert Affiliate SDK using `setInsertAffiliateIdentifier()`

**[View complete Branch.io integration guide](docs/deep-linking-branch.md)**

Includes full examples for:
- RevenueCat integration
- Adapty integration
- Apphud integration
- Iaptic integration
- App Store / Google Play Direct integration

**After completing Branch setup**, skip to [Verify Your Integration](#-verify-your-integration)

</details>

<details>
<summary><h4>Option 3: AppsFlyer</h4></summary>

AppsFlyer provides enterprise-grade analytics and comprehensive attribution.

**Key Integration Steps:**
1. Install and configure [AppsFlyer SDK for React Native](https://dev.appsflyer.com/hc/docs/react-native-plugin)
2. Create AppsFlyer OneLink in dashboard
3. Listen for `onDeepLink`, `onAppOpenAttribution`, and `onInstallConversionData` callbacks
4. Pass to Insert Affiliate SDK using `setInsertAffiliateIdentifier()`

**[View complete AppsFlyer integration guide](docs/deep-linking-appsflyer.md)**

Includes full examples for:
- RevenueCat integration
- Adapty integration
- Apphud integration
- Iaptic integration
- Store Direct integration
- Deferred deep linking setup

**After completing AppsFlyer setup**, proceed to [Verify Your Integration](#-verify-your-integration)

</details>

---

## ✅ Verify Your Integration

Before going live, verify everything works correctly:

### Integration Checklist

- [ ] **SDK Initializes**: Check console for `SDK initialized with company code` log
- [ ] **Affiliate Identifier Stored**: Click a test affiliate link and verify identifier is stored
- [ ] **Purchase Tracked**: Make a test purchase and verify transaction appears in Insert Affiliate dashboard

### Testing Commands

**Test Deep Link (iOS Simulator):**

```bash
xcrun simctl openurl booted "https://your-deep-link-url/abc123"
```

**Test Deep Link (Android Emulator):**

```bash
adb shell am start -W -a android.intent.action.VIEW -d "https://your-deep-link-url/abc123"
```

**Check Stored Affiliate Identifier:**

```javascript
const affiliateId = await returnInsertAffiliateIdentifier();
console.log('Current affiliate ID:', affiliateId);
```

### Common Setup Issues

| Issue | Solution |
|-------|----------|
| "Company code is not set" | Ensure `initialize()` is called before any other SDK methods |
| "No affiliate identifier found" | User must click an affiliate link before making a purchase |
| Deep link opens browser instead of app | Verify URL schemes in Info.plist (iOS) and AndroidManifest.xml (Android) |
| Purchase not tracked | Check webhook configuration in IAP verification platform |

---

## 🔧 Advanced Features

<details>
<summary><h3>Event Tracking</h3></summary>

Track custom events beyond purchases (e.g., signups, referrals) to incentivize affiliates for specific actions.

```javascript
const { trackEvent } = useDeepLinkIapProvider();

// Track custom event (affiliate identifier must be set first)
await trackEvent('user_signup');
```

**Use Cases:**
- Pay affiliates for signups instead of purchases
- Track trial starts, content unlocks, or other conversions

</details>

<details>
<summary><h3>Short Codes</h3></summary>

Short codes are unique, 3-25 character alphanumeric identifiers that affiliates can share (e.g., "SAVE20" in a TikTok video description).

**Validate and Store Short Code:**

```javascript
const { setShortCode } = useDeepLinkIapProvider();

const handleApplyCode = async (code) => {
  const isValid = await setShortCode(code);
  if (isValid) {
    Alert.alert('Success', 'Affiliate code applied!');
  } else {
    Alert.alert('Error', 'Invalid affiliate code');
  }
};
```

**Get Affiliate Details Without Setting:**

```javascript
const { getAffiliateDetails } = useDeepLinkIapProvider();

const details = await getAffiliateDetails('SAVE20');
if (details) {
  console.log('Affiliate Name:', details.affiliateName);
  console.log('Short Code:', details.affiliateShortCode);
  console.log('Deep Link:', details.deeplinkurl);
}
```

Learn more: [Short Codes Documentation](https://docs.insertaffiliate.com/short-codes)

</details>

<details>
<summary><h3>Dynamic Offer Codes / Discounts</h3></summary>

Automatically apply discounts or trials when users come from specific affiliates.

**How It Works:**
1. Configure an offer code modifier in your [Insert Affiliate dashboard](https://app.insertaffiliate.com/affiliates) (e.g., `_oneWeekFree`)
2. SDK automatically fetches and stores the modifier when affiliate identifier is set
3. Use the modifier to construct dynamic product IDs

**Quick Example:**

```javascript
const { OfferCode } = useDeepLinkIapProvider();

const baseProductId = "oneMonthSubscription";
const dynamicProductId = OfferCode
  ? `${baseProductId}${OfferCode}`  // e.g., "oneMonthSubscription_oneWeekFree"
  : baseProductId;

// Use dynamicProductId when fetching/purchasing products
```

**[View complete Dynamic Offer Codes guide](docs/dynamic-offer-codes.md)**

Includes full examples for:
- App Store Connect and Google Play Console setup
- RevenueCat integration with dynamic product selection
- Native react-native-iap integration
- Testing and troubleshooting

</details>

<details>
<summary><h3>Attribution Timeout Control</h3></summary>

Control how long affiliate attribution remains active after a user clicks a link.

**Set Timeout During Initialization:**

```javascript
// 7-day attribution window (604800 seconds)
initialize(
  "YOUR_COMPANY_CODE",
  false,  // verboseLogging
  false,  // insertLinksEnabled
  false,  // insertLinksClipboardEnabled
  604800  // affiliateAttributionActiveTime
);
```

**Check Attribution Validity:**

```javascript
const { isAffiliateAttributionValid, getAffiliateStoredDate } = useDeepLinkIapProvider();

const isValid = await isAffiliateAttributionValid();
const storedDate = await getAffiliateStoredDate();
```

**Common Timeout Values:**
- 1 day: `86400`
- 7 days: `604800` (recommended)
- 30 days: `2592000`
- No timeout: omit parameter (default)

**Bypass Timeout Check:**

```javascript
// Get identifier even if attribution has expired
const rawIdentifier = await returnInsertAffiliateIdentifier(true);
```

</details>

<details>
<summary><h3>Custom Logger</h3></summary>

By default, the SDK logs to the console. If you use a centralized logging service (e.g., Datadog, Sentry, Bugsnag), you can inject your own logger so all SDK logs flow through your system.

**Set a Custom Logger:**

```javascript
import { useDeepLinkIapProvider } from 'insert-affiliate-react-native-sdk';
import type { InsertAffiliateLogger } from 'insert-affiliate-react-native-sdk';

const { setLogger, initialize } = useDeepLinkIapProvider();

// Call setLogger before initialize
setLogger({
  debug: (message, ...args) => MyLogger.debug(message, ...args),
  info: (message, ...args) => MyLogger.info(message, ...args),
  warn: (message, ...args) => MyLogger.warn(message, ...args),
  error: (message, ...args) => MyLogger.error(message, ...args),
});

initialize('YOUR_COMPANY_CODE', true);
```

**Logger Interface:**

```typescript
type InsertAffiliateLogger = {
  debug: (message: string, ...args: any[]) => void;
  info: (message: string, ...args: any[]) => void;
  warn: (message: string, ...args: any[]) => void;
  error: (message: string, ...args: any[]) => void;
};
```

If `setLogger` is not called, the SDK uses the default console-based logger with `[Insert Affiliate]` prefixed messages.

</details>

### Prevent Affiliate Transfer

By default, clicking a new affiliate link will overwrite any existing attribution. Enable `preventAffiliateTransfer` to lock the first affiliate:

```javascript
initialize(
  "YOUR_COMPANY_CODE",
  false,   // verboseLogging
  false,   // insertLinksEnabled
  false,   // insertLinksClipboardEnabled
  604800,  // affiliateAttributionActiveTime (7 days)
  true     // preventAffiliateTransfer - locks first affiliate
);
```

**How it works:**
- When enabled, once a user is attributed to an affiliate, that attribution is locked
- New affiliate links will not overwrite the existing attribution
- The callback still fires with the existing affiliate data (not the new one)
- Useful for preventing "affiliate stealing" where users click competitor links

Learn more: [Prevent Affiliate Transfer Documentation](https://docs.insertaffiliate.com/prevent-affiliate-transfer)

## 🤝 In-App Referrals

Turn your own users into affiliates from inside your app, show them a ready-made "Refer a friend" screen, and read their referral stats so you can reward them.

**Before you start:** switch on In-app referrals in your [Insert Affiliate dashboard](https://app.insertaffiliate.com) and choose what counts as a referral (install, event or purchase). The SDK must be initialized with your company code.

Every referrer is a normal affiliate: they get the usual welcome email, dashboard login and commission (if you pay one), and they take an affiliate seat.

### Drop-in "Refer a friend" screen

Render `ReferAFriend` anywhere inside `DeepLinkIapProvider`. It handles every step: signing up, the email code step, and showing the code, link, stats and share button. The stats show Referrals, plus Earned (cash) and Days earned (free premium days) when the program pays that kind of reward or the referrer has already earned it. The code is hidden when you turn it off in the dashboard; the link, Copy and Share still work, and Copy copies the link. The exception is a program with no web link to share (Short Code Only): the code is then always shown and Copy copies it, because it is all the referrer can share. When the user has earned rewards it also shows "Free premium until {date}" and a "Your rewards" list of reward codes, each with a Redeem button. It lists only the codes this phone can redeem: App Store offer codes on iOS, Google Play promo codes on Android.

```javascript
import { ReferAFriend } from 'insert-affiliate-react-native-sdk';

const [showReferrals, setShowReferrals] = useState(false);

<Button title="Refer a friend" onPress={() => setShowReferrals(true)} />

<ReferAFriend
  visible={showReferrals}
  onClose={() => setShowReferrals(false)}
  email={currentUser.email}   // prefill with your logged-in user
  name={currentUser.name}
  appUserId={revenueCatAppUserId} // optional, for automatic rewards
/>
```

| Prop | Description |
|------|-------------|
| `visible` | Shows or hides the screen |
| `onClose` | Called when the user closes the screen |
| `email`, `name` | Prefill the sign-up fields, usually from your logged-in user |
| `appUserId`, `playPurchaseToken` | Optional. The user's accounts for automatic rewards (see `options` below). Sent on sign-up, and saved with `setReferrerAccount` each time the screen opens for a user who already joined |
| `shareMessage` | Message shared with the link. May use `{link}` and `{code}` placeholders |
| `primaryColor` | Button and accent colour. Falls back to the dashboard setting, then `#6A0DAD` |
| `headline`, `rewardText` | Override the copy set in your dashboard |
| `fontFamily` | Font for every label and field. Falls back to the system font |
| `cornerRadius` | One radius (0 and up) for the sheet, the fields and the buttons. Falls back to the built-in radii |
| `strings` | Every other label on the screen, for translations and rewording (see below) |

Headline, reward text and colour set in your dashboard are applied without an app release.

#### Translating the screen

Pass `strings` with the keys you want. A key you leave out, or set to a blank string, keeps the English default, and a key we do not know is ignored. `headline` and `rewardText` stay separate props because they come from your dashboard.

```typescript
import { ReferAFriend } from 'insert-affiliate-react-native-sdk';
import type { ReferralStrings } from 'insert-affiliate-react-native-sdk';

const spanish: Partial<ReferralStrings> = {
  emailLabel: 'Correo',
  nameLabel: 'Nombre',
  joinButton: 'Obtener mi enlace',
  codeLabel: 'Introduce el codigo de 6 digitos',
  codeSentNotice: 'Enviamos un codigo de 6 digitos a {email}.',
  verifyButton: 'Verificar',
  codeLabelTitle: 'Tu codigo',
  copyButton: 'Copiar',
  shareButton: 'Compartir',
  premiumUntil: 'Premium gratis hasta el {date}',
};

<ReferAFriend visible={open} onClose={close} headline="Invita a un amigo" strings={spanish} />
```

Keep the `{email}`, `{date}` and `{count}` placeholders in any string that has one; they are filled in at runtime. `dayUnitOne` is used for exactly 1 day and `dayUnitOther` for every other number. `DEFAULT_REFERRAL_STRINGS` is exported if you want to read the English text.

| Group | Keys |
|-------|------|
| Joining | `emailLabel`, `emailPlaceholder`, `nameLabel`, `namePlaceholder`, `joinButton` |
| Email code step | `codeLabel`, `codePlaceholder`, `codeSentNotice` (`{email}`), `verifyButton`, `resendButton`, `codeResentNotice` (`{email}`), `differentEmailButton` |
| Joined | `codeLabelTitle`, `linkLabelTitle`, `copyButton`, `copiedNotice`, `shareButton`, `referralsLabel`, `earnedLabel`, `daysEarnedLabel`, `dayUnitOne` (`{count}`), `dayUnitOther` (`{count}`), `premiumUntil` (`{date}`), `rewardsHeading`, `redeemButton`, `dashboardLink` |
| Frame and states | `closeButton` (the close button's accessibility label), `tryAgainButton`, `loadFailed` |
| Errors | `errorProgramDisabled`, `errorAffiliateLimitReached`, `errorInvalidCode`, `errorTooManyCodes`, `errorRateLimited`, `errorInvalidEmail`, `errorNetwork`, `errorServer` |

`errorServer` also covers codes without their own message, such as `NOT_INITIALIZED` and `HTTP_<status>`.

### Referral methods

Use these directly to build your own UI:

```javascript
const {
  createAffiliateForUser,
  verifyAffiliateCode,
  setReferrerAccount,
  getMyAffiliateDetails,
  isUserAnAffiliate,
  signOutAffiliate,
  getReferralProgramConfig,
  shareReferralLink,
} = useDeepLinkIapProvider();

// 1. Make the user a referrer
const result = await createAffiliateForUser('jane@example.com', 'Jane');

if (result.status === 'verificationRequired') {
  // This email is already an affiliate (for example after a reinstall).
  // We emailed them a 6-digit code; ask for it, then:
  const verified = await verifyAffiliateCode('jane@example.com', '123456');
}

if (result.status === 'error') {
  console.log(result.errorCode, result.errorMessage); // e.g. PROGRAM_DISABLED
}

// 2. Read their stats
const me = await getMyAffiliateDetails();
if (me) {
  console.log(me.affiliateShortCode, me.deeplinkurl);
  console.log(me.referralCount, me.totalEarned, me.currency);
}

// Optional: link the user's own purchase accounts so automatic rewards reach them.
// Pass them to createAffiliateForUser / verifyAffiliateCode, or later on:
await setReferrerAccount({ appUserId: await Purchases.getAppUserID() });

// 3. Share their link with the system share sheet
await shareReferralLink(); // or shareReferralLink('Get 20% off with my link: {link}')

// On app logout
await signOutAffiliate();
```

| Method | Returns |
|--------|---------|
| `createAffiliateForUser(email, name, options?)` | `{ status: 'created' \| 'verificationRequired' \| 'error', affiliate?, errorCode?, errorMessage? }` |
| `verifyAffiliateCode(email, code, name?, options?)` | Same shape, with status `'connected' \| 'created' \| 'error'` |
| `setReferrerAccount(options)` | Saves the user's accounts after they joined. `true` when saved, `false` when not a referrer or on error |
| `getMyAffiliateDetails()` | The user's details and stats, or `null` when they are not a referrer on this device |
| `isUserAnAffiliate()` | `true` when this device is connected to a referrer (no network call) |
| `signOutAffiliate()` | Disconnects this device. The affiliate account is untouched |
| `getReferralProgramConfig()` | `{ enabled, companyName, referralTrigger, headline, rewardText, primaryColor, showCode }` (`showCode` is `true` on older servers), or `null` |
| `shareReferralLink(message?)` | Opens the share sheet. `false` when the user is not a referrer |

`getMyAffiliateDetails()` returns `affiliateName`, `affiliateShortCode`, `deeplinkurl`, `referralTrigger`, `referralCount`, `installCount`, `eventCount`, `purchaseCount`, `totalEarned`, `totalPaid`, `totalUnpaid`, `currency`, `dashboardUrl`, `rewardsGranted`, `rewardDaysEarned` (total free-premium days granted automatically), `earnedDisplay` (`{ cash, days }`, which earnings to show; older servers read as `{ cash: true, days: false }` and `rewardDaysEarned` as `0`), `premiumUntil` (ISO date or `null`) and `rewardCodes` (`[{ code, redeemUrl, store, grantedAt }]`, newest first). `store` is `'app_store'` for an App Store one-time offer code or `'google_play'` for a Google Play promo code (its `redeemUrl` is `https://play.google.com/redeem?code=...`); codes from older servers have no store and are read as `'app_store'`. `referralCount` is the count for the trigger you chose in the dashboard and only ever goes up.

**`options`:** `{ appUserId?, playPurchaseToken? }`. `appUserId` is the user's RevenueCat app user id or Adapty customer user id. `playPurchaseToken` is the user's own Google Play subscription purchase token (Android). The SDK also sends the same device id it uses in the insert affiliate identifier, so a referrer who installs through their own link isn't counted. If the user subscribes or logs in after joining, call `setReferrerAccount` then; any rewards that were waiting for them are granted.

**Error codes:** `INVALID_EMAIL`, `INVALID_COMPANY_ID`, `INVALID_CODE`, `PROGRAM_DISABLED`, `AFFILIATE_LIMIT_REACHED`, `COMPANY_NOT_FOUND`, `TOO_MANY_CODES`, `RATE_LIMITED`, `DEEP_LINK_POOL_CONFLICT` (try again), `NETWORK_ERROR`, `NOT_INITIALIZED`.

- `INVALID_RESPONSE`: the server answered with success but without the expected data.
- `HTTP_<status>` (for example `HTTP_500`): the server returned an error without a code.

### Build your own screen

`ReferAFriend` is optional. Every step it takes is a method on `useDeepLinkIapProvider()`, so you can build the screen yourself:

1. **On open:** `getReferralProgramConfig()` for the program's on/off state, name, headline, reward text, colour and `showCode`, and `isUserAnAffiliate()` for whether this device is already connected.
2. **Not enrolled:** collect an email and name, then `createAffiliateForUser(email, name, options)`.
   - `status: 'created'`: they are in. `result.affiliate` has the code and link.
   - `status: 'verificationRequired'`: the email already belongs to an affiliate and we emailed a 6-digit code.
   - `status: 'error'`: show your own wording for `result.errorCode`.
3. **Code needed:** collect the 6 digits, then `verifyAffiliateCode(email, code, name, options)`. Call `createAffiliateForUser` again to send a new code. `INVALID_CODE` means it was wrong or has expired.
4. **Enrolled:** `getMyAffiliateDetails()` for the code, link and stats. Show the earned cash (`totalEarned`) only when `earnedDisplay.cash` is true and the earned days (`rewardDaysEarned`) only when `earnedDisplay.days` is true. `null` means either this device is not connected or the call failed, so check `isUserAnAffiliate()` before sending the user back to your sign-up step.
5. **Rewards:** the same details carry `rewardsGranted`, `rewardDaysEarned` (free-premium days granted automatically), `premiumUntil` (ISO date or `null`) and `rewardCodes`. Show only the codes this phone can redeem: `store === 'app_store'` on iOS and `store === 'google_play'` on Android, then open `redeemUrl`.
6. **Sharing:** `shareReferralLink(message?)` opens the system share sheet with the link (or the short code for Short Code Only companies). Copy the code or link to the clipboard yourself. Honour `showCode` when you show or copy the code: hide it when `false`, unless there is no web link to share, in which case the code is all the referrer has.
7. **Later:** `setReferrerAccount(options)` when the user subscribes or logs in, and `signOutAffiliate()` on logout.

Errors always come back as `errorCode` on the result, so you can map every state to your own copy. The list is above.

A screen you build yourself cannot reach four small helpers the drop-in screen uses internally: filtering `rewardCodes` by store, checking `premiumUntil` against now, turning typed digits into ASCII, and building the share text. Each is a couple of lines over data the methods already return, and `shareReferralLink` covers the share text.

**How the device stays connected:** after sign-up or verification the SDK stores a private token for your company in AsyncStorage. If the app is deleted or the token is lost, call `createAffiliateForUser` again with the same email; the user gets an emailed code and reconnects to the same affiliate account.

### Rewarding referrers

If you turn on automatic referrer rewards in your dashboard (RevenueCat, Adapty, App Store offer codes or Google Play), Insert Affiliate grants them for you. Pass the user's accounts with `options` or `setReferrerAccount` so the rewards can reach them.

The values returned on the device are for display only, because a modified device can change what it shows. Grant anything else of value (credits, premium time, payouts) from your server using the `referral.created` webhook or the Public API. The webhook includes a running `referral_count`, so rewarding up to that number never rewards twice.

### Store rules

- The SDK only uses the system share sheet. It never asks for Contacts access.
- Never lock features behind sharing, and never reward ratings or reviews.
- For free premium time, use App Store / Google Play offer codes or RevenueCat promotional entitlements.

---

## 🔍 Troubleshooting

### Initialization Issues

**Error:** "Company code is not set"
- **Cause:** SDK not initialized or `initialize()` called after other SDK methods
- **Solution:** Call `initialize()` in your main App component's `useEffect` before any other SDK methods

### Deep Linking Issues

**Problem:** Deep link opens browser instead of app
- **Cause:** Missing or incorrect URL scheme configuration
- **Solution:**
  - iOS: Add URL scheme to Info.plist and configure associated domains
  - Android: Add intent filters to AndroidManifest.xml

**Problem:** "This screen does not exist" error with Expo Router
- **Cause:** Both Insert Affiliate SDK and Expo Router are trying to handle the same URL
- **Solution:** Create `app/+native-intent.tsx` to intercept Insert Affiliate URLs before Expo Router processes them. See [Expo Router Setup](#option-1-insert-links-simplest) in the Insert Links section.

**Problem:** "No affiliate identifier found"
- **Cause:** User hasn't clicked an affiliate link yet
- **Solution:** Test with simulator/emulator:
  ```bash
  # iOS
  xcrun simctl openurl booted "YOUR_DEEP_LINK_URL"
  # Android
  adb shell am start -W -a android.intent.action.VIEW -d "YOUR_DEEP_LINK_URL"
  ```

### Purchase Tracking Issues

**Problem:** Purchases not appearing in Insert Affiliate dashboard
- **Cause:** Webhook not configured or affiliate identifier not passed to IAP platform
- **Solution:**
  - Verify webhook URL and authorization headers are correct
  - For RevenueCat: Confirm `insert_affiliate` attribute is set before purchase
  - Enable verbose logging and check console for errors

### Verbose Logging

Enable detailed logs during development to diagnose issues:

```javascript
initialize("YOUR_COMPANY_CODE", true);  // second parameter enables verbose logging
```

**Important:** Disable verbose logging in production builds.

### Getting Help

- [Documentation](https://docs.insertaffiliate.com)
- [Dashboard Support](https://app.insertaffiliate.com/help)
- [Report Issues](https://github.com/Insert-Affiliate/InsertAffiliateReactNativeSDK/issues)

---

## 📚 Support

- **Documentation**: [docs.insertaffiliate.com](https://docs.insertaffiliate.com)
- **Dashboard Support**: [app.insertaffiliate.com/help](https://app.insertaffiliate.com/help)
- **Issues**: [GitHub Issues](https://github.com/Insert-Affiliate/InsertAffiliateReactNativeSDK/issues)
- **Company Code**: [Get yours from Settings](https://app.insertaffiliate.com/settings)

---

**Need help getting started?** Check out our [quickstart guide](https://docs.insertaffiliate.com) or [contact support](https://app.insertaffiliate.com/help).
