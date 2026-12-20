import React, { createContext, useEffect, useState, useRef, useCallback } from 'react';
import { Platform, Linking, Dimensions, PixelRatio } from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Clipboard from '@react-native-clipboard/clipboard';
import NetInfo from '@react-native-community/netinfo';
import DeviceInfo from 'react-native-device-info';
import { PlayInstallReferrer, PlayInstallReferrerInfo } from 'react-native-play-install-referrer';
import * as referrals from './referrals';
import type {
  ReferralDeps,
  ReferralEnrolResult,
  MyAffiliateDetails,
  ReferralProgramConfig,
  ReferrerAccountOptions,
} from './referrals';

// Development environment check for React Native
const isDevelopmentEnvironment = typeof __DEV__ !== 'undefined' && __DEV__;

// TYPES USED IN THIS PROVIDER
type T_DEEPLINK_IAP_PROVIDER = {
  children: React.ReactNode;
};

export type InsertAffiliateIdentifierChangeCallback = (identifier: string | null, offerCode: string | null) => void;

export type AffiliateDetails = {
  affiliateName: string;
  affiliateShortCode: string;
  deeplinkurl: string;
} | null;

// 'lookupFailed' (backend outage/timeout/error) may be worth retrying. 'notConfigured'
// (no company code set) never will be — it's always a bug in the calling app.
export type AffiliateLookupStatus = 'found' | 'notFound' | 'lookupFailed' | 'notConfigured';

export type AffiliateLookupResult = {
  status: AffiliateLookupStatus;
  details: AffiliateDetails; // non-null only when status === 'found'
};

type CustomPurchase = {
  [key: string]: any; // Accept any fields to allow it to work wtih multiple IAP libraries
};

type T_DEEPLINK_IAP_CONTEXT = {
  referrerLink: string;
  userId: string;
  OfferCode: string | null;
  returnInsertAffiliateIdentifier: (ignoreTimeout?: boolean) => Promise<string | null>;
  isAffiliateAttributionValid: () => Promise<boolean>;
  getAffiliateStoredDate: () => Promise<Date | null>;
  getAffiliateExpiryTimestamp: () => Promise<number | null>;
  validatePurchaseWithIapticAPI: (
    jsonIapPurchase: CustomPurchase,
    iapticAppId: string,
    iapticAppName: string,
    iapticPublicKey: string
  ) => Promise<boolean>;
  returnUserAccountTokenAndStoreExpectedTransaction: () => Promise<string | null>;
  storeExpectedStoreTransaction: (
    purchaseToken: string
  ) => Promise<void>;
  trackEvent: (eventName: string) => Promise<void>;
  setShortCode: (shortCode: string, options?: { onLookupFailed?: () => void }) => Promise<boolean>;
  getAffiliateDetails: (affiliateCode: string) => Promise<AffiliateDetails>;
  getAffiliateLookupResult: (affiliateCode: string, trackUsage?: boolean) => Promise<AffiliateLookupResult>;
  setInsertAffiliateIdentifier: (
    referringLink: string
  ) => Promise<void | string>;
  setInsertAffiliateIdentifierChangeCallback: (callback: InsertAffiliateIdentifierChangeCallback | null) => void;
  handleInsertLinks: (url: string) => Promise<boolean>;
  initialize: (code: string | null, verboseLogging?: boolean, insertLinksEnabled?: boolean, insertLinksClipboardEnabled?: boolean, affiliateAttributionActiveTime?: number, preventAffiliateTransfer?: boolean, insertLinksClipboardOnly?: boolean) => Promise<void>;
  setLogger: (logger: InsertAffiliateLogger) => void;
  isInitialized: boolean;
  // In-app referrals (see referrals.ts)
  createAffiliateForUser: (email: string, name: string, options?: ReferrerAccountOptions) => Promise<ReferralEnrolResult>;
  verifyAffiliateCode: (email: string, code: string, name?: string, options?: ReferrerAccountOptions) => Promise<ReferralEnrolResult>;
  setReferrerAccount: (options: ReferrerAccountOptions) => Promise<boolean>;
  getMyAffiliateDetails: () => Promise<MyAffiliateDetails | null>;
  isUserAnAffiliate: () => Promise<boolean>;
  signOutAffiliate: () => Promise<void>;
  getReferralProgramConfig: () => Promise<ReferralProgramConfig | null>;
  shareReferralLink: (message?: string) => Promise<boolean>;
};

type RequestBody = {
  id: string;
  type: string;
  transaction?: {
    id: string;
    type: string;
    appStoreReceipt?: string; // iOS-specific
    purchaseToken?: string; // Android-specific
    receipt?: string; // Android-specific
    signature?: string; // Android-specific
  };
  additionalData?: {
    applicationUsername: string;
  };
};

const ASYNC_KEYS = {
  REFERRER_LINK: '@app_referrer_link',
  USER_PURCHASE: '@app_user_purchase',
  USER_ID: '@app_user_id',
  COMPANY_CODE: '@app_company_code',
  USER_ACCOUNT_TOKEN: '@app_user_account_token',
  OFFER_CODE: '@app_offer_code',
  AFFILIATE_STORED_DATE: '@app_affiliate_stored_date',
  SDK_INIT_REPORTED: '@app_sdk_init_reported',
  REPORTED_AFFILIATE_ASSOCIATIONS: '@app_reported_affiliate_associations',
  SYSTEM_INFO_SENT: '@app_system_info_sent',
};

// Source types for affiliate association tracking
type AffiliateAssociationSource =
  | 'deep_link_ios'      // iOS custom URL scheme (ia-companycode://shortcode)
  | 'deep_link_android'  // Android deep link with ?insertAffiliate= param
  | 'install_referrer'   // Android Play Store install referrer
  | 'clipboard_match'    // iOS clipboard UUID match from backend
  | 'short_code_manual'  // Developer called setShortCode()
  | 'referring_link'     // Developer called setInsertAffiliateIdentifier()
  | 'universal_link'     // iOS Universal Link (https://insertaffiliate.link/companycode/shortcode)
  | 'app_link';          // Android App Link (https://insertaffiliate.link/companycode/shortcode)

// Logger interface for custom logging
export type InsertAffiliateLogger = {
  debug: (message: string, ...args: any[]) => void;
  info: (message: string, ...args: any[]) => void;
  warn: (message: string, ...args: any[]) => void;
  error: (message: string, ...args: any[]) => void;
};

const DEFAULT_LOGGER: InsertAffiliateLogger = {
  debug: (message, ...args) => console.debug(`[Insert Affiliate] ${message}`, ...args),
  info: (message, ...args) => console.log(`[Insert Affiliate] ${message}`, ...args),
  warn: (message, ...args) => console.warn(`[Insert Affiliate] ${message}`, ...args),
  error: (message, ...args) => console.error(`[Insert Affiliate] ${message}`, ...args),
};

// STARTING CONTEXT IMPLEMENTATION
export const DeepLinkIapContext = createContext<T_DEEPLINK_IAP_CONTEXT>({
  referrerLink: '',
  userId: '',
  OfferCode: null,
  returnInsertAffiliateIdentifier: async (ignoreTimeout?: boolean) => '',
  isAffiliateAttributionValid: async () => false,
  getAffiliateStoredDate: async () => null,
  getAffiliateExpiryTimestamp: async () => null,
  validatePurchaseWithIapticAPI: async (
    jsonIapPurchase: CustomPurchase,
    iapticAppId: string,
    iapticAppName: string,
    iapticPublicKey: string
  ) => false,
  returnUserAccountTokenAndStoreExpectedTransaction: async () => '',
  storeExpectedStoreTransaction: async (purchaseToken: string) => {},
  trackEvent: async (eventName: string) => {},
  setShortCode: async (shortCode: string, options?: { onLookupFailed?: () => void }) => false,
  getAffiliateDetails: async (affiliateCode: string) => null,
  getAffiliateLookupResult: async (affiliateCode: string, trackUsage?: boolean) => ({ status: 'notConfigured', details: null }),
  setInsertAffiliateIdentifier: async (referringLink: string) => {},
  setInsertAffiliateIdentifierChangeCallback: (callback: InsertAffiliateIdentifierChangeCallback | null) => {},
  handleInsertLinks: async (url: string) => false,
  initialize: async (code: string | null, verboseLogging?: boolean, insertLinksEnabled?: boolean, insertLinksClipboardEnabled?: boolean, affiliateAttributionActiveTime?: number, preventAffiliateTransfer?: boolean, insertLinksClipboardOnly?: boolean) => {},
  setLogger: (logger: InsertAffiliateLogger) => {},
  isInitialized: false,
  createAffiliateForUser: async (email: string, name: string, options?: ReferrerAccountOptions) => ({ status: 'error', errorCode: 'NOT_INITIALIZED' }),
  verifyAffiliateCode: async (email: string, code: string, name?: string, options?: ReferrerAccountOptions) => ({ status: 'error', errorCode: 'NOT_INITIALIZED' }),
  setReferrerAccount: async (options: ReferrerAccountOptions) => false,
  getMyAffiliateDetails: async () => null,
  isUserAnAffiliate: async () => false,
  signOutAffiliate: async () => {},
  getReferralProgramConfig: async () => null,
  shareReferralLink: async (message?: string) => false,
});

const DeepLinkIapProvider: React.FC<T_DEEPLINK_IAP_PROVIDER> = ({
  children,
}) => {  
  const [referrerLink, setReferrerLink] = useState<string>('');
  const [userId, setUserId] = useState<string>('');
  const [companyCode, setCompanyCode] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState<boolean>(false);
  const [verboseLogging, setVerboseLogging] = useState<boolean>(false);
  const [insertLinksEnabled, setInsertLinksEnabled] = useState<boolean>(false);
  const [insertLinksClipboardEnabled, setInsertLinksClipboardEnabled] = useState<boolean>(false);
  const [OfferCode, setOfferCode] = useState<string | null>(null);
  const [affiliateAttributionActiveTime, setAffiliateAttributionActiveTime] = useState<number | null>(null);
  const [preventAffiliateTransfer, setPreventAffiliateTransfer] = useState<boolean>(false);
  const insertAffiliateIdentifierChangeCallbackRef = useRef<InsertAffiliateIdentifierChangeCallback | null>(null);
  const isInitializingRef = useRef<boolean>(false);

  // Logger ref - defaults to console-based logging, can be swapped via setLogger()
  const loggerRef = useRef<InsertAffiliateLogger>(DEFAULT_LOGGER);

  // Refs for values that need to be current inside callbacks (to avoid stale closures)
  const companyCodeRef = useRef<string | null>(null);
  const verboseLoggingRef = useRef<boolean>(false);
  const insertLinksClipboardEnabledRef = useRef<boolean>(false);
  const preventAffiliateTransferRef = useRef<boolean>(false);

  // Refs for implementation functions (ref callback pattern for stable + fresh)
  const initializeImplRef = useRef<(code: string | null, verboseLogging?: boolean, insertLinksEnabled?: boolean, insertLinksClipboardEnabled?: boolean, affiliateAttributionActiveTime?: number, preventAffiliateTransfer?: boolean, insertLinksClipboardOnly?: boolean) => Promise<void>>(null as any);
  const setShortCodeImplRef = useRef<(shortCode: string, options?: { onLookupFailed?: () => void }) => Promise<boolean>>(null as any);
  const getAffiliateDetailsImplRef = useRef<(affiliateCode: string) => Promise<AffiliateDetails>>(null as any);
  const getAffiliateLookupResultImplRef = useRef<(affiliateCode: string, trackUsage?: boolean) => Promise<AffiliateLookupResult>>(null as any);
  const returnInsertAffiliateIdentifierImplRef = useRef<(ignoreTimeout?: boolean) => Promise<string | null>>(null as any);
  const isAffiliateAttributionValidImplRef = useRef<() => Promise<boolean>>(null as any);
  const getAffiliateStoredDateImplRef = useRef<() => Promise<Date | null>>(null as any);
  const getAffiliateExpiryTimestampImplRef = useRef<() => Promise<number | null>>(null as any);
  const storeExpectedStoreTransactionImplRef = useRef<(purchaseToken: string) => Promise<void>>(null as any);
  const returnUserAccountTokenAndStoreExpectedTransactionImplRef = useRef<() => Promise<string | null>>(null as any);
  const validatePurchaseWithIapticAPIImplRef = useRef<(jsonIapPurchase: CustomPurchase, iapticAppId: string, iapticAppName: string, iapticPublicKey: string) => Promise<boolean>>(null as any);
  const trackEventImplRef = useRef<(eventName: string) => Promise<void>>(null as any);
  const setInsertAffiliateIdentifierImplRef = useRef<(referringLink: string) => Promise<void | string>>(null as any);
  const handleInsertLinksImplRef = useRef<(url: string) => Promise<boolean>>(null as any);
  const referralDepsRef = useRef<ReferralDeps>(null as any);

  // MARK: Initialize the SDK
  const initializeImpl = async (companyCodeParam: string | null, verboseLoggingParam: boolean = false, insertLinksEnabledParam: boolean = false, insertLinksClipboardEnabledParam: boolean = false, affiliateAttributionActiveTimeParam?: number, preventAffiliateTransferParam: boolean = false, insertLinksClipboardOnlyParam: boolean = false): Promise<void> => {
    // Prevent multiple concurrent initialization attempts
    if (isInitialized || isInitializingRef.current) {
      return;
    }
    isInitializingRef.current = true;

    setVerboseLogging(verboseLoggingParam);
    verboseLoggingRef.current = verboseLoggingParam;
    setInsertLinksEnabled(insertLinksEnabledParam);
    const readsClipboard = insertLinksClipboardEnabledParam || insertLinksClipboardOnlyParam;
    setInsertLinksClipboardEnabled(readsClipboard);
    // The clipboard read happens later in this same call, before React has re-rendered,
    // so it must read the ref rather than the state value captured by this closure.
    insertLinksClipboardEnabledRef.current = readsClipboard;
    if (affiliateAttributionActiveTimeParam !== undefined) {
      setAffiliateAttributionActiveTime(affiliateAttributionActiveTimeParam);
    }
    setPreventAffiliateTransfer(preventAffiliateTransferParam);
    preventAffiliateTransferRef.current = preventAffiliateTransferParam;

    if (verboseLoggingParam) {
      loggerRef.current.debug('[VERBOSE] Starting SDK initialization...');
      loggerRef.current.debug('[VERBOSE] Company code provided:', companyCodeParam ? 'Yes' : 'No');
      loggerRef.current.debug('[VERBOSE] Verbose logging enabled');
    }

    if (companyCodeParam && companyCodeParam.trim() !== '') {
      setCompanyCode(companyCodeParam);
      companyCodeRef.current = companyCodeParam;
      await saveValueInAsync(ASYNC_KEYS.COMPANY_CODE, companyCodeParam);
      setIsInitialized(true);
      loggerRef.current.info(`SDK initialized with company code: ${companyCodeParam}`);
      if (verboseLoggingParam) {
        loggerRef.current.debug('[VERBOSE] Company code saved to AsyncStorage');
        loggerRef.current.debug('[VERBOSE] SDK marked as initialized');
      }

      // Report SDK initialization for onboarding verification (fire and forget)
      reportSdkInitIfNeeded(companyCodeParam, verboseLoggingParam);
    } else {
      loggerRef.current.warn('SDK initialized without a company code.');
      setIsInitialized(true);
      if (verboseLoggingParam) {
        loggerRef.current.debug('[VERBOSE] No company code provided, SDK initialized in limited mode');
      }
    }

    if (insertLinksEnabledParam && Platform.OS === 'ios') {
      const systemInfoSent = await getValueFromAsync(ASYNC_KEYS.SYSTEM_INFO_SENT);
      verboseLog(`System info sent flag: ${systemInfoSent ? 'true (skipping)' : 'false (will send)'}`);
      if (!systemInfoSent) {
        // Set flag immediately to prevent concurrent init calls from sending twice
        await saveValueInAsync(ASYNC_KEYS.SYSTEM_INFO_SENT, 'pending');
        try {
          if (insertLinksClipboardOnlyParam) {
            await sendClipboardIdToBackend();
          } else {
            const enhancedSystemInfo = await getEnhancedSystemInfo();
            await sendSystemInfoToBackend(enhancedSystemInfo);
          }
        } catch (error) {
          // Remove flag on failure so it retries next launch
          await AsyncStorage.removeItem(ASYNC_KEYS.SYSTEM_INFO_SENT);
          verboseLog(`Error sending system info for clipboard check: ${error}`);
        }
      }
    }
  };

  // EFFECT TO FETCH USER ID AND REF LINK
  // IF ALREADY EXISTS IN ASYNC STORAGE
  useEffect(() => {
    const fetchAsyncEssentials = async () => {
      try {
        verboseLog('Loading stored data from AsyncStorage...');
        const uId = await getValueFromAsync(ASYNC_KEYS.USER_ID);
        const refLink = await getValueFromAsync(ASYNC_KEYS.REFERRER_LINK);
        const companyCodeFromStorage = await getValueFromAsync(ASYNC_KEYS.COMPANY_CODE);

        // Migration: check new key first, fall back to legacy iOS key
        let storedOfferCode = await getValueFromAsync(ASYNC_KEYS.OFFER_CODE);
        if (!storedOfferCode) {
          const legacyOfferCode = await getValueFromAsync('@app_ios_offer_code');
          if (legacyOfferCode) {
            storedOfferCode = legacyOfferCode;
            // Migrate to new key
            await saveValueInAsync(ASYNC_KEYS.OFFER_CODE, legacyOfferCode);
            verboseLog('Migrated offer code from legacy iOS key to new key');
          }
        }

        verboseLog(`User ID found: ${uId ? 'Yes' : 'No'}`);
        verboseLog(`Referrer link found: ${refLink ? 'Yes' : 'No'}`);
        verboseLog(`Company code found: ${companyCodeFromStorage ? 'Yes' : 'No'}`);
        verboseLog(`Offer Code found: ${storedOfferCode ? 'Yes' : 'No'}`);

        if (uId && refLink) {
          setUserId(uId);
          setReferrerLink(refLink);
          verboseLog('User ID and referrer link restored from storage');
        }

        if (companyCodeFromStorage) {
          setCompanyCode(companyCodeFromStorage);
          companyCodeRef.current = companyCodeFromStorage;
          verboseLog('Company code restored from storage');
        }

        if (storedOfferCode) {
          setOfferCode(storedOfferCode);
          verboseLog('Offer Code restored from storage');
        }
      } catch (error) {
        errorLog(`ERROR ~ fetchAsyncEssentials: ${error}`);
        verboseLog(`Error loading from AsyncStorage: ${error}`);
      }
    };

    fetchAsyncEssentials();
  }, []);

  // Cleanup callback on unmount
  useEffect(() => {
    return () => {
      insertAffiliateIdentifierChangeCallbackRef.current = null;
    };
  }, []);

  // Deep link event listeners - equivalent to iOS AppDelegate methods
  useEffect(() => {
    if (!isInitialized) return;

    // Handle app launch with URL (equivalent to didFinishLaunchingWithOptions)
    const handleInitialURL = async () => {
      try {
        const initialUrl = await Linking.getInitialURL();
        if (initialUrl) {
          verboseLog(`App launched with URL: ${initialUrl}`);
          const handled = await handleDeepLink(initialUrl);
          if (handled) {
            verboseLog('URL was handled by Insert Affiliate SDK');
          } else {
            verboseLog('URL was not handled by Insert Affiliate SDK');
          }
        }
      } catch (error) {
        loggerRef.current.error('Error getting initial URL:', error);
      }
    };

    // Handle URL opening while app is running (equivalent to open url)
    const handleUrlChange = async (event: { url: string }) => {
      try {
        verboseLog(`URL opened while app running: ${event.url}`);
        const handled = await handleDeepLink(event.url);
        if (handled) {
          verboseLog('URL was handled by Insert Affiliate SDK');
        } else {
          verboseLog('URL was not handled by Insert Affiliate SDK');
        }
      } catch (error) {
        loggerRef.current.error('Error handling URL change:', error);
      }
    };

    // Platform-specific deep link handler
    const handleDeepLink = async (url: string): Promise<boolean> => {
      try {
        verboseLog(`Platform detection: Platform.OS = ${Platform.OS}`);

        // App Links (Android) and Universal Links (iOS) both use https://
        // Route these through handleInsertLinks which handles both
        if (url.startsWith('https://') || url.startsWith('http://')) {
          verboseLog('Routing https URL to handleInsertLinks');
          return await handleInsertLinks(url);
        }

        if (Platform.OS === 'ios') {
          verboseLog('Routing to iOS handler (handleInsertLinks)');
          return await handleInsertLinks(url);
        } else if (Platform.OS === 'android') {
          verboseLog('Routing to Android handler (handleInsertLinkAndroid)');
          return await handleInsertLinkAndroid(url);
        }
        verboseLog(`Unrecognized platform: ${Platform.OS}`);
        return false;
      } catch (error) {
        verboseLog(`Error handling deep link: ${error}`);
        return false;
      }
    };

    // Set up listeners
    const urlListener = Linking.addEventListener('url', handleUrlChange);
    
    // Handle initial URL
    handleInitialURL();

    // Cleanup
    return () => {
      urlListener?.remove();
    };
  }, [isInitialized]);

  // EFFECT TO HANDLE INSTALL REFERRER ON ANDROID
  useEffect(() => {
    
    if (Platform.OS === 'android' && isInitialized && insertLinksEnabled) {      verboseLog('Install referrer effect - Platform.OS is android, isInitialized is true, and insertLinksEnabled is true');
      // Ensure user ID is generated before processing install referrer
      const initializeAndCapture = async () => {
        await generateThenSetUserID();
        verboseLog('Install referrer effect - Generating user ID and capturing install referrer');
        captureInstallReferrer();
      };
      initializeAndCapture();
    }
  }, [isInitialized, insertLinksEnabled]);

  async function generateThenSetUserID() {
    verboseLog('Getting or generating user ID...');
    let userId = await getValueFromAsync(ASYNC_KEYS.USER_ID);
    
    if (!userId) {
      verboseLog('No existing user ID found, generating new one...');
      userId = generateUserID();
      setUserId(userId);
      await saveValueInAsync(ASYNC_KEYS.USER_ID, userId);
      verboseLog(`Generated and saved new user ID: ${userId}`);
    } else {
      verboseLog(`Found existing user ID: ${userId}`);
      setUserId(userId);
    }

    return userId;
  }

  const generateUserID = () => {
    const characters =
      'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let uniqueId = '';
    for (let i = 0; i < 6; i++) {
      const randomIndex = Math.floor(Math.random() * characters.length);
      uniqueId += characters[randomIndex];
    }
    return uniqueId;
  };

  const reset = (): void => {
    setCompanyCode(null);
    setIsInitialized(false);
    loggerRef.current.info('SDK has been reset.');
  };

  // MARK: Deep Link Handling
  // Helper function to parse URLs in React Native compatible way
  const parseURL = (url: string) => {
    try {
      // Extract protocol
      const protocolMatch = url.match(/^([^:]+):/);
      const protocol = protocolMatch ? protocolMatch[1] + ':' : '';
      
      // Extract hostname for https URLs
      let hostname = '';
      if (protocol === 'https:' || protocol === 'http:') {
        const hostnameMatch = url.match(/^https?:\/\/([^\/]+)/);
        hostname = hostnameMatch ? hostnameMatch[1] : '';
      }
      
      return {
        protocol,
        hostname,
        href: url
      };
    } catch (error) {
      return {
        protocol: '',
        hostname: '',
        href: url
      };
    }
  };

  // Handles Android deep links with insertAffiliate parameter
  const handleInsertLinkAndroid = async (url: string): Promise<boolean> => {
    try {
      // Check if deep links are enabled
      if (!insertLinksEnabled) {
        verboseLog('Deep links are disabled, not handling Android URL');
        return false;
      }

      verboseLog(`Processing Android deep link: ${url}`);

      if (!url || typeof url !== 'string') {
        verboseLog('Invalid URL provided to handleInsertLinkAndroid');
        return false;
      }

      // Parse the URL to extract query parameters (React Native compatible)
      // URLSearchParams is not available in React Native, so parse manually
      let insertAffiliate: string | null = null;
      const queryIndex = url.indexOf('?');
      if (queryIndex !== -1) {
        const queryString = url.substring(queryIndex + 1);
        const params = queryString.split('&');
        for (const param of params) {
          const [key, value] = param.split('=');
          if (key === 'insertAffiliate' && value) {
            insertAffiliate = decodeURIComponent(value);
            break;
          }
        }
      }

      if (insertAffiliate && insertAffiliate.length > 0) {
        verboseLog(`Found insertAffiliate parameter: ${insertAffiliate}`);

        await storeInsertAffiliateIdentifier({ link: insertAffiliate, source: 'deep_link_android' });

        return true;
      } else {
        verboseLog('No insertAffiliate parameter found in Android deep link');
        return false;
      }
    } catch (error) {
      verboseLog(`Error handling Android deep link: ${error}`);
      return false;
    }
  };

  // MARK: Play Install Referrer
  /**
   * Captures install referrer data from Google Play Store
   * This method automatically extracts referral parameters and processes them
   */
  const captureInstallReferrer = async (retryCount: number = 0): Promise<boolean> => {
    try {
      // Check if deep links are enabled
      if (!insertLinksEnabled) {
        verboseLog('Deep links are disabled, not processing install referrer');
        return false;
      }

      // Check if we're on Android
      if (Platform.OS !== 'android') {
        verboseLog('Install referrer is only available on Android');
        return false;
      }

      verboseLog(`Starting install referrer capture... (attempt ${retryCount + 1})`);

      // Convert callback-based API to Promise with timeout
      const referrerData = await new Promise<PlayInstallReferrerInfo | null>((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('Install referrer request timed out'));
        }, 10000); // 10 second timeout

        PlayInstallReferrer.getInstallReferrerInfo((info, error) => {
          clearTimeout(timeout);
          if (error) {
            reject(error);
          } else {
            resolve(info);
          }
        });
      });
      
      if (referrerData && referrerData.installReferrer) {
        verboseLog(`Raw install referrer data: ${referrerData.installReferrer}`);

        const success = await processInstallReferrerData(referrerData.installReferrer);
        
        if (success) {
          verboseLog('Install referrer processed successfully');
          return true;
        } else {
          verboseLog('No insertAffiliate parameter found in install referrer');
          return false;
        }
      } else {
        verboseLog('No install referrer data found');
        return false;
      }
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      verboseLog(`Error capturing install referrer (attempt ${retryCount + 1}): ${errorMessage}`);
      
      // Check if this is a retryable error and we haven't exceeded max retries
      const isRetryableError = errorMessage.includes('SERVICE_UNAVAILABLE') || 
                              errorMessage.includes('DEVELOPER_ERROR') ||
                              errorMessage.includes('timed out') ||
                              errorMessage.includes('SERVICE_DISCONNECTED');
      
      const maxRetries = 3;
      const retryDelay = Math.min(1000 * Math.pow(2, retryCount), 10000); // Exponential backoff, max 10s
      
      if (isRetryableError && retryCount < maxRetries) {
        verboseLog(`Retrying install referrer capture in ${retryDelay}ms...`);
        
        // Schedule retry
        setTimeout(() => {
          captureInstallReferrer(retryCount + 1);
        }, retryDelay);
        
        return false;
      } else {
        verboseLog(`Install referrer capture failed after ${retryCount + 1} attempts`);
        return false;
      }
    }
  };

  /**
   * Processes the raw install referrer data and extracts insertAffiliate parameter
   * @param rawReferrer The raw referrer string from Play Store
   */
  const processInstallReferrerData = async (rawReferrer: string): Promise<boolean> => {
    try {
      verboseLog('Processing install referrer data...');
      
      if (!rawReferrer || rawReferrer.length === 0) {
        verboseLog('No referrer data provided');
        return false;
      }

      verboseLog(`Raw referrer data: ${rawReferrer}`);
      
      // Parse the referrer string directly for insertAffiliate parameter
      let insertAffiliate: string | null = null;
      
      if (rawReferrer.includes('insertAffiliate=')) {
        const params = rawReferrer.split('&');
        for (const param of params) {
          if (param.startsWith('insertAffiliate=')) {
            insertAffiliate = param.substring('insertAffiliate='.length);
            break;
          }
        }
      }
      
      verboseLog(`Extracted insertAffiliate parameter: ${insertAffiliate}`);
      
      // If we have insertAffiliate parameter, use it as the affiliate identifier
      if (insertAffiliate && insertAffiliate.length > 0) {
        verboseLog(`Found insertAffiliate parameter, setting as affiliate identifier: ${insertAffiliate}`);
        await storeInsertAffiliateIdentifier({ link: insertAffiliate, source: 'install_referrer' });

        return true;
      } else {
        verboseLog('No insertAffiliate parameter found in referrer data');
        return false;
      }
      
    } catch (error) {
      verboseLog(`Error processing install referrer data: ${error}`);
      return false;
    }
  };

  // Handles Insert Links deep linking - equivalent to iOS handleInsertLinks
  const handleInsertLinksImpl = async (url: string): Promise<boolean> => {
    try {
      loggerRef.current.info(`Attempting to handle URL: ${url}`);

      if (!url || typeof url !== 'string') {
        loggerRef.current.info('Invalid URL provided to handleInsertLinks');
        return false;
      }

      // Check if deep links are enabled synchronously
      if (!insertLinksEnabled) {
        loggerRef.current.info('Deep links are disabled, not handling URL');
        return false;
      }

      const urlObj = parseURL(url);

      // Handle custom URL schemes (ia-companycode://shortcode)
      if (urlObj.protocol && urlObj.protocol.startsWith('ia-')) {
        return await handleCustomURLScheme(url, urlObj.protocol);
      }

      // Handle universal links from insertaffiliate.link
      if (urlObj.protocol === 'https:' && urlObj.hostname?.includes('insertaffiliate.link')) {
        return await handleUniversalLink(url);
      }

      // Handle universal links from any https domain (custom domains)
      // iOS only delivers universal links for domains in Associated Domains entitlement
      if (urlObj.protocol === 'https:') {
        return await handleCustomDomainUniversalLink(url);
      }

      return false;
    } catch (error) {
      loggerRef.current.error('Error handling Insert Link:', error);
      verboseLog(`Error in handleInsertLinks: ${error}`);
      return false;
    }
  };

  // Handle custom URL schemes like ia-companycode://shortcode
  const handleCustomURLScheme = async (url: string, protocol: string): Promise<boolean> => {
    try {
      const scheme = protocol.replace(':', '');
      
      if (!scheme.startsWith('ia-')) {
        return false;
      }

      // Extract company code from scheme (remove "ia-" prefix)
      const companyCode = scheme.substring(3);
      
      const shortCode = parseShortCodeFromURLString(url);
      if (!shortCode) {
        loggerRef.current.info(`Failed to parse short code from deep link: ${url}`);
        return false;
      }

      loggerRef.current.info(`Custom URL scheme detected - Company: ${companyCode}, Short code: ${shortCode}`);

      // Validate company code matches initialized one
      const activeCompanyCode = await getActiveCompanyCode();
      if (activeCompanyCode && companyCode.toLowerCase() !== activeCompanyCode.toLowerCase()) {
        loggerRef.current.info(`Warning: URL company code (${companyCode}) doesn't match initialized company code (${activeCompanyCode})`);
      }

      // If URL scheme is used, we can straight away store the short code as the referring link
      await storeInsertAffiliateIdentifier({ link: shortCode, source: 'deep_link_ios' });

      // System info not needed here - affiliate code already received via URL scheme

      return true;
    } catch (error) {
      loggerRef.current.error('Error handling custom URL scheme:', error);
      return false;
    }
  };

  // Handle universal links like https://insertaffiliate.link/companycode/shortcode
  // Also supports legacy format: https://insertaffiliate.link/V1/companycode/shortcode
  const handleUniversalLink = async (url: string): Promise<boolean> => {
    try {
      const pathMatch = url.match(/^https?:\/\/[^\/]+(\/[^?#]*)?/);
      const pathname = pathMatch?.[1] || '';
      const pathComponents = pathname.split('/').filter(segment => segment.length > 0);

      let companyCode: string;
      let shortCode: string;

      if (pathComponents.length >= 3 && pathComponents[0] === 'V1') {
        // Legacy format: /V1/companycode/shortcode
        companyCode = pathComponents[1];
        shortCode = pathComponents[2];
      } else if (pathComponents.length >= 2) {
        // Current format: /companycode/shortcode
        companyCode = pathComponents[0];
        shortCode = pathComponents[1];
      } else {
        loggerRef.current.info(`Invalid universal link format: ${url}`);
        return false;
      }

      loggerRef.current.info(`Universal link detected - Company: ${companyCode}, Short code: ${shortCode}`);

      const activeCompanyCode = await getActiveCompanyCode();
      if (activeCompanyCode && companyCode.toLowerCase() !== activeCompanyCode.toLowerCase()) {
        loggerRef.current.info(`Warning: URL company code (${companyCode}) doesn't match initialized company code (${activeCompanyCode})`);
      }

      await validateAndStoreShortCode(shortCode, companyCode, Platform.OS === 'android' ? 'app_link' : 'universal_link');
      return true;
    } catch (error) {
      loggerRef.current.error('Error handling universal link:', error);
      return false;
    }
  };

  // Handle universal links from custom domains (e.g. https://links.yourcompany.com/companycode/shortcode)
  // iOS only delivers universal links for domains in the app's Associated Domains entitlement
  const handleCustomDomainUniversalLink = async (url: string): Promise<boolean> => {
    try {
      const pathMatch = url.match(/^https?:\/\/[^\/]+(\/[^?#]*)?/);
      const pathname = pathMatch?.[1] || '';
      const pathComponents = pathname.split('/').filter(segment => segment.length > 0);

      if (pathComponents.length < 2) {
        return false;
      }

      const urlCompanyCode = pathComponents[0];
      const shortCode = pathComponents[1];

      const activeCompanyCode = await getActiveCompanyCode();
      if (!activeCompanyCode) return false;

      if (urlCompanyCode.toLowerCase() !== activeCompanyCode.toLowerCase()) {
        loggerRef.current.info(`Custom domain universal link company code (${urlCompanyCode}) doesn't match initialized company code (${activeCompanyCode}), ignoring`);
        return false;
      }

      loggerRef.current.info(`Custom domain universal link detected - Short code: ${shortCode}`);
      await validateAndStoreShortCode(shortCode, activeCompanyCode, Platform.OS === 'android' ? 'app_link' : 'universal_link');
      return true;
    } catch (error) {
      loggerRef.current.error('Error handling custom domain universal link:', error);
      return false;
    }
  };

  // Asks the backend to validate a short code from a link, then stores the server's user code.
  // An explicit "not found" (404, or an error in the body) discards the code. When the server can't
  // confirm or reject it (network failure, server error, unreadable response), the code from the
  // link is stored rather than losing the attribution.
  const validateAndStoreShortCode = async (shortCode: string, linkCompanyCode: string, source: AffiliateAssociationSource): Promise<void> => {
    const uppercasedShortCode = shortCode.toUpperCase();

    // Storing the same code is a no-op, so skip the call (it counts as a click)
    const existingLink = await getValueFromAsync(ASYNC_KEYS.REFERRER_LINK);
    if (existingLink && existingLink.toUpperCase() === uppercasedShortCode) {
      verboseLog(`Short code ${uppercasedShortCode} is already stored, skipping lookup`);
      return;
    }

    let userCode: string | null = null;
    let unverifiedReason: string | null = null;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    try {
      const url = `https://insertaffiliate.link/V1/getDeepLinkData/${encodeURIComponent(linkCompanyCode)}/${encodeURIComponent(uppercasedShortCode)}`;
      verboseLog(`Fetching deep link data from: ${url}`);

      const response = await fetch(url, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
      });
      verboseLog(`Deep link data response status: ${response.status}`);

      if (response.status === 404) {
        loggerRef.current.error(`Deep link not found. The short code '${uppercasedShortCode}' may not exist for company '${linkCompanyCode}'. Not storing it.`);
        return;
      }

      if (response.status === 429) {
        loggerRef.current.warn(`Rate limited. The short code '${uppercasedShortCode}' was not stored.`);
        return;
      }

      if (response.status !== 200) {
        verboseLog(`Deep link data API error (${response.status})`);
        unverifiedReason = 'The server could not confirm the short code';
      } else {
        const responseText = await response.text();
        if (!responseText) {
          unverifiedReason = 'The server returned no data';
        } else {
          let json: any = null;
          try {
            json = JSON.parse(responseText);
          } catch (parseError) {
            verboseLog(`Failed to parse deep link data: ${parseError}`);
          }

          if (json === null || typeof json !== 'object') {
            unverifiedReason = 'The server response could not be parsed';
          } else if (typeof json.error === 'string') {
            loggerRef.current.error(`API returned error: ${json.error}. The short code '${uppercasedShortCode}' was not found. Not storing it.`);
            return;
          } else if (typeof json.data?.deepLink?.userCode === 'string' && json.data.deepLink.userCode.length > 0) {
            verboseLog(`User code extracted: ${json.data.deepLink.userCode}`);
            userCode = json.data.deepLink.userCode;
          } else {
            unverifiedReason = 'The server response did not include a user code';
          }
        }
      }
    } catch (error) {
      verboseLog(`Error fetching deep link data: ${error}`);
      unverifiedReason = 'Could not reach the server';
    } finally {
      clearTimeout(timeoutId);
    }

    if (userCode) {
      await storeInsertAffiliateIdentifier({ link: userCode, source });
      return;
    }

    loggerRef.current.info(`${unverifiedReason}. Storing short code '${uppercasedShortCode}' from the link without server confirmation.`);
    await storeInsertAffiliateIdentifier({ link: uppercasedShortCode, source });
  };

  // Parse short code from URL
  const parseShortCodeFromURL = (url: URL): string | null => {
    try {
      // For custom schemes like ia-companycode://shortcode, everything after :// is the short code
      // Remove leading slash from pathname
      return url.pathname.startsWith('/') ? url.pathname.substring(1) : url.pathname;
    } catch (error) {
      verboseLog(`Error parsing short code from URL: ${error}`);
      return null;
    }
  };

  // Parse shortcode from query parameter (new format: scheme://insert-affiliate?code=SHORTCODE)
  const parseShortCodeFromQuery = (url: string): string | null => {
    try {
      const queryIndex = url.indexOf('?');
      if (queryIndex !== -1) {
        const queryString = url.substring(queryIndex + 1);
        const params = queryString.split('&');
        for (const param of params) {
          const [key, value] = param.split('=');
          if (key === 'code' && value) {
            return decodeURIComponent(value);
          }
        }
      }
      return null;
    } catch (error) {
      verboseLog(`Error parsing short code from query: ${error}`);
      return null;
    }
  };

  const parseShortCodeFromURLString = (url: string): string | null => {
    try {
      // First try to extract from query parameter (new format: scheme://insert-affiliate?code=SHORTCODE)
      const queryCode = parseShortCodeFromQuery(url);
      if (queryCode) {
        loggerRef.current.info(`Found short code in query parameter: ${queryCode}`);
        return queryCode;
      }

      // Fall back to path format (legacy: scheme://SHORTCODE)
      const match = url.match(/^[^:]+:\/\/(.+)$/);
      if (match) {
        let shortCode = match[1];
        // Remove leading slash if present
        shortCode = shortCode.startsWith('/') ? shortCode.substring(1) : shortCode;
        // If the path is 'insert-affiliate' (from new format without code param), return null
        if (shortCode === 'insert-affiliate' || shortCode.startsWith('insert-affiliate?')) {
          return null;
        }
        loggerRef.current.info(`Found short code in URL path (legacy format): ${shortCode}`);
        return shortCode;
      }
      return null;
    } catch (error) {
      verboseLog(`Error parsing short code from URL string: ${error}`);
      return null;
    }
  };

  // Helper funciton Storage / Retrieval
  const saveValueInAsync = async (key: string, value: string) => {
    await AsyncStorage.setItem(key, value);
  };

  const getValueFromAsync = async (key: string) => {
    const response = await AsyncStorage.getItem(key);
    return response;
  };

  const clearAsyncStorage = async () => {
    await AsyncStorage.clear();
  };

  // Helper function to get company code from ref or storage (uses ref to avoid stale closures)
  const getActiveCompanyCode = async (): Promise<string | null> => {
    verboseLog('Getting active company code...');
    let activeCompanyCode = companyCodeRef.current;
    verboseLog(`Company code in ref: ${activeCompanyCode || 'empty'}`);

    if (!activeCompanyCode || (activeCompanyCode.trim() === '' && activeCompanyCode !== null)) {
      verboseLog('Company code not in ref, checking AsyncStorage...');
      activeCompanyCode = await getValueFromAsync(ASYNC_KEYS.COMPANY_CODE);
      verboseLog(`Company code in AsyncStorage: ${activeCompanyCode || 'empty'}`);

      if (activeCompanyCode) {
        // Update ref and state for future use
        companyCodeRef.current = activeCompanyCode;
        setCompanyCode(activeCompanyCode);
        verboseLog('Updated ref and React state with company code from storage');
      }
    }
    return activeCompanyCode;
  };

  // Helper function for verbose logging (uses ref to avoid stale closures)
  const verboseLog = (message: string) => {
    if (verboseLoggingRef.current) {
      loggerRef.current.debug(`[VERBOSE] ${message}`);
    }
  };

  // Helper function to log errors
  const errorLog = (message: string, type?: 'error' | 'warn' | 'log') => {
    switch (type) {
      case 'error':
        loggerRef.current.error(`ENCOUNTER ERROR ~ ${message}`);
        break;
      case 'warn':
        loggerRef.current.warn(`ENCOUNTER WARNING ~ ${message}`);
        break;
      default:
        loggerRef.current.info(`LOGGING ~ ${message}`);
        break;
    }
  };

  // Reports a new affiliate association to the backend for tracking.
  // Only reports each unique affiliateIdentifier once to prevent duplicates.
  const reportAffiliateAssociationIfNeeded = async (
    affiliateIdentifier: string,
    source: AffiliateAssociationSource
  ): Promise<void> => {
    try {
      const activeCompanyCode = await getActiveCompanyCode();
      if (!activeCompanyCode) {
        verboseLog('Cannot report affiliate association: no company code available');
        return;
      }

      // Get the set of already-reported affiliate identifiers
      const reportedAssociationsJson = await AsyncStorage.getItem(ASYNC_KEYS.REPORTED_AFFILIATE_ASSOCIATIONS);
      const reportedAssociations: string[] = reportedAssociationsJson ? JSON.parse(reportedAssociationsJson) : [];

      // Check if this affiliate identifier has already been reported
      if (reportedAssociations.includes(affiliateIdentifier)) {
        verboseLog(`Affiliate association already reported for: ${affiliateIdentifier}, skipping`);
        return;
      }

      verboseLog(`Reporting new affiliate association: ${affiliateIdentifier} (source: ${source})`);

      const response = await fetch('https://api.insertaffiliate.com/V1/onboarding/affiliate-associated', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          companyId: activeCompanyCode,
          affiliateIdentifier: affiliateIdentifier,
          source: source,
          timestamp: new Date().toISOString(),
        }),
      });

      if (response.ok) {
        // Add to reported set and persist
        reportedAssociations.push(affiliateIdentifier);
        await AsyncStorage.setItem(ASYNC_KEYS.REPORTED_AFFILIATE_ASSOCIATIONS, JSON.stringify(reportedAssociations));
        verboseLog(`Affiliate association reported successfully for: ${affiliateIdentifier}`);
      } else {
        verboseLog(`Affiliate association report failed with status: ${response.status}`);
      }
    } catch (error) {
      // Silently fail - this is non-critical telemetry
      verboseLog(`Affiliate association report error: ${error}`);
    }
  };

  // Reports SDK initialization to the backend for onboarding verification.
  // Only reports once per install to minimize server load.
  const reportSdkInitIfNeeded = async (companyCode: string, verboseLogging: boolean): Promise<void> => {
    try {
      // Only report once per install
      const alreadyReported = await AsyncStorage.getItem(ASYNC_KEYS.SDK_INIT_REPORTED);
      if (alreadyReported === 'true') {
        return;
      }

      if (verboseLoggingRef.current) {
        loggerRef.current.info('Reporting SDK initialization for onboarding verification...');
      }

      const response = await fetch('https://api.insertaffiliate.com/V1/onboarding/sdk-init', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ companyId: companyCode }),
      });

      if (response.ok) {
        await AsyncStorage.setItem(ASYNC_KEYS.SDK_INIT_REPORTED, 'true');
        if (verboseLoggingRef.current) {
          loggerRef.current.info('SDK initialization reported successfully');
        }
      } else if (verboseLoggingRef.current) {
        loggerRef.current.info(`SDK initialization report failed with status: ${response.status}`);
      }
    } catch (error) {
      // Silently fail - this is non-critical telemetry
      if (verboseLoggingRef.current) {
        loggerRef.current.info(`SDK initialization report error: ${error}`);
      }
    }
  };

  // MARK: - Deep Linking Utilities
  
  // Retrieves and validates clipboard content for UUID format
  const getClipboardUUID = async (): Promise<string | null> => {
    // Check if clipboard access is enabled
    if (!insertLinksClipboardEnabledRef.current) {
      return null;
    }
    
    verboseLog('Getting clipboard UUID');
    
    try {
      const clipboardString = await Clipboard.getString();

      if (!clipboardString) {
        verboseLog('No clipboard string found or access denied');
        return null;
      }

      const trimmedString = clipboardString.trim();
      
      if (isValidUUID(trimmedString)) {
        verboseLog(`Valid clipboard UUID found: ${trimmedString}`);
        return trimmedString;
      }
      
      verboseLog(`Invalid clipboard UUID found: ${trimmedString}`);
      return null;
    } catch (error) {
      verboseLog(`Clipboard access error: ${error}`);
      return null;
    }
  };

  // Validates if a string is a properly formatted UUID (36 characters)
  const isValidUUID = (string: string): boolean => {
    if (string.length !== 36) return false;
    
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(string);
  };

  // MARK: - System Info Collection
  
  // Gets network connection type and interface information
  const getNetworkInfo = async (): Promise<{[key: string]: any}> => {
    try {
      const connectionInfo = {
        connectionType: 'unknown',
        interfaceTypes: [] as string[],
        isExpensive: false,
        isConstrained: false,
        status: 'disconnected',
        availableInterfaces: [] as string[]
      };

      try {
        // Use NetInfo to get accurate network information
        const netInfo = await NetInfo.fetch();
        
        connectionInfo.status = netInfo.isConnected ? 'connected' : 'disconnected';
        connectionInfo.connectionType = netInfo.type || 'unknown';
        connectionInfo.isExpensive = netInfo.isInternetReachable === false ? true : false;
        connectionInfo.isConstrained = false; // NetInfo doesn't provide this directly
        
        // Map NetInfo types to our interface format
        if (netInfo.type) {
          connectionInfo.interfaceTypes = [netInfo.type];
          connectionInfo.availableInterfaces = [netInfo.type];
        }
        
        // Additional details if available
        if (netInfo.details && 'isConnectionExpensive' in netInfo.details) {
          connectionInfo.isExpensive = netInfo.details.isConnectionExpensive || false;
        }
        
      } catch (error) {
        verboseLog(`Network info fetch failed: ${error}`);
        // Fallback to basic connectivity test
        try {
          const response = await fetch('https://www.google.com/favicon.ico', {
            method: 'HEAD'
          });
          if (response.ok) {
            connectionInfo.status = 'connected';
          }
        } catch (fetchError) {
          verboseLog(`Fallback connectivity test failed: ${fetchError}`);
        }
      }

      return connectionInfo;
    } catch (error) {
      verboseLog(`Error getting network info: ${error}`);
      return {
        connectionType: 'unknown',
        interfaceTypes: [],
        isExpensive: false,
        isConstrained: false,
        status: 'disconnected',
        availableInterfaces: []
      };
    }
  };
  

  const getNetworkPathInfo = async (): Promise<{[key: string]: any}> => {
    try {
      const netInfo = await NetInfo.fetch();
      
      // Default values - only set to true when proven
      let supportsIPv4 = false;
      let supportsIPv6 = false;
      let supportsDNS = false;
      let hasUnsatisfiedGateway = false;
      let gatewayCount = 0;
      let gateways: string[] = [];
      let interfaceDetails: Array<{[key: string]: any}> = [];

      if (netInfo.details && netInfo.isConnected) {
        supportsIPv4 = true;
        
        // IPv6 support based on interface type (following Swift logic)
        if (netInfo.type === 'wifi' || netInfo.type === 'cellular' || netInfo.type === 'ethernet') {
          supportsIPv6 = true;
        } else {
          supportsIPv6 = false;
        }
        
        supportsDNS = netInfo.isInternetReachable === true;
        
        // Get interface details from NetInfo
        if (netInfo.details && 'isConnectionExpensive' in netInfo.details) {
          // This is a cellular connection
          interfaceDetails.push({
            name: 'cellular',
            index: 0,
            type: 'cellular'
          });
        } else if (netInfo.type === 'wifi') {
          interfaceDetails.push({
            name: 'en0',
            index: 0,
            type: 'wifi'
          });
        } else if (netInfo.type === 'ethernet') {
          interfaceDetails.push({
            name: 'en0',
            index: 0,
            type: 'wiredEthernet'
          });
        }
        
        gatewayCount = interfaceDetails.length;
        hasUnsatisfiedGateway = gatewayCount === 0;
        
        // For React Native, we can't easily get actual gateway IPs
        // but we can indicate if we have network connectivity
        if (netInfo.isConnected) {
          gateways = ['default']; // Placeholder since we can't get actual gateway IPs
        }
      }
      
      // Fallback if NetInfo doesn't provide enough details
      if (interfaceDetails.length === 0) {
        interfaceDetails = [{
          name: 'en0',
          index: 0,
          type: netInfo.type || 'unknown'
        }];
        gatewayCount = 1;
        hasUnsatisfiedGateway = false;
        gateways = ['default'];
      }
      
      return {
        supportsIPv4,
        supportsIPv6,
        supportsDNS,
        hasUnsatisfiedGateway,
        gatewayCount,
        gateways,
        interfaceDetails
      };
      
    } catch (error) {
      verboseLog(`Error getting network path info: ${error}`);
      
      // Fallback to basic defaults if NetInfo fails
      return {
        supportsIPv4: true,
        supportsIPv6: false,
        supportsDNS: true,
        hasUnsatisfiedGateway: false,
        gatewayCount: 1,
        gateways: ['default'],
        interfaceDetails: [{
          name: 'en0',
          index: 0,
          type: 'unknown'
        }]
      };
    }
  };

  // Collects basic system information for deep linking (non-identifying data only)
  const getSystemInfo = async (): Promise<{[key: string]: any}> => {
    const systemInfo: {[key: string]: any} = {};

    try {
      systemInfo.systemName = await DeviceInfo.getSystemName();
      systemInfo.systemVersion = await DeviceInfo.getSystemVersion();
      systemInfo.model = await DeviceInfo.getModel();
      systemInfo.localizedModel = await DeviceInfo.getModel();
      systemInfo.isPhysicalDevice = !(await DeviceInfo.isEmulator());
      systemInfo.bundleId = await DeviceInfo.getBundleId();
      
      // Map device type to more readable format
      const deviceType = await DeviceInfo.getDeviceType();
      systemInfo.deviceType = deviceType === 'Handset' ? 'mobile' : deviceType;
    } catch (error) {
      verboseLog(`Error getting device info: ${error}`);
      // Fallback to basic platform detection
      systemInfo.systemName = 'iOS';
      systemInfo.systemVersion = Platform.Version.toString();
      systemInfo.model = 'iPhone';
      systemInfo.localizedModel = systemInfo.model;
      systemInfo.isPhysicalDevice = true; // Assume physical device if we can't detect
      systemInfo.bundleId = 'null'; // Fallback if we can't get bundle ID
      systemInfo.deviceType = 'unknown';
    }

    if (verboseLoggingRef.current) {
      loggerRef.current.info('system info:', systemInfo);
    }

    return systemInfo;
  };

  const getEnhancedSystemInfo = async (): Promise<{[key: string]: any}> => {
    verboseLog('Collecting enhanced system information...');
    
    let systemInfo = await getSystemInfo();

    verboseLog(`System info: ${JSON.stringify(systemInfo)}`);
    
    try {
      // Add timestamp
      const now = new Date();
      systemInfo.requestTime = now.toISOString();
      systemInfo.requestTimestamp = Math.floor(now.getTime());
      
      // Add user agent style information
      const systemName = systemInfo.systemName;
      const systemVersion = systemInfo.systemVersion;
      const model = systemInfo.model;
      
      systemInfo.userAgent = `${model}; ${systemName} ${systemVersion}`;
      
      // Add screen dimensions and device pixel ratio (matching exact field names)
      const { width, height } = Dimensions.get('window');
      const pixelRatio = PixelRatio.get();
      
      systemInfo.screenWidth = Math.floor(width);
      systemInfo.screenHeight = Math.floor(height);
      systemInfo.screenAvailWidth = Math.floor(width);
      systemInfo.screenAvailHeight = Math.floor(height);
      systemInfo.devicePixelRatio = pixelRatio;
      systemInfo.screenColorDepth = 24;
      systemInfo.screenPixelDepth = 24;
      

      try {
        systemInfo.hardwareConcurrency = await DeviceInfo.getTotalMemory() / (1024 * 1024 * 1024); // Convert to GB
      } catch (error) {
        systemInfo.hardwareConcurrency = 4; // Fallback assumption
      }
      systemInfo.maxTouchPoints = 5; // Default for mobile devices
      
      // Add screen dimensions (native mobile naming)
      systemInfo.screenInnerWidth = Math.floor(width);
      systemInfo.screenInnerHeight = Math.floor(height);
      systemInfo.screenOuterWidth = Math.floor(width);
      systemInfo.screenOuterHeight = Math.floor(height);
      
      // Add clipboard UUID if available
      const clipboardUUID = await getClipboardUUID();
      if (clipboardUUID) {
        systemInfo.clipboardID = clipboardUUID;
        verboseLog(`Found valid clipboard UUID: ${clipboardUUID}`);
      } else {
        if (insertLinksClipboardEnabledRef.current) {
          verboseLog('Clipboard UUID not available - it may require NSPasteboardGeneralUseDescription in Info.plist');
        } else {
          verboseLog('Clipboard access is disabled - it may require NSPasteboardGeneralUseDescription in Info.plist');
        }
      }
      
      // Add language information using Intl API
      try {
        // Get locale with region information
        const locale = Intl.DateTimeFormat().resolvedOptions().locale;
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        
        // Try to get more specific locale information
        let bestLocale = locale;
        
        // If the locale doesn't have region info, try to infer from timezone
        if (!locale.includes('-') && timeZone) {
          try {
            // Create a locale-specific date formatter to get region
            const regionLocale = new Intl.DateTimeFormat(undefined, {
              timeZone: timeZone
            }).resolvedOptions().locale;
            
            if (regionLocale && regionLocale.includes('-')) {
              bestLocale = regionLocale;
            }
          } catch (e) {
            // Fallback to original locale
          }
        }
        
        // Try navigator.language as fallback for better region detection
        if (!bestLocale.includes('-') && typeof navigator !== 'undefined' && navigator.language) {
          bestLocale = navigator.language;
        }
        
        const parts = bestLocale.split('-');
        systemInfo.language = parts[0] || 'en';
        systemInfo.country = parts[1] || null; // Set to null instead of defaulting to 'US'
        systemInfo.languages = [bestLocale, parts[0] || 'en'];
      } catch (error) {
        verboseLog(`Error getting device locale: ${error}`);
        // Fallback to defaults
        systemInfo.language = 'en';
        systemInfo.country = null; // Set to null instead of defaulting to 'US'
        systemInfo.languages = ['en'];
      }
      
      // Add timezone info (matching exact field names)
      const timezoneOffset = new Date().getTimezoneOffset();
      systemInfo.timezoneOffset = -timezoneOffset;
      systemInfo.timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      
      // Add browser and platform info (matching exact field names)
      systemInfo.browserVersion = systemInfo.systemVersion;
      systemInfo.platform = systemInfo.systemName;
      systemInfo.os = systemInfo.systemName;
      systemInfo.osVersion = systemInfo.systemVersion;
      
      // Add network connection info
      verboseLog('Getting network info');

      const networkInfo = await getNetworkInfo();
      const pathInfo = await getNetworkPathInfo();

      verboseLog(`Network info: ${JSON.stringify(networkInfo)}`);
      verboseLog(`Network path info: ${JSON.stringify(pathInfo)}`);
      
      systemInfo.networkInfo = networkInfo;
      systemInfo.networkPath = pathInfo;
      
      // Update connection info with real data
      const connection: {[key: string]: any} = {};
      connection.type = networkInfo.connectionType || 'unknown';
      connection.isExpensive = networkInfo.isExpensive || false;
      connection.isConstrained = networkInfo.isConstrained || false;
      connection.status = networkInfo.status || 'unknown';
      connection.interfaces = networkInfo.availableInterfaces || [];
      connection.supportsIPv4 = pathInfo.supportsIPv4 || true;
      connection.supportsIPv6 = pathInfo.supportsIPv6 || false;
      connection.supportsDNS = pathInfo.supportsDNS || true;
      
      // Keep legacy fields for compatibility
      connection.downlink = networkInfo.connectionType === 'wifi' ? 100 : 10;
      connection.effectiveType = networkInfo.connectionType === 'wifi' ? '4g' : '3g';
      connection.rtt = networkInfo.connectionType === 'wifi' ? 20 : 100;
      connection.saveData = networkInfo.isConstrained || false;
      
      systemInfo.connection = connection;

      verboseLog(`Enhanced system info collected: ${JSON.stringify(systemInfo)}`);
      
      return systemInfo;
    } catch (error) {
      verboseLog(`Error collecting enhanced system info: ${error}`);
      return systemInfo;
    }
  };

  // Sends the clipboard ID with no device details, and nothing at all when there isn't one
  const sendClipboardIdToBackend = async (): Promise<void> => {
    const clipboardID = await getClipboardUUID();
    if (!clipboardID) {
      // Marked as done so the paste prompt doesn't come back on every launch
      await saveValueInAsync(ASYNC_KEYS.SYSTEM_INFO_SENT, 'true');
      verboseLog('Clipboard only: no click ID on the clipboard, nothing sent');
      return;
    }
    await sendSystemInfoToBackend({ clipboardID });
  };

  // Sends enhanced system info to the backend API for deep link event tracking
  const sendSystemInfoToBackend = async (systemInfo: {[key: string]: any}): Promise<void> => {
    if (verboseLoggingRef.current) {
      loggerRef.current.info('Sending system info to backend...');
    }
    
    try {
      const apiUrlString = 'https://insertaffiliate.link/V1/appDeepLinkEvents';
      
      verboseLog(`Sending request to: ${apiUrlString}`);

      const response = await axios.post(apiUrlString, systemInfo, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      verboseLog(`System info response status: ${response.status}`);
      if (response.data) {
        verboseLog(`System info response: ${JSON.stringify(response.data)}`);
      }

      // Try to parse backend response and persist matched short code if present
      if (response.data && typeof response.data === 'object') {
        const matchFound = response.data.matchFound || false;
        if (matchFound && response.data.matched_affiliate_shortCode && response.data.matched_affiliate_shortCode.length > 0) {
          const matchedShortCode = response.data.matched_affiliate_shortCode;
          verboseLog(`Storing Matched short code from backend: ${matchedShortCode}`);

          await storeInsertAffiliateIdentifier({ link: matchedShortCode, source: 'clipboard_match' });
        }
      }
      
      // Check for a successful response
      if (response.status >= 200 && response.status <= 299) {
        await saveValueInAsync(ASYNC_KEYS.SYSTEM_INFO_SENT, 'true');
        verboseLog('System info sent successfully');
      } else {
        verboseLog(`Failed to send system info with status code: ${response.status}`);
        if (response.data) {
          verboseLog(`Error response: ${JSON.stringify(response.data)}`);
        }
      }
    } catch (error) {
      verboseLog(`Error sending system info: ${error}`);
      verboseLog(`Network error sending system info: ${error}`);
    }
  };

  // MARK: Short Codes
  const isShortCode = (referringLink: string): boolean => {
    // Short codes are 3-25 characters and can include underscores
    const isValidCharacters = /^[a-zA-Z0-9_]+$/.test(referringLink);
    return isValidCharacters && referringLink.length >= 3 && referringLink.length <= 25;
  };

  const getAffiliateLookupResultImpl = async (affiliateCode: string, trackUsage: boolean = false): Promise<AffiliateLookupResult> => {
    try {
      const activeCompanyCode = await getActiveCompanyCode();
      if (!activeCompanyCode) {
        verboseLog('Cannot get affiliate details: no company code available');
        return { status: 'notConfigured', details: null };
      }

      const url = 'https://api.insertaffiliate.com/V1/checkAffiliateExists';
      const payload: Record<string, any> = {
        companyId: activeCompanyCode,
        affiliateCode: affiliateCode
      };

      if (trackUsage) {
        payload.trackUsage = true;
      }

      verboseLog(`Getting affiliate details for: ${affiliateCode}`);

      const response = await axios.post(url, payload, {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      verboseLog(`Affiliate details response: ${JSON.stringify(response.data)}`);

      if (response.status === 200 && response.data) {
        if (response.data.exists === true) {
          const affiliate = response.data.affiliate;
          if (affiliate) {
            verboseLog(`Retrieved affiliate details: ${JSON.stringify(affiliate)}`);
            return {
              status: 'found',
              details: {
                affiliateName: affiliate.affiliateName || '',
                affiliateShortCode: affiliate.affiliateShortCode || '',
                deeplinkurl: affiliate.deeplinkurl || ''
              },
            };
          }

          verboseLog(`Affiliate ${affiliateCode} exists but response is malformed (missing affiliate details)`);
          return { status: 'lookupFailed', details: null };
        }

        verboseLog(`Affiliate ${affiliateCode} not found`);
        return { status: 'notFound', details: null };
      }

      verboseLog(`Unexpected response checking affiliate: status ${response.status}`);
      return { status: 'lookupFailed', details: null };
    } catch (error) {
      verboseLog(`Error getting affiliate details: ${error}`);
      loggerRef.current.error('Error getting affiliate details:', error);
      return { status: 'lookupFailed', details: null };
    }
  };

  // Kept for backward compatibility: collapses 'notFound' and 'lookupFailed' into the same
  // null result, exactly as before. Use getAffiliateLookupResult if you need to tell an
  // invalid code apart from a backend outage.
  const getAffiliateDetailsImpl = async (affiliateCode: string): Promise<AffiliateDetails> => {
    const result = await getAffiliateLookupResultImpl(affiliateCode);
    return result.details;
  };

  const setShortCodeImpl = async (shortCode: string, options?: { onLookupFailed?: () => void }): Promise<boolean> => {
    loggerRef.current.info('Setting short code.');
    await generateThenSetUserID();

    // Validate it is a short code
    const capitalisedShortCode = shortCode.toUpperCase();
    isShortCode(capitalisedShortCode);

    // Check if the affiliate exists before storing
    const lookup = await getAffiliateLookupResultImpl(capitalisedShortCode, true);

    if (lookup.status === 'found') {
      // If affiliate exists, set the Insert Affiliate Identifier
      await storeInsertAffiliateIdentifier({ link: capitalisedShortCode, source: 'short_code_manual' });
      loggerRef.current.info(`Short code ${capitalisedShortCode} validated and stored successfully.`);
      return true;
    } else {
      loggerRef.current.warn(`Short code ${capitalisedShortCode} does not exist. Not storing.`);
      if (lookup.status === 'lookupFailed') {
        options?.onLookupFailed?.();
      }
      return false;
    }
  };

  async function getOrCreateUserAccountToken(): Promise<string> {
    let userAccountToken = await getValueFromAsync(ASYNC_KEYS.USER_ACCOUNT_TOKEN);

    if (!userAccountToken) {
      userAccountToken = UUID();
      await saveValueInAsync(ASYNC_KEYS.USER_ACCOUNT_TOKEN, userAccountToken);
    }

    return userAccountToken;
  };

  const returnUserAccountTokenAndStoreExpectedTransactionImpl = async (): Promise<string | null> => {
    try {
      const shortCode = await returnInsertAffiliateIdentifierImpl();
      if (!shortCode) {
        loggerRef.current.info('No affiliate stored - not saving expected transaction.');
        return null;
      }

      const userAccountToken = await getOrCreateUserAccountToken();
      loggerRef.current.info('User account token:', userAccountToken);

      if (!userAccountToken) {
        loggerRef.current.error('Failed to generate user account token.');
        return null;
      } else {
        await storeExpectedStoreTransactionImpl(userAccountToken);
        return userAccountToken;
      }
    } catch (error) {
      // Handle E_IAP_NOT_AVAILABLE error gracefully
      if ((error as any)?.code === 'E_IAP_NOT_AVAILABLE' ||
          (error instanceof Error && error.message.includes('E_IAP_NOT_AVAILABLE'))) {

        if (isDevelopmentEnvironment) {
          loggerRef.current.warn('IAP not available in development environment. Cannot store expected transaction.');
          verboseLog('E_IAP_NOT_AVAILABLE error in returnUserAccountTokenAndStoreExpectedTransaction - gracefully handling in development');
        }
        return null; // Return null but don't crash
      }

      loggerRef.current.error('Error in returnUserAccountTokenAndStoreExpectedTransaction:', error);
      return null;
    };
  };

  // MARK: Return Insert Affiliate Identifier
  const returnInsertAffiliateIdentifierImpl = async (ignoreTimeout: boolean = false): Promise<string | null> => {
    try {
      verboseLog(`Getting insert affiliate identifier (ignoreTimeout: ${ignoreTimeout})...`);

      // If timeout is enabled and we're not ignoring it, check validity first
      if (!ignoreTimeout && affiliateAttributionActiveTime) {
        const isValid = await isAffiliateAttributionValidImpl();
        if (!isValid) {
          verboseLog('Attribution has expired, returning null');
          return null;
        }
      }

      // Now get the actual identifier
      verboseLog(`React state - referrerLink: ${referrerLink || 'empty'}, userId: ${userId || 'empty'}`);

      // Try React state first
      if (referrerLink && userId) {
        const identifier = `${referrerLink}-${userId}`;
        verboseLog(`Found identifier in React state: ${identifier}`);
        return identifier;
      }

      verboseLog('React state empty, checking AsyncStorage...');

      // Fallback to async storage if React state is empty
      const storedLink = await getValueFromAsync(ASYNC_KEYS.REFERRER_LINK);
      let storedUserId = await getValueFromAsync(ASYNC_KEYS.USER_ID);

      verboseLog(`AsyncStorage - storedLink: ${storedLink || 'empty'}, storedUserId: ${storedUserId || 'empty'}`);

      // If we have a stored link but no user ID, generate one now
      if (storedLink && !storedUserId) {
        verboseLog('Found stored link but no user ID, generating user ID now...');
        storedUserId = await generateThenSetUserID();
        verboseLog(`Generated user ID: ${storedUserId}`);
      }

      if (storedLink && storedUserId) {
        const identifier = `${storedLink}-${storedUserId}`;
        verboseLog(`Found identifier in AsyncStorage: ${identifier}`);
        return identifier;
      }

      verboseLog('No affiliate identifier found in state or storage');
      return null;
    } catch (error) {
      verboseLog(`Error getting affiliate identifier: ${error}`);
      return null;
    }
  };

  // MARK: Attribution Timeout Functions

  // Check if the current affiliate attribution is still valid based on timeout
  const isAffiliateAttributionValidImpl = async (): Promise<boolean> => {
    try {
      // If no timeout is set, attribution is always valid
      if (!affiliateAttributionActiveTime) {
        verboseLog('No attribution timeout set, attribution is valid');
        return true;
      }

      const storedDate = await getAffiliateStoredDateImpl();
      if (!storedDate) {
        verboseLog('No stored date found, attribution is invalid');
        return false;
      }

      const now = new Date();
      const timeDifferenceSeconds = Math.floor((now.getTime() - storedDate.getTime()) / 1000);
      const isValid = timeDifferenceSeconds <= affiliateAttributionActiveTime;

      verboseLog(`Attribution timeout check: stored=${storedDate.toISOString()}, now=${now.toISOString()}, diff=${timeDifferenceSeconds}s, timeout=${affiliateAttributionActiveTime}s, valid=${isValid}`);

      return isValid;
    } catch (error) {
      verboseLog(`Error checking attribution validity: ${error}`);
      return false;
    }
  };

  // Get the date when the affiliate identifier was stored
  const getAffiliateStoredDateImpl = async (): Promise<Date | null> => {
    try {
      const storedDateString = await getValueFromAsync(ASYNC_KEYS.AFFILIATE_STORED_DATE);
      if (!storedDateString) {
        verboseLog('No affiliate stored date found');
        return null;
      }

      const storedDate = new Date(storedDateString);
      verboseLog(`Retrieved affiliate stored date: ${storedDate.toISOString()}`);
      return storedDate;
    } catch (error) {
      verboseLog(`Error getting affiliate stored date: ${error}`);
      return null;
    }
  };

  // Get the timestamp when attribution expires (stored date + timeout duration in ms)
  // Returns null if no timeout is configured or no stored date exists
  const getAffiliateExpiryTimestampImpl = async (): Promise<number | null> => {
    try {
      if (!affiliateAttributionActiveTime) {
        verboseLog('No attribution timeout configured, no expiry timestamp');
        return null;
      }

      const storedDate = await getAffiliateStoredDateImpl();
      if (!storedDate) {
        verboseLog('No stored date found, cannot calculate expiry timestamp');
        return null;
      }

      // Convert timeout from seconds to milliseconds and add to stored date
      const expiryTimestamp = storedDate.getTime() + (affiliateAttributionActiveTime * 1000);
      verboseLog(`Attribution expiry timestamp: ${expiryTimestamp} (${new Date(expiryTimestamp).toISOString()})`);
      return expiryTimestamp;
    } catch (error) {
      verboseLog(`Error getting affiliate expiry timestamp: ${error}`);
      return null;
    }
  };

  // MARK: Insert Affiliate Identifier

  const setInsertAffiliateIdentifierImpl = async (
    referringLink: string
  ): Promise<void | string> => {
    loggerRef.current.info('Setting affiliate identifier.');
    verboseLog(`Input referringLink: ${referringLink}`);

    try {
      verboseLog('Generating or retrieving user ID...');
      const customerID = await generateThenSetUserID();
      loggerRef.current.info('Completed generateThenSetUserID within setInsertAffiliateIdentifier.');
      verboseLog(`Customer ID: ${customerID}`);

      if (!referringLink) {
        loggerRef.current.warn('Referring link is invalid.');
        verboseLog('Referring link is empty or invalid, storing as-is');
        await storeInsertAffiliateIdentifier({ link: referringLink, source: 'referring_link' });
        return `${referringLink}-${customerID}`;
      }

      // Get company code from state or storage
      verboseLog('Getting company code...');
      const activeCompanyCode = await getActiveCompanyCode();
      verboseLog(`Active company code: ${activeCompanyCode || 'Not found'}`);
      
      if (!activeCompanyCode) {
        loggerRef.current.error('Company code is not set. Please initialize the SDK with a valid company code.');
        verboseLog('Company code missing, cannot proceed with API call');
        return;
      }

      // Check if referring link is already a short code, if so save it and stop here.
      verboseLog('Checking if referring link is already a short code...');
      if (isShortCode(referringLink)) {
        loggerRef.current.info('Referring link is already a short code.');
        verboseLog('Link is already a short code, storing directly');
        await storeInsertAffiliateIdentifier({ link: referringLink, source: 'referring_link' });
        return `${referringLink}-${customerID}`;
      }

      verboseLog('Link is not a short code, will convert via API');
      
      // If the code is not already a short code, encode it raedy to send to our endpoint to return the short code. Save it before making the call in case something goes wrong
      // Encode the referring link
      verboseLog('Encoding referring link for API call...');
      const encodedAffiliateLink = encodeURIComponent(referringLink);
      if (!encodedAffiliateLink) {
        loggerRef.current.error('Failed to encode affiliate link.');
        verboseLog('Failed to encode link, storing original');
        await storeInsertAffiliateIdentifier({ link: referringLink, source: 'referring_link' });
        return `${referringLink}-${customerID}`;
      }

      // Create the request URL
      const urlString = `https://api.insertaffiliate.com/V1/convert-deep-link-to-short-link?companyId=${activeCompanyCode}&deepLinkUrl=${encodedAffiliateLink}`;
      loggerRef.current.info('urlString .', urlString);
      verboseLog('Making API request to convert deep link to short code...');
      
      const response = await axios.get(urlString, {
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      verboseLog(`API response status: ${response.status}`);

      // Call to the backend for the short code and save the resolse in valid
      if (response.status === 200 && response.data.shortLink) {
        const shortLink = response.data.shortLink;
        loggerRef.current.info('Short link received:', shortLink);
        verboseLog(`Successfully converted to short link: ${shortLink}`);
        verboseLog('Storing short link to AsyncStorage...');
        await storeInsertAffiliateIdentifier({ link: shortLink, source: 'referring_link' });
        verboseLog('Short link stored successfully');
        return `${shortLink}-${customerID}`;
      } else {
        loggerRef.current.warn('Unexpected response format.');
        verboseLog(`Unexpected API response. Status: ${response.status}, Data: ${JSON.stringify(response.data)}`);
        verboseLog('Storing original link as fallback');
        await storeInsertAffiliateIdentifier({ link: referringLink, source: 'referring_link' });
        return `${referringLink}-${customerID}`;
      }
    } catch (error) {
      loggerRef.current.error('Error:', error);
      verboseLog(`Error in setInsertAffiliateIdentifier: ${error}`);
    }
  };

  async function storeInsertAffiliateIdentifier({ link, source }: { link: string; source: AffiliateAssociationSource }) {
    verboseLog(`Storing affiliate identifier: ${link} (source: ${source})`);

    // Check if we're trying to store the same link (prevent duplicate storage)
    const existingLink = await getValueFromAsync(ASYNC_KEYS.REFERRER_LINK);
    if (existingLink === link) {
      verboseLog(`Link ${link} is already stored, skipping duplicate storage`);
      return;
    }

    // Prevent transfer of affiliate if enabled - keep original affiliate
    verboseLog(`preventAffiliateTransfer check: enabled=${preventAffiliateTransferRef.current}, existingLink=${existingLink}, newLink=${link}`);
    if (preventAffiliateTransferRef.current && existingLink && existingLink !== link) {
      verboseLog(`Transfer blocked: existing affiliate "${existingLink}" protected from being replaced by "${link}"`);
      return;
    }

    verboseLog(`Updating React state with referrer link: ${link}`);
    setReferrerLink(link);
    verboseLog(`Saving referrer link to AsyncStorage...`);
    await saveValueInAsync(ASYNC_KEYS.REFERRER_LINK, link);

    // Store the current date/time when the affiliate identifier is stored
    const currentDate = new Date().toISOString();
    verboseLog(`Saving affiliate stored date: ${currentDate}`);
    await saveValueInAsync(ASYNC_KEYS.AFFILIATE_STORED_DATE, currentDate);

    verboseLog(`Referrer link saved to AsyncStorage successfully`);

    // Automatically fetch and store offer code for any affiliate identifier
    verboseLog('Attempting to fetch offer code for stored affiliate identifier...');
    const offerCode = await retrieveAndStoreOfferCode(link);

    // Trigger callback with the current affiliate identifier and offer code
    if (insertAffiliateIdentifierChangeCallbackRef.current) {
      const currentIdentifier = await returnInsertAffiliateIdentifierImpl();
      verboseLog(`Triggering callback with identifier: ${currentIdentifier}, offerCode: ${offerCode}`);
      insertAffiliateIdentifierChangeCallbackRef.current(currentIdentifier, offerCode);
    }

    // Report this new affiliate association to the backend (fire and forget)
    const fullIdentifier = await returnInsertAffiliateIdentifierImpl();
    if (fullIdentifier) {
      reportAffiliateAssociationIfNeeded(fullIdentifier, source);
    }
  }

  const validatePurchaseWithIapticAPIImpl = async (
    jsonIapPurchase: CustomPurchase,
    iapticAppId: string,
    iapticAppName: string,
    iapticPublicKey: string
  ): Promise<boolean> => {
    try {
      // Check for E_IAP_NOT_AVAILABLE error in development environment
      if ((jsonIapPurchase as any)?.error?.code === 'E_IAP_NOT_AVAILABLE' ||
          (jsonIapPurchase as any)?.code === 'E_IAP_NOT_AVAILABLE' ||
          (typeof jsonIapPurchase === 'string' && (jsonIapPurchase as string).includes('E_IAP_NOT_AVAILABLE'))) {

        if (isDevelopmentEnvironment) {
          loggerRef.current.warn('IAP not available in development environment. This is expected behavior.');
          verboseLog('E_IAP_NOT_AVAILABLE error detected in development - gracefully handling');
        } else {
          loggerRef.current.error('IAP not available in production environment. Please check your IAP configuration.');
        }
        return false; // Return false but don't crash
      }

      const baseRequestBody: RequestBody = {
        id: iapticAppId,
        type: 'application',
      };

      let transaction;

      if (Platform.OS === 'ios') {
        transaction = {
          id: iapticAppId,
          type: 'ios-appstore',
          appStoreReceipt: jsonIapPurchase.transactionReceipt,
        };
      } else {
        const receiptJson = JSON.parse(
          atob(jsonIapPurchase.transactionReceipt || '')
        );
        transaction = {
          id: receiptJson.orderId, // Extracted orderId
          type: 'android-playstore',
          purchaseToken: receiptJson.purchaseToken, // Extracted purchase token
          receipt: jsonIapPurchase.transactionReceipt, // Full receipt (Base64)
          signature: receiptJson.signature, // Receipt signature
        };
      }

      const requestBody = {
        ...baseRequestBody,
        transaction,
      };

      let insertAffiliateIdentifier = await returnInsertAffiliateIdentifierImpl();

      if (insertAffiliateIdentifier) {
        requestBody.additionalData = {
          applicationUsername: `${insertAffiliateIdentifier}`,
        };
      }

      // Send validation request to server
      const response = await axios({
        url: `https://validator.iaptic.com/v1/validate`,
        method: 'POST',
        headers: {
          Authorization: `Basic ${btoa(`${iapticAppName}:${iapticPublicKey}`)}`,
          'Content-Type': 'application/json',
        },
        data: requestBody,
      });

      if (response.status === 200) {
        loggerRef.current.info('Validation successful:', response.data);
        return true;
      } else {
        loggerRef.current.error('Validation failed:', response.data);
        return false;
      }
    } catch (error) {
      // Handle E_IAP_NOT_AVAILABLE error gracefully
      if ((error as any)?.code === 'E_IAP_NOT_AVAILABLE' ||
          (error instanceof Error && error.message.includes('E_IAP_NOT_AVAILABLE'))) {

        if (isDevelopmentEnvironment) {
          loggerRef.current.warn('IAP not available in development environment. SDK will continue without purchase validation.');
          verboseLog('E_IAP_NOT_AVAILABLE error caught in validatePurchaseWithIapticAPI - gracefully handling in development');
        } else {
          loggerRef.current.error('IAP not available in production environment. Please check your IAP configuration.');
        }
        return false; // Return false but don't crash
      }

      if (error instanceof Error) {
        loggerRef.current.error(`validatePurchaseWithIapticAPI Error: ${error.message}`);
      } else {
        loggerRef.current.error(`validatePurchaseWithIapticAPI Unknown Error: ${JSON.stringify(error)}`);
      }

      return false;
    }
  };

  const storeExpectedStoreTransactionImpl = async (purchaseToken: string): Promise<void> => {
    verboseLog(`Storing expected store transaction with token: ${purchaseToken}`);

    const activeCompanyCode = await getActiveCompanyCode();
    if (!activeCompanyCode) {
      loggerRef.current.error("Company code is not set. Please initialize the SDK with a valid company code.");
      verboseLog("Cannot store transaction: no company code available");
      return;
    }

    const shortCode = await returnInsertAffiliateIdentifierImpl();
    if (!shortCode) {
      loggerRef.current.error("No affiliate identifier found. Please set one before tracking events.");
      verboseLog("Cannot store transaction: no affiliate identifier available");
      return;
    }

    verboseLog(`Company code: ${activeCompanyCode}, Short code: ${shortCode}`);

    // Build JSON payload
    const payload = {
      UUID: purchaseToken,
      companyCode: activeCompanyCode,
      shortCode,
      storedDate: new Date().toISOString(), // ISO8601 format
    };

    loggerRef.current.info("Storing expected transaction: ", payload);
    verboseLog("Making API call to store expected transaction...");

    try {
      const response = await fetch("https://api.insertaffiliate.com/v1/api/app-store-webhook/create-expected-transaction", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      verboseLog(`API response status: ${response.status}`);

      if (response.ok) {
        loggerRef.current.info("Expected transaction stored successfully.");
        verboseLog("Expected transaction stored successfully on server");
      } else {
        const errorText = await response.text();
        loggerRef.current.error(`Failed to store expected transaction with status code: ${response.status}. Response: ${errorText}`);
        verboseLog(`API error response: ${errorText}`);
      }
    } catch (error) {
      loggerRef.current.error(`Error storing expected transaction: ${error}`);
      verboseLog(`Network error storing transaction: ${error}`);
    }
  };

  // MARK: Track Event
  const trackEventImpl = async (eventName: string): Promise<void> => {
    try {
      verboseLog(`Tracking event: ${eventName}`);

      const activeCompanyCode = await getActiveCompanyCode();
      if (!activeCompanyCode) {
        loggerRef.current.error("Company code is not set. Please initialize the SDK with a valid company code.");
        verboseLog("Cannot track event: no company code available");
        return Promise.resolve();
      }

      loggerRef.current.info("track event called with - companyCode: ", activeCompanyCode);

      if (!referrerLink || !userId) {
        loggerRef.current.warn('No affiliate identifier found. Please set one before tracking events.');
        verboseLog("Cannot track event: no affiliate identifier available");
        return Promise.resolve();
      }

      const deepLinkParam = `${referrerLink}-${userId}`;
      verboseLog(`Deep link param: ${deepLinkParam}`);

      const payload = {
        eventName,
        deepLinkParam: deepLinkParam,
        companyId: activeCompanyCode,
      };

      verboseLog(`Track event payload: ${JSON.stringify(payload)}`);

      verboseLog("Making API call to track event...");

      const response = await axios.post(
        'https://api.insertaffiliate.com/v1/trackEvent',
        payload,
        {
          headers: { 'Content-Type': 'application/json' },
        }
      );

      verboseLog(`Track event API response status: ${response.status}`);

      if (response.status === 200) {
        loggerRef.current.info('Event tracked successfully');
        verboseLog("Event tracked successfully on server");
      } else {
        loggerRef.current.error(`Failed to track event with status code: ${response.status}`);
        verboseLog(`Track event API error: status ${response.status}, response: ${JSON.stringify(response.data)}`);
      }
    } catch (error) {
      loggerRef.current.error('Error tracking event:', error);
      verboseLog(`Network error tracking event: ${error}`);
      return Promise.reject(error);
    }
  };

  const fetchOfferCode = async (affiliateLink: string): Promise<string | null> => {
    try {
      const activeCompanyCode = await getActiveCompanyCode();
      if (!activeCompanyCode) {
        verboseLog('Cannot fetch offer code: no company code available');
        return null;
      }

      let platformType = 'ios'
      // Check if its iOs or Android here
      if (Platform.OS !== 'ios') {
        verboseLog('Platform is not iOS, setting platform type to android');
        platformType = 'android'
      } else {
        verboseLog('Platform is iOS, setting platform type to ios');
      }

      const encodedAffiliateLink = encodeURIComponent(affiliateLink);
      const url = `https://api.insertaffiliate.com/v1/affiliateReturnOfferCode/${activeCompanyCode}/${encodedAffiliateLink}?platformType=${platformType}`;
      
      verboseLog(`Starting to fetch offer code from: ${url}`);
      
      const response = await axios.get(url);
      
      if (response.status === 200) {
        const offerCode = response.data;
        
        // Check for specific error strings from API
        if (typeof offerCode === 'string' && (
          offerCode.includes("errorofferCodeNotFound") ||
          offerCode.includes("errorAffiliateoffercodenotfoundinanycompany") ||
          offerCode.includes("errorAffiliateoffercodenotfoundinanycompanyAffiliatelinkwas") ||
          offerCode.includes("Routenotfound")
        )) {
          loggerRef.current.warn(`Offer code not found or invalid: ${offerCode}`);
          verboseLog(`Offer code not found or invalid: ${offerCode}`);
          return null;
        }
        
        const cleanedOfferCode = cleanOfferCode(offerCode);
        verboseLog(`Successfully fetched and cleaned offer code: ${cleanedOfferCode}`);
        return cleanedOfferCode;
      } else {
        loggerRef.current.error(`Failed to fetch offer code. Status code: ${response.status}, Response: ${JSON.stringify(response.data)}`);
        verboseLog(`Failed to fetch offer code. Status code: ${response.status}, Response: ${JSON.stringify(response.data)}`);
        return null;
      }
    } catch (error) {
      loggerRef.current.error('Error fetching offer code:', error);
      verboseLog(`Error fetching offer code: ${error}`);
      return null;
    }
  };

  const retrieveAndStoreOfferCode = async (affiliateLink: string): Promise<string | null> => {
    try {
      verboseLog(`Attempting to retrieve and store offer code for: ${affiliateLink}`);

      const offerCode = await fetchOfferCode(affiliateLink);

      if (offerCode && offerCode.length > 0) {
        // Store in both AsyncStorage and state
        await saveValueInAsync(ASYNC_KEYS.OFFER_CODE, offerCode);
        setOfferCode(offerCode);
        verboseLog(`Successfully stored offer code: ${offerCode}`);
        loggerRef.current.info('Offer code retrieved and stored successfully');
        return offerCode;
      } else {
        verboseLog('No valid offer code found to store');
        // Clear stored offer code if none found
        await saveValueInAsync(ASYNC_KEYS.OFFER_CODE, '');
        setOfferCode(null);
        return null;
      }
    } catch (error) {
      loggerRef.current.error('Error retrieving and storing offer code:', error);
      verboseLog(`Error in retrieveAndStoreOfferCode: ${error}`);
      return null;
    }
  };

  const removeSpecialCharacters = (offerCode: string): string => {
    // Remove special characters, keep only alphanumeric, underscores, and hyphens
    return offerCode.replace(/[^a-zA-Z0-9_-]/g, '');
  };

  const cleanOfferCode = (offerCode: string): string => {
    // Remove special characters, keep only alphanumeric
    return removeSpecialCharacters(offerCode);
  };

  // ============================================================================
  // REF CALLBACK PATTERN: Update refs on every render for fresh closures
  // ============================================================================
  initializeImplRef.current = initializeImpl;
  setShortCodeImplRef.current = setShortCodeImpl;
  getAffiliateDetailsImplRef.current = getAffiliateDetailsImpl;
  getAffiliateLookupResultImplRef.current = getAffiliateLookupResultImpl;
  returnInsertAffiliateIdentifierImplRef.current = returnInsertAffiliateIdentifierImpl;
  isAffiliateAttributionValidImplRef.current = isAffiliateAttributionValidImpl;
  getAffiliateStoredDateImplRef.current = getAffiliateStoredDateImpl;
  getAffiliateExpiryTimestampImplRef.current = getAffiliateExpiryTimestampImpl;
  storeExpectedStoreTransactionImplRef.current = storeExpectedStoreTransactionImpl;
  returnUserAccountTokenAndStoreExpectedTransactionImplRef.current = returnUserAccountTokenAndStoreExpectedTransactionImpl;
  validatePurchaseWithIapticAPIImplRef.current = validatePurchaseWithIapticAPIImpl;
  trackEventImplRef.current = trackEventImpl;
  setInsertAffiliateIdentifierImplRef.current = setInsertAffiliateIdentifierImpl;
  handleInsertLinksImplRef.current = handleInsertLinksImpl;
  referralDepsRef.current = {
    getCompanyId: getActiveCompanyCode,
    // Same id as in the "{shortCode}-{deviceId}" identifier; created and saved if missing.
    getDeviceId: generateThenSetUserID,
    verboseLog,
    errorLog: (message: string) => loggerRef.current.error(message),
  };

  // ============================================================================
  // STABLE WRAPPERS: useCallback with [] deps that delegate to refs
  // These provide stable function references that always call current implementations
  // ============================================================================
  const initialize = useCallback(async (
    code: string | null,
    verboseLogging?: boolean,
    insertLinksEnabled?: boolean,
    insertLinksClipboardEnabled?: boolean,
    affiliateAttributionActiveTime?: number,
    preventAffiliateTransfer?: boolean,
    insertLinksClipboardOnly?: boolean
  ): Promise<void> => {
    return initializeImplRef.current(code, verboseLogging, insertLinksEnabled, insertLinksClipboardEnabled, affiliateAttributionActiveTime, preventAffiliateTransfer, insertLinksClipboardOnly);
  }, []);

  const setShortCode = useCallback(async (shortCode: string, options?: { onLookupFailed?: () => void }): Promise<boolean> => {
    return setShortCodeImplRef.current(shortCode, options);
  }, []);

  const getAffiliateDetails = useCallback(async (affiliateCode: string): Promise<AffiliateDetails> => {
    return getAffiliateDetailsImplRef.current(affiliateCode);
  }, []);

  const getAffiliateLookupResult = useCallback(async (affiliateCode: string, trackUsage?: boolean): Promise<AffiliateLookupResult> => {
    return getAffiliateLookupResultImplRef.current(affiliateCode, trackUsage);
  }, []);

  const returnInsertAffiliateIdentifier = useCallback(async (ignoreTimeout?: boolean): Promise<string | null> => {
    return returnInsertAffiliateIdentifierImplRef.current(ignoreTimeout);
  }, []);

  const isAffiliateAttributionValid = useCallback(async (): Promise<boolean> => {
    return isAffiliateAttributionValidImplRef.current();
  }, []);

  const getAffiliateStoredDate = useCallback(async (): Promise<Date | null> => {
    return getAffiliateStoredDateImplRef.current();
  }, []);

  const getAffiliateExpiryTimestamp = useCallback(async (): Promise<number | null> => {
    return getAffiliateExpiryTimestampImplRef.current();
  }, []);

  const storeExpectedStoreTransaction = useCallback(async (purchaseToken: string): Promise<void> => {
    return storeExpectedStoreTransactionImplRef.current(purchaseToken);
  }, []);

  const returnUserAccountTokenAndStoreExpectedTransaction = useCallback(async (): Promise<string | null> => {
    return returnUserAccountTokenAndStoreExpectedTransactionImplRef.current();
  }, []);

  const validatePurchaseWithIapticAPI = useCallback(async (
    jsonIapPurchase: CustomPurchase,
    iapticAppId: string,
    iapticAppName: string,
    iapticPublicKey: string
  ): Promise<boolean> => {
    return validatePurchaseWithIapticAPIImplRef.current(jsonIapPurchase, iapticAppId, iapticAppName, iapticPublicKey);
  }, []);

  const trackEvent = useCallback(async (eventName: string): Promise<void> => {
    return trackEventImplRef.current(eventName);
  }, []);

  const setInsertAffiliateIdentifier = useCallback(async (referringLink: string): Promise<void | string> => {
    return setInsertAffiliateIdentifierImplRef.current(referringLink);
  }, []);

  const setInsertAffiliateIdentifierChangeCallbackHandler = useCallback((callback: InsertAffiliateIdentifierChangeCallback | null): void => {
    insertAffiliateIdentifierChangeCallbackRef.current = callback;

    // If callback is being set, immediately call it with the current identifier and offer code values
    // This ensures callbacks registered after initialization still receive the current state (including null if expired/not set)
    if (callback) {
      Promise.all([
        returnInsertAffiliateIdentifierImpl(),
        getValueFromAsync(ASYNC_KEYS.OFFER_CODE)
      ]).then(([identifier, storedOfferCode]) => {
        // Verify callback is still the same (wasn't replaced during async operation)
        if (insertAffiliateIdentifierChangeCallbackRef.current === callback) {
          const offerCode = storedOfferCode && storedOfferCode.length > 0 ? storedOfferCode : null;
          verboseLog(`Calling callback immediately with current identifier: ${identifier}, offerCode: ${offerCode}`);
          callback(identifier, offerCode);
        }
      });
    }
  }, []);

  const handleInsertLinks = useCallback(async (url: string): Promise<boolean> => {
    return handleInsertLinksImplRef.current(url);
  }, []);

  const setLogger = useCallback((logger: InsertAffiliateLogger) => {
    loggerRef.current = logger;
  }, []);

  // In-app referrals: logic lives in referrals.ts
  const createAffiliateForUser = useCallback(async (email: string, name: string, options?: ReferrerAccountOptions): Promise<ReferralEnrolResult> => {
    return referrals.createAffiliateForUser(referralDepsRef.current, email, name, options);
  }, []);

  const verifyAffiliateCode = useCallback(async (email: string, code: string, name?: string, options?: ReferrerAccountOptions): Promise<ReferralEnrolResult> => {
    return referrals.verifyAffiliateCode(referralDepsRef.current, email, code, name, options);
  }, []);

  const setReferrerAccount = useCallback(async (options: ReferrerAccountOptions): Promise<boolean> => {
    return referrals.setReferrerAccount(referralDepsRef.current, options);
  }, []);

  const getMyAffiliateDetails = useCallback(async (): Promise<MyAffiliateDetails | null> => {
    return referrals.getMyAffiliateDetails(referralDepsRef.current);
  }, []);

  const isUserAnAffiliate = useCallback(async (): Promise<boolean> => {
    return referrals.isUserAnAffiliate(referralDepsRef.current);
  }, []);

  const signOutAffiliate = useCallback(async (): Promise<void> => {
    return referrals.signOutAffiliate(referralDepsRef.current);
  }, []);

  const getReferralProgramConfig = useCallback(async (): Promise<ReferralProgramConfig | null> => {
    return referrals.getReferralProgramConfig(referralDepsRef.current);
  }, []);

  const shareReferralLink = useCallback(async (message?: string): Promise<boolean> => {
    return referrals.shareReferralLink(referralDepsRef.current, message);
  }, []);

  return (
    <DeepLinkIapContext.Provider
      value={{
        referrerLink,
        userId,
        OfferCode,
        setShortCode,
        getAffiliateDetails,
        getAffiliateLookupResult,
        returnInsertAffiliateIdentifier,
        isAffiliateAttributionValid,
        getAffiliateStoredDate,
        getAffiliateExpiryTimestamp,
        storeExpectedStoreTransaction,
        returnUserAccountTokenAndStoreExpectedTransaction,
        validatePurchaseWithIapticAPI,
        trackEvent,
        setInsertAffiliateIdentifier,
        setInsertAffiliateIdentifierChangeCallback: setInsertAffiliateIdentifierChangeCallbackHandler,
        handleInsertLinks,
        initialize,
        setLogger,
        isInitialized,
        createAffiliateForUser,
        verifyAffiliateCode,
        setReferrerAccount,
        getMyAffiliateDetails,
        isUserAnAffiliate,
        signOutAffiliate,
        getReferralProgramConfig,
        shareReferralLink,
      }}
    >
      {children}
    </DeepLinkIapContext.Provider>
  );
};

export default DeepLinkIapProvider;
  function UUID(): string {
    // Generate a random UUID (version 4)
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = (Math.random() * 16) | 0,
        v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

