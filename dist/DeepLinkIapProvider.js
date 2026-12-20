"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeepLinkIapContext = void 0;
const react_1 = __importStar(require("react"));
const react_native_1 = require("react-native");
const axios_1 = __importDefault(require("axios"));
const async_storage_1 = __importDefault(require("@react-native-async-storage/async-storage"));
const clipboard_1 = __importDefault(require("@react-native-clipboard/clipboard"));
const netinfo_1 = __importDefault(require("@react-native-community/netinfo"));
const react_native_device_info_1 = __importDefault(require("react-native-device-info"));
const react_native_play_install_referrer_1 = require("react-native-play-install-referrer");
const referrals = __importStar(require("./referrals"));
// Development environment check for React Native
const isDevelopmentEnvironment = typeof __DEV__ !== 'undefined' && __DEV__;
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
const DEFAULT_LOGGER = {
    debug: (message, ...args) => console.debug(`[Insert Affiliate] ${message}`, ...args),
    info: (message, ...args) => console.log(`[Insert Affiliate] ${message}`, ...args),
    warn: (message, ...args) => console.warn(`[Insert Affiliate] ${message}`, ...args),
    error: (message, ...args) => console.error(`[Insert Affiliate] ${message}`, ...args),
};
// STARTING CONTEXT IMPLEMENTATION
exports.DeepLinkIapContext = (0, react_1.createContext)({
    referrerLink: '',
    userId: '',
    OfferCode: null,
    returnInsertAffiliateIdentifier: (ignoreTimeout) => __awaiter(void 0, void 0, void 0, function* () { return ''; }),
    isAffiliateAttributionValid: () => __awaiter(void 0, void 0, void 0, function* () { return false; }),
    getAffiliateStoredDate: () => __awaiter(void 0, void 0, void 0, function* () { return null; }),
    getAffiliateExpiryTimestamp: () => __awaiter(void 0, void 0, void 0, function* () { return null; }),
    validatePurchaseWithIapticAPI: (jsonIapPurchase, iapticAppId, iapticAppName, iapticPublicKey) => __awaiter(void 0, void 0, void 0, function* () { return false; }),
    returnUserAccountTokenAndStoreExpectedTransaction: () => __awaiter(void 0, void 0, void 0, function* () { return ''; }),
    storeExpectedStoreTransaction: (purchaseToken) => __awaiter(void 0, void 0, void 0, function* () { }),
    trackEvent: (eventName) => __awaiter(void 0, void 0, void 0, function* () { }),
    setShortCode: (shortCode, options) => __awaiter(void 0, void 0, void 0, function* () { return false; }),
    getAffiliateDetails: (affiliateCode) => __awaiter(void 0, void 0, void 0, function* () { return null; }),
    getAffiliateLookupResult: (affiliateCode, trackUsage) => __awaiter(void 0, void 0, void 0, function* () { return ({ status: 'notConfigured', details: null }); }),
    setInsertAffiliateIdentifier: (referringLink) => __awaiter(void 0, void 0, void 0, function* () { }),
    setInsertAffiliateIdentifierChangeCallback: (callback) => { },
    handleInsertLinks: (url) => __awaiter(void 0, void 0, void 0, function* () { return false; }),
    initialize: (code, verboseLogging, insertLinksEnabled, insertLinksClipboardEnabled, affiliateAttributionActiveTime, preventAffiliateTransfer, insertLinksClipboardOnly) => __awaiter(void 0, void 0, void 0, function* () { }),
    setLogger: (logger) => { },
    isInitialized: false,
    createAffiliateForUser: (email, name, options) => __awaiter(void 0, void 0, void 0, function* () { return ({ status: 'error', errorCode: 'NOT_INITIALIZED' }); }),
    verifyAffiliateCode: (email, code, name, options) => __awaiter(void 0, void 0, void 0, function* () { return ({ status: 'error', errorCode: 'NOT_INITIALIZED' }); }),
    setReferrerAccount: (options) => __awaiter(void 0, void 0, void 0, function* () { return false; }),
    getMyAffiliateDetails: () => __awaiter(void 0, void 0, void 0, function* () { return null; }),
    isUserAnAffiliate: () => __awaiter(void 0, void 0, void 0, function* () { return false; }),
    signOutAffiliate: () => __awaiter(void 0, void 0, void 0, function* () { }),
    getReferralProgramConfig: () => __awaiter(void 0, void 0, void 0, function* () { return null; }),
    shareReferralLink: (message) => __awaiter(void 0, void 0, void 0, function* () { return false; }),
});
const DeepLinkIapProvider = ({ children, }) => {
    const [referrerLink, setReferrerLink] = (0, react_1.useState)('');
    const [userId, setUserId] = (0, react_1.useState)('');
    const [companyCode, setCompanyCode] = (0, react_1.useState)(null);
    const [isInitialized, setIsInitialized] = (0, react_1.useState)(false);
    const [verboseLogging, setVerboseLogging] = (0, react_1.useState)(false);
    const [insertLinksEnabled, setInsertLinksEnabled] = (0, react_1.useState)(false);
    const [insertLinksClipboardEnabled, setInsertLinksClipboardEnabled] = (0, react_1.useState)(false);
    const [OfferCode, setOfferCode] = (0, react_1.useState)(null);
    const [affiliateAttributionActiveTime, setAffiliateAttributionActiveTime] = (0, react_1.useState)(null);
    const [preventAffiliateTransfer, setPreventAffiliateTransfer] = (0, react_1.useState)(false);
    const insertAffiliateIdentifierChangeCallbackRef = (0, react_1.useRef)(null);
    const isInitializingRef = (0, react_1.useRef)(false);
    // Logger ref - defaults to console-based logging, can be swapped via setLogger()
    const loggerRef = (0, react_1.useRef)(DEFAULT_LOGGER);
    // Refs for values that need to be current inside callbacks (to avoid stale closures)
    const companyCodeRef = (0, react_1.useRef)(null);
    const verboseLoggingRef = (0, react_1.useRef)(false);
    const insertLinksClipboardEnabledRef = (0, react_1.useRef)(false);
    const preventAffiliateTransferRef = (0, react_1.useRef)(false);
    // Refs for implementation functions (ref callback pattern for stable + fresh)
    const initializeImplRef = (0, react_1.useRef)(null);
    const setShortCodeImplRef = (0, react_1.useRef)(null);
    const getAffiliateDetailsImplRef = (0, react_1.useRef)(null);
    const getAffiliateLookupResultImplRef = (0, react_1.useRef)(null);
    const returnInsertAffiliateIdentifierImplRef = (0, react_1.useRef)(null);
    const isAffiliateAttributionValidImplRef = (0, react_1.useRef)(null);
    const getAffiliateStoredDateImplRef = (0, react_1.useRef)(null);
    const getAffiliateExpiryTimestampImplRef = (0, react_1.useRef)(null);
    const storeExpectedStoreTransactionImplRef = (0, react_1.useRef)(null);
    const returnUserAccountTokenAndStoreExpectedTransactionImplRef = (0, react_1.useRef)(null);
    const validatePurchaseWithIapticAPIImplRef = (0, react_1.useRef)(null);
    const trackEventImplRef = (0, react_1.useRef)(null);
    const setInsertAffiliateIdentifierImplRef = (0, react_1.useRef)(null);
    const handleInsertLinksImplRef = (0, react_1.useRef)(null);
    const referralDepsRef = (0, react_1.useRef)(null);
    // MARK: Initialize the SDK
    const initializeImpl = (companyCodeParam_1, ...args_1) => __awaiter(void 0, [companyCodeParam_1, ...args_1], void 0, function* (companyCodeParam, verboseLoggingParam = false, insertLinksEnabledParam = false, insertLinksClipboardEnabledParam = false, affiliateAttributionActiveTimeParam, preventAffiliateTransferParam = false, insertLinksClipboardOnlyParam = false) {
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
            yield saveValueInAsync(ASYNC_KEYS.COMPANY_CODE, companyCodeParam);
            setIsInitialized(true);
            loggerRef.current.info(`SDK initialized with company code: ${companyCodeParam}`);
            if (verboseLoggingParam) {
                loggerRef.current.debug('[VERBOSE] Company code saved to AsyncStorage');
                loggerRef.current.debug('[VERBOSE] SDK marked as initialized');
            }
            // Report SDK initialization for onboarding verification (fire and forget)
            reportSdkInitIfNeeded(companyCodeParam, verboseLoggingParam);
        }
        else {
            loggerRef.current.warn('SDK initialized without a company code.');
            setIsInitialized(true);
            if (verboseLoggingParam) {
                loggerRef.current.debug('[VERBOSE] No company code provided, SDK initialized in limited mode');
            }
        }
        if (insertLinksEnabledParam && react_native_1.Platform.OS === 'ios') {
            const systemInfoSent = yield getValueFromAsync(ASYNC_KEYS.SYSTEM_INFO_SENT);
            verboseLog(`System info sent flag: ${systemInfoSent ? 'true (skipping)' : 'false (will send)'}`);
            if (!systemInfoSent) {
                // Set flag immediately to prevent concurrent init calls from sending twice
                yield saveValueInAsync(ASYNC_KEYS.SYSTEM_INFO_SENT, 'pending');
                try {
                    if (insertLinksClipboardOnlyParam) {
                        yield sendClipboardIdToBackend();
                    }
                    else {
                        const enhancedSystemInfo = yield getEnhancedSystemInfo();
                        yield sendSystemInfoToBackend(enhancedSystemInfo);
                    }
                }
                catch (error) {
                    // Remove flag on failure so it retries next launch
                    yield async_storage_1.default.removeItem(ASYNC_KEYS.SYSTEM_INFO_SENT);
                    verboseLog(`Error sending system info for clipboard check: ${error}`);
                }
            }
        }
    });
    // EFFECT TO FETCH USER ID AND REF LINK
    // IF ALREADY EXISTS IN ASYNC STORAGE
    (0, react_1.useEffect)(() => {
        const fetchAsyncEssentials = () => __awaiter(void 0, void 0, void 0, function* () {
            try {
                verboseLog('Loading stored data from AsyncStorage...');
                const uId = yield getValueFromAsync(ASYNC_KEYS.USER_ID);
                const refLink = yield getValueFromAsync(ASYNC_KEYS.REFERRER_LINK);
                const companyCodeFromStorage = yield getValueFromAsync(ASYNC_KEYS.COMPANY_CODE);
                // Migration: check new key first, fall back to legacy iOS key
                let storedOfferCode = yield getValueFromAsync(ASYNC_KEYS.OFFER_CODE);
                if (!storedOfferCode) {
                    const legacyOfferCode = yield getValueFromAsync('@app_ios_offer_code');
                    if (legacyOfferCode) {
                        storedOfferCode = legacyOfferCode;
                        // Migrate to new key
                        yield saveValueInAsync(ASYNC_KEYS.OFFER_CODE, legacyOfferCode);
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
            }
            catch (error) {
                errorLog(`ERROR ~ fetchAsyncEssentials: ${error}`);
                verboseLog(`Error loading from AsyncStorage: ${error}`);
            }
        });
        fetchAsyncEssentials();
    }, []);
    // Cleanup callback on unmount
    (0, react_1.useEffect)(() => {
        return () => {
            insertAffiliateIdentifierChangeCallbackRef.current = null;
        };
    }, []);
    // Deep link event listeners - equivalent to iOS AppDelegate methods
    (0, react_1.useEffect)(() => {
        if (!isInitialized)
            return;
        // Handle app launch with URL (equivalent to didFinishLaunchingWithOptions)
        const handleInitialURL = () => __awaiter(void 0, void 0, void 0, function* () {
            try {
                const initialUrl = yield react_native_1.Linking.getInitialURL();
                if (initialUrl) {
                    verboseLog(`App launched with URL: ${initialUrl}`);
                    const handled = yield handleDeepLink(initialUrl);
                    if (handled) {
                        verboseLog('URL was handled by Insert Affiliate SDK');
                    }
                    else {
                        verboseLog('URL was not handled by Insert Affiliate SDK');
                    }
                }
            }
            catch (error) {
                loggerRef.current.error('Error getting initial URL:', error);
            }
        });
        // Handle URL opening while app is running (equivalent to open url)
        const handleUrlChange = (event) => __awaiter(void 0, void 0, void 0, function* () {
            try {
                verboseLog(`URL opened while app running: ${event.url}`);
                const handled = yield handleDeepLink(event.url);
                if (handled) {
                    verboseLog('URL was handled by Insert Affiliate SDK');
                }
                else {
                    verboseLog('URL was not handled by Insert Affiliate SDK');
                }
            }
            catch (error) {
                loggerRef.current.error('Error handling URL change:', error);
            }
        });
        // Platform-specific deep link handler
        const handleDeepLink = (url) => __awaiter(void 0, void 0, void 0, function* () {
            try {
                verboseLog(`Platform detection: Platform.OS = ${react_native_1.Platform.OS}`);
                // App Links (Android) and Universal Links (iOS) both use https://
                // Route these through handleInsertLinks which handles both
                if (url.startsWith('https://') || url.startsWith('http://')) {
                    verboseLog('Routing https URL to handleInsertLinks');
                    return yield handleInsertLinks(url);
                }
                if (react_native_1.Platform.OS === 'ios') {
                    verboseLog('Routing to iOS handler (handleInsertLinks)');
                    return yield handleInsertLinks(url);
                }
                else if (react_native_1.Platform.OS === 'android') {
                    verboseLog('Routing to Android handler (handleInsertLinkAndroid)');
                    return yield handleInsertLinkAndroid(url);
                }
                verboseLog(`Unrecognized platform: ${react_native_1.Platform.OS}`);
                return false;
            }
            catch (error) {
                verboseLog(`Error handling deep link: ${error}`);
                return false;
            }
        });
        // Set up listeners
        const urlListener = react_native_1.Linking.addEventListener('url', handleUrlChange);
        // Handle initial URL
        handleInitialURL();
        // Cleanup
        return () => {
            urlListener === null || urlListener === void 0 ? void 0 : urlListener.remove();
        };
    }, [isInitialized]);
    // EFFECT TO HANDLE INSTALL REFERRER ON ANDROID
    (0, react_1.useEffect)(() => {
        if (react_native_1.Platform.OS === 'android' && isInitialized && insertLinksEnabled) {
            verboseLog('Install referrer effect - Platform.OS is android, isInitialized is true, and insertLinksEnabled is true');
            // Ensure user ID is generated before processing install referrer
            const initializeAndCapture = () => __awaiter(void 0, void 0, void 0, function* () {
                yield generateThenSetUserID();
                verboseLog('Install referrer effect - Generating user ID and capturing install referrer');
                captureInstallReferrer();
            });
            initializeAndCapture();
        }
    }, [isInitialized, insertLinksEnabled]);
    function generateThenSetUserID() {
        return __awaiter(this, void 0, void 0, function* () {
            verboseLog('Getting or generating user ID...');
            let userId = yield getValueFromAsync(ASYNC_KEYS.USER_ID);
            if (!userId) {
                verboseLog('No existing user ID found, generating new one...');
                userId = generateUserID();
                setUserId(userId);
                yield saveValueInAsync(ASYNC_KEYS.USER_ID, userId);
                verboseLog(`Generated and saved new user ID: ${userId}`);
            }
            else {
                verboseLog(`Found existing user ID: ${userId}`);
                setUserId(userId);
            }
            return userId;
        });
    }
    const generateUserID = () => {
        const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let uniqueId = '';
        for (let i = 0; i < 6; i++) {
            const randomIndex = Math.floor(Math.random() * characters.length);
            uniqueId += characters[randomIndex];
        }
        return uniqueId;
    };
    const reset = () => {
        setCompanyCode(null);
        setIsInitialized(false);
        loggerRef.current.info('SDK has been reset.');
    };
    // MARK: Deep Link Handling
    // Helper function to parse URLs in React Native compatible way
    const parseURL = (url) => {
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
        }
        catch (error) {
            return {
                protocol: '',
                hostname: '',
                href: url
            };
        }
    };
    // Handles Android deep links with insertAffiliate parameter
    const handleInsertLinkAndroid = (url) => __awaiter(void 0, void 0, void 0, function* () {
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
            let insertAffiliate = null;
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
                yield storeInsertAffiliateIdentifier({ link: insertAffiliate, source: 'deep_link_android' });
                return true;
            }
            else {
                verboseLog('No insertAffiliate parameter found in Android deep link');
                return false;
            }
        }
        catch (error) {
            verboseLog(`Error handling Android deep link: ${error}`);
            return false;
        }
    });
    // MARK: Play Install Referrer
    /**
     * Captures install referrer data from Google Play Store
     * This method automatically extracts referral parameters and processes them
     */
    const captureInstallReferrer = (...args_1) => __awaiter(void 0, [...args_1], void 0, function* (retryCount = 0) {
        try {
            // Check if deep links are enabled
            if (!insertLinksEnabled) {
                verboseLog('Deep links are disabled, not processing install referrer');
                return false;
            }
            // Check if we're on Android
            if (react_native_1.Platform.OS !== 'android') {
                verboseLog('Install referrer is only available on Android');
                return false;
            }
            verboseLog(`Starting install referrer capture... (attempt ${retryCount + 1})`);
            // Convert callback-based API to Promise with timeout
            const referrerData = yield new Promise((resolve, reject) => {
                const timeout = setTimeout(() => {
                    reject(new Error('Install referrer request timed out'));
                }, 10000); // 10 second timeout
                react_native_play_install_referrer_1.PlayInstallReferrer.getInstallReferrerInfo((info, error) => {
                    clearTimeout(timeout);
                    if (error) {
                        reject(error);
                    }
                    else {
                        resolve(info);
                    }
                });
            });
            if (referrerData && referrerData.installReferrer) {
                verboseLog(`Raw install referrer data: ${referrerData.installReferrer}`);
                const success = yield processInstallReferrerData(referrerData.installReferrer);
                if (success) {
                    verboseLog('Install referrer processed successfully');
                    return true;
                }
                else {
                    verboseLog('No insertAffiliate parameter found in install referrer');
                    return false;
                }
            }
            else {
                verboseLog('No install referrer data found');
                return false;
            }
        }
        catch (error) {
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
            }
            else {
                verboseLog(`Install referrer capture failed after ${retryCount + 1} attempts`);
                return false;
            }
        }
    });
    /**
     * Processes the raw install referrer data and extracts insertAffiliate parameter
     * @param rawReferrer The raw referrer string from Play Store
     */
    const processInstallReferrerData = (rawReferrer) => __awaiter(void 0, void 0, void 0, function* () {
        try {
            verboseLog('Processing install referrer data...');
            if (!rawReferrer || rawReferrer.length === 0) {
                verboseLog('No referrer data provided');
                return false;
            }
            verboseLog(`Raw referrer data: ${rawReferrer}`);
            // Parse the referrer string directly for insertAffiliate parameter
            let insertAffiliate = null;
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
                yield storeInsertAffiliateIdentifier({ link: insertAffiliate, source: 'install_referrer' });
                return true;
            }
            else {
                verboseLog('No insertAffiliate parameter found in referrer data');
                return false;
            }
        }
        catch (error) {
            verboseLog(`Error processing install referrer data: ${error}`);
            return false;
        }
    });
    // Handles Insert Links deep linking - equivalent to iOS handleInsertLinks
    const handleInsertLinksImpl = (url) => __awaiter(void 0, void 0, void 0, function* () {
        var _a;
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
                return yield handleCustomURLScheme(url, urlObj.protocol);
            }
            // Handle universal links from insertaffiliate.link
            if (urlObj.protocol === 'https:' && ((_a = urlObj.hostname) === null || _a === void 0 ? void 0 : _a.includes('insertaffiliate.link'))) {
                return yield handleUniversalLink(url);
            }
            // Handle universal links from any https domain (custom domains)
            // iOS only delivers universal links for domains in Associated Domains entitlement
            if (urlObj.protocol === 'https:') {
                return yield handleCustomDomainUniversalLink(url);
            }
            return false;
        }
        catch (error) {
            loggerRef.current.error('Error handling Insert Link:', error);
            verboseLog(`Error in handleInsertLinks: ${error}`);
            return false;
        }
    });
    // Handle custom URL schemes like ia-companycode://shortcode
    const handleCustomURLScheme = (url, protocol) => __awaiter(void 0, void 0, void 0, function* () {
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
            const activeCompanyCode = yield getActiveCompanyCode();
            if (activeCompanyCode && companyCode.toLowerCase() !== activeCompanyCode.toLowerCase()) {
                loggerRef.current.info(`Warning: URL company code (${companyCode}) doesn't match initialized company code (${activeCompanyCode})`);
            }
            // If URL scheme is used, we can straight away store the short code as the referring link
            yield storeInsertAffiliateIdentifier({ link: shortCode, source: 'deep_link_ios' });
            // System info not needed here - affiliate code already received via URL scheme
            return true;
        }
        catch (error) {
            loggerRef.current.error('Error handling custom URL scheme:', error);
            return false;
        }
    });
    // Handle universal links like https://insertaffiliate.link/companycode/shortcode
    // Also supports legacy format: https://insertaffiliate.link/V1/companycode/shortcode
    const handleUniversalLink = (url) => __awaiter(void 0, void 0, void 0, function* () {
        try {
            const pathMatch = url.match(/^https?:\/\/[^\/]+(\/[^?#]*)?/);
            const pathname = (pathMatch === null || pathMatch === void 0 ? void 0 : pathMatch[1]) || '';
            const pathComponents = pathname.split('/').filter(segment => segment.length > 0);
            let companyCode;
            let shortCode;
            if (pathComponents.length >= 3 && pathComponents[0] === 'V1') {
                // Legacy format: /V1/companycode/shortcode
                companyCode = pathComponents[1];
                shortCode = pathComponents[2];
            }
            else if (pathComponents.length >= 2) {
                // Current format: /companycode/shortcode
                companyCode = pathComponents[0];
                shortCode = pathComponents[1];
            }
            else {
                loggerRef.current.info(`Invalid universal link format: ${url}`);
                return false;
            }
            loggerRef.current.info(`Universal link detected - Company: ${companyCode}, Short code: ${shortCode}`);
            const activeCompanyCode = yield getActiveCompanyCode();
            if (activeCompanyCode && companyCode.toLowerCase() !== activeCompanyCode.toLowerCase()) {
                loggerRef.current.info(`Warning: URL company code (${companyCode}) doesn't match initialized company code (${activeCompanyCode})`);
            }
            yield validateAndStoreShortCode(shortCode, companyCode, react_native_1.Platform.OS === 'android' ? 'app_link' : 'universal_link');
            return true;
        }
        catch (error) {
            loggerRef.current.error('Error handling universal link:', error);
            return false;
        }
    });
    // Handle universal links from custom domains (e.g. https://links.yourcompany.com/companycode/shortcode)
    // iOS only delivers universal links for domains in the app's Associated Domains entitlement
    const handleCustomDomainUniversalLink = (url) => __awaiter(void 0, void 0, void 0, function* () {
        try {
            const pathMatch = url.match(/^https?:\/\/[^\/]+(\/[^?#]*)?/);
            const pathname = (pathMatch === null || pathMatch === void 0 ? void 0 : pathMatch[1]) || '';
            const pathComponents = pathname.split('/').filter(segment => segment.length > 0);
            if (pathComponents.length < 2) {
                return false;
            }
            const urlCompanyCode = pathComponents[0];
            const shortCode = pathComponents[1];
            const activeCompanyCode = yield getActiveCompanyCode();
            if (!activeCompanyCode)
                return false;
            if (urlCompanyCode.toLowerCase() !== activeCompanyCode.toLowerCase()) {
                loggerRef.current.info(`Custom domain universal link company code (${urlCompanyCode}) doesn't match initialized company code (${activeCompanyCode}), ignoring`);
                return false;
            }
            loggerRef.current.info(`Custom domain universal link detected - Short code: ${shortCode}`);
            yield validateAndStoreShortCode(shortCode, activeCompanyCode, react_native_1.Platform.OS === 'android' ? 'app_link' : 'universal_link');
            return true;
        }
        catch (error) {
            loggerRef.current.error('Error handling custom domain universal link:', error);
            return false;
        }
    });
    // Asks the backend to validate a short code from a link, then stores the server's user code.
    // An explicit "not found" (404, or an error in the body) discards the code. When the server can't
    // confirm or reject it (network failure, server error, unreadable response), the code from the
    // link is stored rather than losing the attribution.
    const validateAndStoreShortCode = (shortCode, linkCompanyCode, source) => __awaiter(void 0, void 0, void 0, function* () {
        var _a, _b;
        const uppercasedShortCode = shortCode.toUpperCase();
        // Storing the same code is a no-op, so skip the call (it counts as a click)
        const existingLink = yield getValueFromAsync(ASYNC_KEYS.REFERRER_LINK);
        if (existingLink && existingLink.toUpperCase() === uppercasedShortCode) {
            verboseLog(`Short code ${uppercasedShortCode} is already stored, skipping lookup`);
            return;
        }
        let userCode = null;
        let unverifiedReason = null;
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);
        try {
            const url = `https://insertaffiliate.link/V1/getDeepLinkData/${encodeURIComponent(linkCompanyCode)}/${encodeURIComponent(uppercasedShortCode)}`;
            verboseLog(`Fetching deep link data from: ${url}`);
            const response = yield fetch(url, {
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
            }
            else {
                const responseText = yield response.text();
                if (!responseText) {
                    unverifiedReason = 'The server returned no data';
                }
                else {
                    let json = null;
                    try {
                        json = JSON.parse(responseText);
                    }
                    catch (parseError) {
                        verboseLog(`Failed to parse deep link data: ${parseError}`);
                    }
                    if (json === null || typeof json !== 'object') {
                        unverifiedReason = 'The server response could not be parsed';
                    }
                    else if (typeof json.error === 'string') {
                        loggerRef.current.error(`API returned error: ${json.error}. The short code '${uppercasedShortCode}' was not found. Not storing it.`);
                        return;
                    }
                    else if (typeof ((_b = (_a = json.data) === null || _a === void 0 ? void 0 : _a.deepLink) === null || _b === void 0 ? void 0 : _b.userCode) === 'string' && json.data.deepLink.userCode.length > 0) {
                        verboseLog(`User code extracted: ${json.data.deepLink.userCode}`);
                        userCode = json.data.deepLink.userCode;
                    }
                    else {
                        unverifiedReason = 'The server response did not include a user code';
                    }
                }
            }
        }
        catch (error) {
            verboseLog(`Error fetching deep link data: ${error}`);
            unverifiedReason = 'Could not reach the server';
        }
        finally {
            clearTimeout(timeoutId);
        }
        if (userCode) {
            yield storeInsertAffiliateIdentifier({ link: userCode, source });
            return;
        }
        loggerRef.current.info(`${unverifiedReason}. Storing short code '${uppercasedShortCode}' from the link without server confirmation.`);
        yield storeInsertAffiliateIdentifier({ link: uppercasedShortCode, source });
    });
    // Parse short code from URL
    const parseShortCodeFromURL = (url) => {
        try {
            // For custom schemes like ia-companycode://shortcode, everything after :// is the short code
            // Remove leading slash from pathname
            return url.pathname.startsWith('/') ? url.pathname.substring(1) : url.pathname;
        }
        catch (error) {
            verboseLog(`Error parsing short code from URL: ${error}`);
            return null;
        }
    };
    // Parse shortcode from query parameter (new format: scheme://insert-affiliate?code=SHORTCODE)
    const parseShortCodeFromQuery = (url) => {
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
        }
        catch (error) {
            verboseLog(`Error parsing short code from query: ${error}`);
            return null;
        }
    };
    const parseShortCodeFromURLString = (url) => {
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
        }
        catch (error) {
            verboseLog(`Error parsing short code from URL string: ${error}`);
            return null;
        }
    };
    // Helper funciton Storage / Retrieval
    const saveValueInAsync = (key, value) => __awaiter(void 0, void 0, void 0, function* () {
        yield async_storage_1.default.setItem(key, value);
    });
    const getValueFromAsync = (key) => __awaiter(void 0, void 0, void 0, function* () {
        const response = yield async_storage_1.default.getItem(key);
        return response;
    });
    const clearAsyncStorage = () => __awaiter(void 0, void 0, void 0, function* () {
        yield async_storage_1.default.clear();
    });
    // Helper function to get company code from ref or storage (uses ref to avoid stale closures)
    const getActiveCompanyCode = () => __awaiter(void 0, void 0, void 0, function* () {
        verboseLog('Getting active company code...');
        let activeCompanyCode = companyCodeRef.current;
        verboseLog(`Company code in ref: ${activeCompanyCode || 'empty'}`);
        if (!activeCompanyCode || (activeCompanyCode.trim() === '' && activeCompanyCode !== null)) {
            verboseLog('Company code not in ref, checking AsyncStorage...');
            activeCompanyCode = yield getValueFromAsync(ASYNC_KEYS.COMPANY_CODE);
            verboseLog(`Company code in AsyncStorage: ${activeCompanyCode || 'empty'}`);
            if (activeCompanyCode) {
                // Update ref and state for future use
                companyCodeRef.current = activeCompanyCode;
                setCompanyCode(activeCompanyCode);
                verboseLog('Updated ref and React state with company code from storage');
            }
        }
        return activeCompanyCode;
    });
    // Helper function for verbose logging (uses ref to avoid stale closures)
    const verboseLog = (message) => {
        if (verboseLoggingRef.current) {
            loggerRef.current.debug(`[VERBOSE] ${message}`);
        }
    };
    // Helper function to log errors
    const errorLog = (message, type) => {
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
    const reportAffiliateAssociationIfNeeded = (affiliateIdentifier, source) => __awaiter(void 0, void 0, void 0, function* () {
        try {
            const activeCompanyCode = yield getActiveCompanyCode();
            if (!activeCompanyCode) {
                verboseLog('Cannot report affiliate association: no company code available');
                return;
            }
            // Get the set of already-reported affiliate identifiers
            const reportedAssociationsJson = yield async_storage_1.default.getItem(ASYNC_KEYS.REPORTED_AFFILIATE_ASSOCIATIONS);
            const reportedAssociations = reportedAssociationsJson ? JSON.parse(reportedAssociationsJson) : [];
            // Check if this affiliate identifier has already been reported
            if (reportedAssociations.includes(affiliateIdentifier)) {
                verboseLog(`Affiliate association already reported for: ${affiliateIdentifier}, skipping`);
                return;
            }
            verboseLog(`Reporting new affiliate association: ${affiliateIdentifier} (source: ${source})`);
            const response = yield fetch('https://api.insertaffiliate.com/V1/onboarding/affiliate-associated', {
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
                yield async_storage_1.default.setItem(ASYNC_KEYS.REPORTED_AFFILIATE_ASSOCIATIONS, JSON.stringify(reportedAssociations));
                verboseLog(`Affiliate association reported successfully for: ${affiliateIdentifier}`);
            }
            else {
                verboseLog(`Affiliate association report failed with status: ${response.status}`);
            }
        }
        catch (error) {
            // Silently fail - this is non-critical telemetry
            verboseLog(`Affiliate association report error: ${error}`);
        }
    });
    // Reports SDK initialization to the backend for onboarding verification.
    // Only reports once per install to minimize server load.
    const reportSdkInitIfNeeded = (companyCode, verboseLogging) => __awaiter(void 0, void 0, void 0, function* () {
        try {
            // Only report once per install
            const alreadyReported = yield async_storage_1.default.getItem(ASYNC_KEYS.SDK_INIT_REPORTED);
            if (alreadyReported === 'true') {
                return;
            }
            if (verboseLoggingRef.current) {
                loggerRef.current.info('Reporting SDK initialization for onboarding verification...');
            }
            const response = yield fetch('https://api.insertaffiliate.com/V1/onboarding/sdk-init', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ companyId: companyCode }),
            });
            if (response.ok) {
                yield async_storage_1.default.setItem(ASYNC_KEYS.SDK_INIT_REPORTED, 'true');
                if (verboseLoggingRef.current) {
                    loggerRef.current.info('SDK initialization reported successfully');
                }
            }
            else if (verboseLoggingRef.current) {
                loggerRef.current.info(`SDK initialization report failed with status: ${response.status}`);
            }
        }
        catch (error) {
            // Silently fail - this is non-critical telemetry
            if (verboseLoggingRef.current) {
                loggerRef.current.info(`SDK initialization report error: ${error}`);
            }
        }
    });
    // MARK: - Deep Linking Utilities
    // Retrieves and validates clipboard content for UUID format
    const getClipboardUUID = () => __awaiter(void 0, void 0, void 0, function* () {
        // Check if clipboard access is enabled
        if (!insertLinksClipboardEnabledRef.current) {
            return null;
        }
        verboseLog('Getting clipboard UUID');
        try {
            const clipboardString = yield clipboard_1.default.getString();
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
        }
        catch (error) {
            verboseLog(`Clipboard access error: ${error}`);
            return null;
        }
    });
    // Validates if a string is a properly formatted UUID (36 characters)
    const isValidUUID = (string) => {
        if (string.length !== 36)
            return false;
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        return uuidRegex.test(string);
    };
    // MARK: - System Info Collection
    // Gets network connection type and interface information
    const getNetworkInfo = () => __awaiter(void 0, void 0, void 0, function* () {
        try {
            const connectionInfo = {
                connectionType: 'unknown',
                interfaceTypes: [],
                isExpensive: false,
                isConstrained: false,
                status: 'disconnected',
                availableInterfaces: []
            };
            try {
                // Use NetInfo to get accurate network information
                const netInfo = yield netinfo_1.default.fetch();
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
            }
            catch (error) {
                verboseLog(`Network info fetch failed: ${error}`);
                // Fallback to basic connectivity test
                try {
                    const response = yield fetch('https://www.google.com/favicon.ico', {
                        method: 'HEAD'
                    });
                    if (response.ok) {
                        connectionInfo.status = 'connected';
                    }
                }
                catch (fetchError) {
                    verboseLog(`Fallback connectivity test failed: ${fetchError}`);
                }
            }
            return connectionInfo;
        }
        catch (error) {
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
    });
    const getNetworkPathInfo = () => __awaiter(void 0, void 0, void 0, function* () {
        try {
            const netInfo = yield netinfo_1.default.fetch();
            // Default values - only set to true when proven
            let supportsIPv4 = false;
            let supportsIPv6 = false;
            let supportsDNS = false;
            let hasUnsatisfiedGateway = false;
            let gatewayCount = 0;
            let gateways = [];
            let interfaceDetails = [];
            if (netInfo.details && netInfo.isConnected) {
                supportsIPv4 = true;
                // IPv6 support based on interface type (following Swift logic)
                if (netInfo.type === 'wifi' || netInfo.type === 'cellular' || netInfo.type === 'ethernet') {
                    supportsIPv6 = true;
                }
                else {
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
                }
                else if (netInfo.type === 'wifi') {
                    interfaceDetails.push({
                        name: 'en0',
                        index: 0,
                        type: 'wifi'
                    });
                }
                else if (netInfo.type === 'ethernet') {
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
        }
        catch (error) {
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
    });
    // Collects basic system information for deep linking (non-identifying data only)
    const getSystemInfo = () => __awaiter(void 0, void 0, void 0, function* () {
        const systemInfo = {};
        try {
            systemInfo.systemName = yield react_native_device_info_1.default.getSystemName();
            systemInfo.systemVersion = yield react_native_device_info_1.default.getSystemVersion();
            systemInfo.model = yield react_native_device_info_1.default.getModel();
            systemInfo.localizedModel = yield react_native_device_info_1.default.getModel();
            systemInfo.isPhysicalDevice = !(yield react_native_device_info_1.default.isEmulator());
            systemInfo.bundleId = yield react_native_device_info_1.default.getBundleId();
            // Map device type to more readable format
            const deviceType = yield react_native_device_info_1.default.getDeviceType();
            systemInfo.deviceType = deviceType === 'Handset' ? 'mobile' : deviceType;
        }
        catch (error) {
            verboseLog(`Error getting device info: ${error}`);
            // Fallback to basic platform detection
            systemInfo.systemName = 'iOS';
            systemInfo.systemVersion = react_native_1.Platform.Version.toString();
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
    });
    const getEnhancedSystemInfo = () => __awaiter(void 0, void 0, void 0, function* () {
        verboseLog('Collecting enhanced system information...');
        let systemInfo = yield getSystemInfo();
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
            const { width, height } = react_native_1.Dimensions.get('window');
            const pixelRatio = react_native_1.PixelRatio.get();
            systemInfo.screenWidth = Math.floor(width);
            systemInfo.screenHeight = Math.floor(height);
            systemInfo.screenAvailWidth = Math.floor(width);
            systemInfo.screenAvailHeight = Math.floor(height);
            systemInfo.devicePixelRatio = pixelRatio;
            systemInfo.screenColorDepth = 24;
            systemInfo.screenPixelDepth = 24;
            try {
                systemInfo.hardwareConcurrency = (yield react_native_device_info_1.default.getTotalMemory()) / (1024 * 1024 * 1024); // Convert to GB
            }
            catch (error) {
                systemInfo.hardwareConcurrency = 4; // Fallback assumption
            }
            systemInfo.maxTouchPoints = 5; // Default for mobile devices
            // Add screen dimensions (native mobile naming)
            systemInfo.screenInnerWidth = Math.floor(width);
            systemInfo.screenInnerHeight = Math.floor(height);
            systemInfo.screenOuterWidth = Math.floor(width);
            systemInfo.screenOuterHeight = Math.floor(height);
            // Add clipboard UUID if available
            const clipboardUUID = yield getClipboardUUID();
            if (clipboardUUID) {
                systemInfo.clipboardID = clipboardUUID;
                verboseLog(`Found valid clipboard UUID: ${clipboardUUID}`);
            }
            else {
                if (insertLinksClipboardEnabledRef.current) {
                    verboseLog('Clipboard UUID not available - it may require NSPasteboardGeneralUseDescription in Info.plist');
                }
                else {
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
                    }
                    catch (e) {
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
            }
            catch (error) {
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
            const networkInfo = yield getNetworkInfo();
            const pathInfo = yield getNetworkPathInfo();
            verboseLog(`Network info: ${JSON.stringify(networkInfo)}`);
            verboseLog(`Network path info: ${JSON.stringify(pathInfo)}`);
            systemInfo.networkInfo = networkInfo;
            systemInfo.networkPath = pathInfo;
            // Update connection info with real data
            const connection = {};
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
        }
        catch (error) {
            verboseLog(`Error collecting enhanced system info: ${error}`);
            return systemInfo;
        }
    });
    // Sends the clipboard ID with no device details, and nothing at all when there isn't one
    const sendClipboardIdToBackend = () => __awaiter(void 0, void 0, void 0, function* () {
        const clipboardID = yield getClipboardUUID();
        if (!clipboardID) {
            // Marked as done so the paste prompt doesn't come back on every launch
            yield saveValueInAsync(ASYNC_KEYS.SYSTEM_INFO_SENT, 'true');
            verboseLog('Clipboard only: no click ID on the clipboard, nothing sent');
            return;
        }
        yield sendSystemInfoToBackend({ clipboardID });
    });
    // Sends enhanced system info to the backend API for deep link event tracking
    const sendSystemInfoToBackend = (systemInfo) => __awaiter(void 0, void 0, void 0, function* () {
        if (verboseLoggingRef.current) {
            loggerRef.current.info('Sending system info to backend...');
        }
        try {
            const apiUrlString = 'https://insertaffiliate.link/V1/appDeepLinkEvents';
            verboseLog(`Sending request to: ${apiUrlString}`);
            const response = yield axios_1.default.post(apiUrlString, systemInfo, {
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
                    yield storeInsertAffiliateIdentifier({ link: matchedShortCode, source: 'clipboard_match' });
                }
            }
            // Check for a successful response
            if (response.status >= 200 && response.status <= 299) {
                yield saveValueInAsync(ASYNC_KEYS.SYSTEM_INFO_SENT, 'true');
                verboseLog('System info sent successfully');
            }
            else {
                verboseLog(`Failed to send system info with status code: ${response.status}`);
                if (response.data) {
                    verboseLog(`Error response: ${JSON.stringify(response.data)}`);
                }
            }
        }
        catch (error) {
            verboseLog(`Error sending system info: ${error}`);
            verboseLog(`Network error sending system info: ${error}`);
        }
    });
    // MARK: Short Codes
    const isShortCode = (referringLink) => {
        // Short codes are 3-25 characters and can include underscores
        const isValidCharacters = /^[a-zA-Z0-9_]+$/.test(referringLink);
        return isValidCharacters && referringLink.length >= 3 && referringLink.length <= 25;
    };
    const getAffiliateLookupResultImpl = (affiliateCode_1, ...args_1) => __awaiter(void 0, [affiliateCode_1, ...args_1], void 0, function* (affiliateCode, trackUsage = false) {
        try {
            const activeCompanyCode = yield getActiveCompanyCode();
            if (!activeCompanyCode) {
                verboseLog('Cannot get affiliate details: no company code available');
                return { status: 'notConfigured', details: null };
            }
            const url = 'https://api.insertaffiliate.com/V1/checkAffiliateExists';
            const payload = {
                companyId: activeCompanyCode,
                affiliateCode: affiliateCode
            };
            if (trackUsage) {
                payload.trackUsage = true;
            }
            verboseLog(`Getting affiliate details for: ${affiliateCode}`);
            const response = yield axios_1.default.post(url, payload, {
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
        }
        catch (error) {
            verboseLog(`Error getting affiliate details: ${error}`);
            loggerRef.current.error('Error getting affiliate details:', error);
            return { status: 'lookupFailed', details: null };
        }
    });
    // Kept for backward compatibility: collapses 'notFound' and 'lookupFailed' into the same
    // null result, exactly as before. Use getAffiliateLookupResult if you need to tell an
    // invalid code apart from a backend outage.
    const getAffiliateDetailsImpl = (affiliateCode) => __awaiter(void 0, void 0, void 0, function* () {
        const result = yield getAffiliateLookupResultImpl(affiliateCode);
        return result.details;
    });
    const setShortCodeImpl = (shortCode, options) => __awaiter(void 0, void 0, void 0, function* () {
        var _a;
        loggerRef.current.info('Setting short code.');
        yield generateThenSetUserID();
        // Validate it is a short code
        const capitalisedShortCode = shortCode.toUpperCase();
        isShortCode(capitalisedShortCode);
        // Check if the affiliate exists before storing
        const lookup = yield getAffiliateLookupResultImpl(capitalisedShortCode, true);
        if (lookup.status === 'found') {
            // If affiliate exists, set the Insert Affiliate Identifier
            yield storeInsertAffiliateIdentifier({ link: capitalisedShortCode, source: 'short_code_manual' });
            loggerRef.current.info(`Short code ${capitalisedShortCode} validated and stored successfully.`);
            return true;
        }
        else {
            loggerRef.current.warn(`Short code ${capitalisedShortCode} does not exist. Not storing.`);
            if (lookup.status === 'lookupFailed') {
                (_a = options === null || options === void 0 ? void 0 : options.onLookupFailed) === null || _a === void 0 ? void 0 : _a.call(options);
            }
            return false;
        }
    });
    function getOrCreateUserAccountToken() {
        return __awaiter(this, void 0, void 0, function* () {
            let userAccountToken = yield getValueFromAsync(ASYNC_KEYS.USER_ACCOUNT_TOKEN);
            if (!userAccountToken) {
                userAccountToken = UUID();
                yield saveValueInAsync(ASYNC_KEYS.USER_ACCOUNT_TOKEN, userAccountToken);
            }
            return userAccountToken;
        });
    }
    ;
    const returnUserAccountTokenAndStoreExpectedTransactionImpl = () => __awaiter(void 0, void 0, void 0, function* () {
        try {
            const shortCode = yield returnInsertAffiliateIdentifierImpl();
            if (!shortCode) {
                loggerRef.current.info('No affiliate stored - not saving expected transaction.');
                return null;
            }
            const userAccountToken = yield getOrCreateUserAccountToken();
            loggerRef.current.info('User account token:', userAccountToken);
            if (!userAccountToken) {
                loggerRef.current.error('Failed to generate user account token.');
                return null;
            }
            else {
                yield storeExpectedStoreTransactionImpl(userAccountToken);
                return userAccountToken;
            }
        }
        catch (error) {
            // Handle E_IAP_NOT_AVAILABLE error gracefully
            if ((error === null || error === void 0 ? void 0 : error.code) === 'E_IAP_NOT_AVAILABLE' ||
                (error instanceof Error && error.message.includes('E_IAP_NOT_AVAILABLE'))) {
                if (isDevelopmentEnvironment) {
                    loggerRef.current.warn('IAP not available in development environment. Cannot store expected transaction.');
                    verboseLog('E_IAP_NOT_AVAILABLE error in returnUserAccountTokenAndStoreExpectedTransaction - gracefully handling in development');
                }
                return null; // Return null but don't crash
            }
            loggerRef.current.error('Error in returnUserAccountTokenAndStoreExpectedTransaction:', error);
            return null;
        }
        ;
    });
    // MARK: Return Insert Affiliate Identifier
    const returnInsertAffiliateIdentifierImpl = (...args_1) => __awaiter(void 0, [...args_1], void 0, function* (ignoreTimeout = false) {
        try {
            verboseLog(`Getting insert affiliate identifier (ignoreTimeout: ${ignoreTimeout})...`);
            // If timeout is enabled and we're not ignoring it, check validity first
            if (!ignoreTimeout && affiliateAttributionActiveTime) {
                const isValid = yield isAffiliateAttributionValidImpl();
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
            const storedLink = yield getValueFromAsync(ASYNC_KEYS.REFERRER_LINK);
            let storedUserId = yield getValueFromAsync(ASYNC_KEYS.USER_ID);
            verboseLog(`AsyncStorage - storedLink: ${storedLink || 'empty'}, storedUserId: ${storedUserId || 'empty'}`);
            // If we have a stored link but no user ID, generate one now
            if (storedLink && !storedUserId) {
                verboseLog('Found stored link but no user ID, generating user ID now...');
                storedUserId = yield generateThenSetUserID();
                verboseLog(`Generated user ID: ${storedUserId}`);
            }
            if (storedLink && storedUserId) {
                const identifier = `${storedLink}-${storedUserId}`;
                verboseLog(`Found identifier in AsyncStorage: ${identifier}`);
                return identifier;
            }
            verboseLog('No affiliate identifier found in state or storage');
            return null;
        }
        catch (error) {
            verboseLog(`Error getting affiliate identifier: ${error}`);
            return null;
        }
    });
    // MARK: Attribution Timeout Functions
    // Check if the current affiliate attribution is still valid based on timeout
    const isAffiliateAttributionValidImpl = () => __awaiter(void 0, void 0, void 0, function* () {
        try {
            // If no timeout is set, attribution is always valid
            if (!affiliateAttributionActiveTime) {
                verboseLog('No attribution timeout set, attribution is valid');
                return true;
            }
            const storedDate = yield getAffiliateStoredDateImpl();
            if (!storedDate) {
                verboseLog('No stored date found, attribution is invalid');
                return false;
            }
            const now = new Date();
            const timeDifferenceSeconds = Math.floor((now.getTime() - storedDate.getTime()) / 1000);
            const isValid = timeDifferenceSeconds <= affiliateAttributionActiveTime;
            verboseLog(`Attribution timeout check: stored=${storedDate.toISOString()}, now=${now.toISOString()}, diff=${timeDifferenceSeconds}s, timeout=${affiliateAttributionActiveTime}s, valid=${isValid}`);
            return isValid;
        }
        catch (error) {
            verboseLog(`Error checking attribution validity: ${error}`);
            return false;
        }
    });
    // Get the date when the affiliate identifier was stored
    const getAffiliateStoredDateImpl = () => __awaiter(void 0, void 0, void 0, function* () {
        try {
            const storedDateString = yield getValueFromAsync(ASYNC_KEYS.AFFILIATE_STORED_DATE);
            if (!storedDateString) {
                verboseLog('No affiliate stored date found');
                return null;
            }
            const storedDate = new Date(storedDateString);
            verboseLog(`Retrieved affiliate stored date: ${storedDate.toISOString()}`);
            return storedDate;
        }
        catch (error) {
            verboseLog(`Error getting affiliate stored date: ${error}`);
            return null;
        }
    });
    // Get the timestamp when attribution expires (stored date + timeout duration in ms)
    // Returns null if no timeout is configured or no stored date exists
    const getAffiliateExpiryTimestampImpl = () => __awaiter(void 0, void 0, void 0, function* () {
        try {
            if (!affiliateAttributionActiveTime) {
                verboseLog('No attribution timeout configured, no expiry timestamp');
                return null;
            }
            const storedDate = yield getAffiliateStoredDateImpl();
            if (!storedDate) {
                verboseLog('No stored date found, cannot calculate expiry timestamp');
                return null;
            }
            // Convert timeout from seconds to milliseconds and add to stored date
            const expiryTimestamp = storedDate.getTime() + (affiliateAttributionActiveTime * 1000);
            verboseLog(`Attribution expiry timestamp: ${expiryTimestamp} (${new Date(expiryTimestamp).toISOString()})`);
            return expiryTimestamp;
        }
        catch (error) {
            verboseLog(`Error getting affiliate expiry timestamp: ${error}`);
            return null;
        }
    });
    // MARK: Insert Affiliate Identifier
    const setInsertAffiliateIdentifierImpl = (referringLink) => __awaiter(void 0, void 0, void 0, function* () {
        loggerRef.current.info('Setting affiliate identifier.');
        verboseLog(`Input referringLink: ${referringLink}`);
        try {
            verboseLog('Generating or retrieving user ID...');
            const customerID = yield generateThenSetUserID();
            loggerRef.current.info('Completed generateThenSetUserID within setInsertAffiliateIdentifier.');
            verboseLog(`Customer ID: ${customerID}`);
            if (!referringLink) {
                loggerRef.current.warn('Referring link is invalid.');
                verboseLog('Referring link is empty or invalid, storing as-is');
                yield storeInsertAffiliateIdentifier({ link: referringLink, source: 'referring_link' });
                return `${referringLink}-${customerID}`;
            }
            // Get company code from state or storage
            verboseLog('Getting company code...');
            const activeCompanyCode = yield getActiveCompanyCode();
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
                yield storeInsertAffiliateIdentifier({ link: referringLink, source: 'referring_link' });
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
                yield storeInsertAffiliateIdentifier({ link: referringLink, source: 'referring_link' });
                return `${referringLink}-${customerID}`;
            }
            // Create the request URL
            const urlString = `https://api.insertaffiliate.com/V1/convert-deep-link-to-short-link?companyId=${activeCompanyCode}&deepLinkUrl=${encodedAffiliateLink}`;
            loggerRef.current.info('urlString .', urlString);
            verboseLog('Making API request to convert deep link to short code...');
            const response = yield axios_1.default.get(urlString, {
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
                yield storeInsertAffiliateIdentifier({ link: shortLink, source: 'referring_link' });
                verboseLog('Short link stored successfully');
                return `${shortLink}-${customerID}`;
            }
            else {
                loggerRef.current.warn('Unexpected response format.');
                verboseLog(`Unexpected API response. Status: ${response.status}, Data: ${JSON.stringify(response.data)}`);
                verboseLog('Storing original link as fallback');
                yield storeInsertAffiliateIdentifier({ link: referringLink, source: 'referring_link' });
                return `${referringLink}-${customerID}`;
            }
        }
        catch (error) {
            loggerRef.current.error('Error:', error);
            verboseLog(`Error in setInsertAffiliateIdentifier: ${error}`);
        }
    });
    function storeInsertAffiliateIdentifier(_a) {
        return __awaiter(this, arguments, void 0, function* ({ link, source }) {
            verboseLog(`Storing affiliate identifier: ${link} (source: ${source})`);
            // Check if we're trying to store the same link (prevent duplicate storage)
            const existingLink = yield getValueFromAsync(ASYNC_KEYS.REFERRER_LINK);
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
            yield saveValueInAsync(ASYNC_KEYS.REFERRER_LINK, link);
            // Store the current date/time when the affiliate identifier is stored
            const currentDate = new Date().toISOString();
            verboseLog(`Saving affiliate stored date: ${currentDate}`);
            yield saveValueInAsync(ASYNC_KEYS.AFFILIATE_STORED_DATE, currentDate);
            verboseLog(`Referrer link saved to AsyncStorage successfully`);
            // Automatically fetch and store offer code for any affiliate identifier
            verboseLog('Attempting to fetch offer code for stored affiliate identifier...');
            const offerCode = yield retrieveAndStoreOfferCode(link);
            // Trigger callback with the current affiliate identifier and offer code
            if (insertAffiliateIdentifierChangeCallbackRef.current) {
                const currentIdentifier = yield returnInsertAffiliateIdentifierImpl();
                verboseLog(`Triggering callback with identifier: ${currentIdentifier}, offerCode: ${offerCode}`);
                insertAffiliateIdentifierChangeCallbackRef.current(currentIdentifier, offerCode);
            }
            // Report this new affiliate association to the backend (fire and forget)
            const fullIdentifier = yield returnInsertAffiliateIdentifierImpl();
            if (fullIdentifier) {
                reportAffiliateAssociationIfNeeded(fullIdentifier, source);
            }
        });
    }
    const validatePurchaseWithIapticAPIImpl = (jsonIapPurchase, iapticAppId, iapticAppName, iapticPublicKey) => __awaiter(void 0, void 0, void 0, function* () {
        var _a;
        try {
            // Check for E_IAP_NOT_AVAILABLE error in development environment
            if (((_a = jsonIapPurchase === null || jsonIapPurchase === void 0 ? void 0 : jsonIapPurchase.error) === null || _a === void 0 ? void 0 : _a.code) === 'E_IAP_NOT_AVAILABLE' ||
                (jsonIapPurchase === null || jsonIapPurchase === void 0 ? void 0 : jsonIapPurchase.code) === 'E_IAP_NOT_AVAILABLE' ||
                (typeof jsonIapPurchase === 'string' && jsonIapPurchase.includes('E_IAP_NOT_AVAILABLE'))) {
                if (isDevelopmentEnvironment) {
                    loggerRef.current.warn('IAP not available in development environment. This is expected behavior.');
                    verboseLog('E_IAP_NOT_AVAILABLE error detected in development - gracefully handling');
                }
                else {
                    loggerRef.current.error('IAP not available in production environment. Please check your IAP configuration.');
                }
                return false; // Return false but don't crash
            }
            const baseRequestBody = {
                id: iapticAppId,
                type: 'application',
            };
            let transaction;
            if (react_native_1.Platform.OS === 'ios') {
                transaction = {
                    id: iapticAppId,
                    type: 'ios-appstore',
                    appStoreReceipt: jsonIapPurchase.transactionReceipt,
                };
            }
            else {
                const receiptJson = JSON.parse(atob(jsonIapPurchase.transactionReceipt || ''));
                transaction = {
                    id: receiptJson.orderId, // Extracted orderId
                    type: 'android-playstore',
                    purchaseToken: receiptJson.purchaseToken, // Extracted purchase token
                    receipt: jsonIapPurchase.transactionReceipt, // Full receipt (Base64)
                    signature: receiptJson.signature, // Receipt signature
                };
            }
            const requestBody = Object.assign(Object.assign({}, baseRequestBody), { transaction });
            let insertAffiliateIdentifier = yield returnInsertAffiliateIdentifierImpl();
            if (insertAffiliateIdentifier) {
                requestBody.additionalData = {
                    applicationUsername: `${insertAffiliateIdentifier}`,
                };
            }
            // Send validation request to server
            const response = yield (0, axios_1.default)({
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
            }
            else {
                loggerRef.current.error('Validation failed:', response.data);
                return false;
            }
        }
        catch (error) {
            // Handle E_IAP_NOT_AVAILABLE error gracefully
            if ((error === null || error === void 0 ? void 0 : error.code) === 'E_IAP_NOT_AVAILABLE' ||
                (error instanceof Error && error.message.includes('E_IAP_NOT_AVAILABLE'))) {
                if (isDevelopmentEnvironment) {
                    loggerRef.current.warn('IAP not available in development environment. SDK will continue without purchase validation.');
                    verboseLog('E_IAP_NOT_AVAILABLE error caught in validatePurchaseWithIapticAPI - gracefully handling in development');
                }
                else {
                    loggerRef.current.error('IAP not available in production environment. Please check your IAP configuration.');
                }
                return false; // Return false but don't crash
            }
            if (error instanceof Error) {
                loggerRef.current.error(`validatePurchaseWithIapticAPI Error: ${error.message}`);
            }
            else {
                loggerRef.current.error(`validatePurchaseWithIapticAPI Unknown Error: ${JSON.stringify(error)}`);
            }
            return false;
        }
    });
    const storeExpectedStoreTransactionImpl = (purchaseToken) => __awaiter(void 0, void 0, void 0, function* () {
        verboseLog(`Storing expected store transaction with token: ${purchaseToken}`);
        const activeCompanyCode = yield getActiveCompanyCode();
        if (!activeCompanyCode) {
            loggerRef.current.error("Company code is not set. Please initialize the SDK with a valid company code.");
            verboseLog("Cannot store transaction: no company code available");
            return;
        }
        const shortCode = yield returnInsertAffiliateIdentifierImpl();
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
            const response = yield fetch("https://api.insertaffiliate.com/v1/api/app-store-webhook/create-expected-transaction", {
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
            }
            else {
                const errorText = yield response.text();
                loggerRef.current.error(`Failed to store expected transaction with status code: ${response.status}. Response: ${errorText}`);
                verboseLog(`API error response: ${errorText}`);
            }
        }
        catch (error) {
            loggerRef.current.error(`Error storing expected transaction: ${error}`);
            verboseLog(`Network error storing transaction: ${error}`);
        }
    });
    // MARK: Track Event
    const trackEventImpl = (eventName) => __awaiter(void 0, void 0, void 0, function* () {
        try {
            verboseLog(`Tracking event: ${eventName}`);
            const activeCompanyCode = yield getActiveCompanyCode();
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
            const response = yield axios_1.default.post('https://api.insertaffiliate.com/v1/trackEvent', payload, {
                headers: { 'Content-Type': 'application/json' },
            });
            verboseLog(`Track event API response status: ${response.status}`);
            if (response.status === 200) {
                loggerRef.current.info('Event tracked successfully');
                verboseLog("Event tracked successfully on server");
            }
            else {
                loggerRef.current.error(`Failed to track event with status code: ${response.status}`);
                verboseLog(`Track event API error: status ${response.status}, response: ${JSON.stringify(response.data)}`);
            }
        }
        catch (error) {
            loggerRef.current.error('Error tracking event:', error);
            verboseLog(`Network error tracking event: ${error}`);
            return Promise.reject(error);
        }
    });
    const fetchOfferCode = (affiliateLink) => __awaiter(void 0, void 0, void 0, function* () {
        try {
            const activeCompanyCode = yield getActiveCompanyCode();
            if (!activeCompanyCode) {
                verboseLog('Cannot fetch offer code: no company code available');
                return null;
            }
            let platformType = 'ios';
            // Check if its iOs or Android here
            if (react_native_1.Platform.OS !== 'ios') {
                verboseLog('Platform is not iOS, setting platform type to android');
                platformType = 'android';
            }
            else {
                verboseLog('Platform is iOS, setting platform type to ios');
            }
            const encodedAffiliateLink = encodeURIComponent(affiliateLink);
            const url = `https://api.insertaffiliate.com/v1/affiliateReturnOfferCode/${activeCompanyCode}/${encodedAffiliateLink}?platformType=${platformType}`;
            verboseLog(`Starting to fetch offer code from: ${url}`);
            const response = yield axios_1.default.get(url);
            if (response.status === 200) {
                const offerCode = response.data;
                // Check for specific error strings from API
                if (typeof offerCode === 'string' && (offerCode.includes("errorofferCodeNotFound") ||
                    offerCode.includes("errorAffiliateoffercodenotfoundinanycompany") ||
                    offerCode.includes("errorAffiliateoffercodenotfoundinanycompanyAffiliatelinkwas") ||
                    offerCode.includes("Routenotfound"))) {
                    loggerRef.current.warn(`Offer code not found or invalid: ${offerCode}`);
                    verboseLog(`Offer code not found or invalid: ${offerCode}`);
                    return null;
                }
                const cleanedOfferCode = cleanOfferCode(offerCode);
                verboseLog(`Successfully fetched and cleaned offer code: ${cleanedOfferCode}`);
                return cleanedOfferCode;
            }
            else {
                loggerRef.current.error(`Failed to fetch offer code. Status code: ${response.status}, Response: ${JSON.stringify(response.data)}`);
                verboseLog(`Failed to fetch offer code. Status code: ${response.status}, Response: ${JSON.stringify(response.data)}`);
                return null;
            }
        }
        catch (error) {
            loggerRef.current.error('Error fetching offer code:', error);
            verboseLog(`Error fetching offer code: ${error}`);
            return null;
        }
    });
    const retrieveAndStoreOfferCode = (affiliateLink) => __awaiter(void 0, void 0, void 0, function* () {
        try {
            verboseLog(`Attempting to retrieve and store offer code for: ${affiliateLink}`);
            const offerCode = yield fetchOfferCode(affiliateLink);
            if (offerCode && offerCode.length > 0) {
                // Store in both AsyncStorage and state
                yield saveValueInAsync(ASYNC_KEYS.OFFER_CODE, offerCode);
                setOfferCode(offerCode);
                verboseLog(`Successfully stored offer code: ${offerCode}`);
                loggerRef.current.info('Offer code retrieved and stored successfully');
                return offerCode;
            }
            else {
                verboseLog('No valid offer code found to store');
                // Clear stored offer code if none found
                yield saveValueInAsync(ASYNC_KEYS.OFFER_CODE, '');
                setOfferCode(null);
                return null;
            }
        }
        catch (error) {
            loggerRef.current.error('Error retrieving and storing offer code:', error);
            verboseLog(`Error in retrieveAndStoreOfferCode: ${error}`);
            return null;
        }
    });
    const removeSpecialCharacters = (offerCode) => {
        // Remove special characters, keep only alphanumeric, underscores, and hyphens
        return offerCode.replace(/[^a-zA-Z0-9_-]/g, '');
    };
    const cleanOfferCode = (offerCode) => {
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
        errorLog: (message) => loggerRef.current.error(message),
    };
    // ============================================================================
    // STABLE WRAPPERS: useCallback with [] deps that delegate to refs
    // These provide stable function references that always call current implementations
    // ============================================================================
    const initialize = (0, react_1.useCallback)((code, verboseLogging, insertLinksEnabled, insertLinksClipboardEnabled, affiliateAttributionActiveTime, preventAffiliateTransfer, insertLinksClipboardOnly) => __awaiter(void 0, void 0, void 0, function* () {
        return initializeImplRef.current(code, verboseLogging, insertLinksEnabled, insertLinksClipboardEnabled, affiliateAttributionActiveTime, preventAffiliateTransfer, insertLinksClipboardOnly);
    }), []);
    const setShortCode = (0, react_1.useCallback)((shortCode, options) => __awaiter(void 0, void 0, void 0, function* () {
        return setShortCodeImplRef.current(shortCode, options);
    }), []);
    const getAffiliateDetails = (0, react_1.useCallback)((affiliateCode) => __awaiter(void 0, void 0, void 0, function* () {
        return getAffiliateDetailsImplRef.current(affiliateCode);
    }), []);
    const getAffiliateLookupResult = (0, react_1.useCallback)((affiliateCode, trackUsage) => __awaiter(void 0, void 0, void 0, function* () {
        return getAffiliateLookupResultImplRef.current(affiliateCode, trackUsage);
    }), []);
    const returnInsertAffiliateIdentifier = (0, react_1.useCallback)((ignoreTimeout) => __awaiter(void 0, void 0, void 0, function* () {
        return returnInsertAffiliateIdentifierImplRef.current(ignoreTimeout);
    }), []);
    const isAffiliateAttributionValid = (0, react_1.useCallback)(() => __awaiter(void 0, void 0, void 0, function* () {
        return isAffiliateAttributionValidImplRef.current();
    }), []);
    const getAffiliateStoredDate = (0, react_1.useCallback)(() => __awaiter(void 0, void 0, void 0, function* () {
        return getAffiliateStoredDateImplRef.current();
    }), []);
    const getAffiliateExpiryTimestamp = (0, react_1.useCallback)(() => __awaiter(void 0, void 0, void 0, function* () {
        return getAffiliateExpiryTimestampImplRef.current();
    }), []);
    const storeExpectedStoreTransaction = (0, react_1.useCallback)((purchaseToken) => __awaiter(void 0, void 0, void 0, function* () {
        return storeExpectedStoreTransactionImplRef.current(purchaseToken);
    }), []);
    const returnUserAccountTokenAndStoreExpectedTransaction = (0, react_1.useCallback)(() => __awaiter(void 0, void 0, void 0, function* () {
        return returnUserAccountTokenAndStoreExpectedTransactionImplRef.current();
    }), []);
    const validatePurchaseWithIapticAPI = (0, react_1.useCallback)((jsonIapPurchase, iapticAppId, iapticAppName, iapticPublicKey) => __awaiter(void 0, void 0, void 0, function* () {
        return validatePurchaseWithIapticAPIImplRef.current(jsonIapPurchase, iapticAppId, iapticAppName, iapticPublicKey);
    }), []);
    const trackEvent = (0, react_1.useCallback)((eventName) => __awaiter(void 0, void 0, void 0, function* () {
        return trackEventImplRef.current(eventName);
    }), []);
    const setInsertAffiliateIdentifier = (0, react_1.useCallback)((referringLink) => __awaiter(void 0, void 0, void 0, function* () {
        return setInsertAffiliateIdentifierImplRef.current(referringLink);
    }), []);
    const setInsertAffiliateIdentifierChangeCallbackHandler = (0, react_1.useCallback)((callback) => {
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
    const handleInsertLinks = (0, react_1.useCallback)((url) => __awaiter(void 0, void 0, void 0, function* () {
        return handleInsertLinksImplRef.current(url);
    }), []);
    const setLogger = (0, react_1.useCallback)((logger) => {
        loggerRef.current = logger;
    }, []);
    // In-app referrals: logic lives in referrals.ts
    const createAffiliateForUser = (0, react_1.useCallback)((email, name, options) => __awaiter(void 0, void 0, void 0, function* () {
        return referrals.createAffiliateForUser(referralDepsRef.current, email, name, options);
    }), []);
    const verifyAffiliateCode = (0, react_1.useCallback)((email, code, name, options) => __awaiter(void 0, void 0, void 0, function* () {
        return referrals.verifyAffiliateCode(referralDepsRef.current, email, code, name, options);
    }), []);
    const setReferrerAccount = (0, react_1.useCallback)((options) => __awaiter(void 0, void 0, void 0, function* () {
        return referrals.setReferrerAccount(referralDepsRef.current, options);
    }), []);
    const getMyAffiliateDetails = (0, react_1.useCallback)(() => __awaiter(void 0, void 0, void 0, function* () {
        return referrals.getMyAffiliateDetails(referralDepsRef.current);
    }), []);
    const isUserAnAffiliate = (0, react_1.useCallback)(() => __awaiter(void 0, void 0, void 0, function* () {
        return referrals.isUserAnAffiliate(referralDepsRef.current);
    }), []);
    const signOutAffiliate = (0, react_1.useCallback)(() => __awaiter(void 0, void 0, void 0, function* () {
        return referrals.signOutAffiliate(referralDepsRef.current);
    }), []);
    const getReferralProgramConfig = (0, react_1.useCallback)(() => __awaiter(void 0, void 0, void 0, function* () {
        return referrals.getReferralProgramConfig(referralDepsRef.current);
    }), []);
    const shareReferralLink = (0, react_1.useCallback)((message) => __awaiter(void 0, void 0, void 0, function* () {
        return referrals.shareReferralLink(referralDepsRef.current, message);
    }), []);
    return (react_1.default.createElement(exports.DeepLinkIapContext.Provider, { value: {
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
        } }, children));
};
exports.default = DeepLinkIapProvider;
function UUID() {
    // Generate a random UUID (version 4)
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
        const r = (Math.random() * 16) | 0, v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
    });
}
