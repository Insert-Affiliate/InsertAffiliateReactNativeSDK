import React from 'react';
import type { ReferralEnrolResult, MyAffiliateDetails, ReferralProgramConfig, ReferrerAccountOptions } from './referrals';
type T_DEEPLINK_IAP_PROVIDER = {
    children: React.ReactNode;
};
export type InsertAffiliateIdentifierChangeCallback = (identifier: string | null, offerCode: string | null) => void;
export type AffiliateDetails = {
    affiliateName: string;
    affiliateShortCode: string;
    deeplinkurl: string;
} | null;
export type AffiliateLookupStatus = 'found' | 'notFound' | 'lookupFailed' | 'notConfigured';
export type AffiliateLookupResult = {
    status: AffiliateLookupStatus;
    details: AffiliateDetails;
};
type CustomPurchase = {
    [key: string]: any;
};
type T_DEEPLINK_IAP_CONTEXT = {
    referrerLink: string;
    userId: string;
    OfferCode: string | null;
    returnInsertAffiliateIdentifier: (ignoreTimeout?: boolean) => Promise<string | null>;
    isAffiliateAttributionValid: () => Promise<boolean>;
    getAffiliateStoredDate: () => Promise<Date | null>;
    getAffiliateExpiryTimestamp: () => Promise<number | null>;
    validatePurchaseWithIapticAPI: (jsonIapPurchase: CustomPurchase, iapticAppId: string, iapticAppName: string, iapticPublicKey: string) => Promise<boolean>;
    returnUserAccountTokenAndStoreExpectedTransaction: () => Promise<string | null>;
    storeExpectedStoreTransaction: (purchaseToken: string) => Promise<void>;
    trackEvent: (eventName: string) => Promise<void>;
    setShortCode: (shortCode: string, options?: {
        onLookupFailed?: () => void;
    }) => Promise<boolean>;
    getAffiliateDetails: (affiliateCode: string) => Promise<AffiliateDetails>;
    getAffiliateLookupResult: (affiliateCode: string, trackUsage?: boolean) => Promise<AffiliateLookupResult>;
    setInsertAffiliateIdentifier: (referringLink: string) => Promise<void | string>;
    setInsertAffiliateIdentifierChangeCallback: (callback: InsertAffiliateIdentifierChangeCallback | null) => void;
    handleInsertLinks: (url: string) => Promise<boolean>;
    initialize: (code: string | null, verboseLogging?: boolean, insertLinksEnabled?: boolean, insertLinksClipboardEnabled?: boolean, affiliateAttributionActiveTime?: number, preventAffiliateTransfer?: boolean, insertLinksClipboardOnly?: boolean) => Promise<void>;
    setLogger: (logger: InsertAffiliateLogger) => void;
    isInitialized: boolean;
    createAffiliateForUser: (email: string, name: string, options?: ReferrerAccountOptions) => Promise<ReferralEnrolResult>;
    verifyAffiliateCode: (email: string, code: string, name?: string, options?: ReferrerAccountOptions) => Promise<ReferralEnrolResult>;
    setReferrerAccount: (options: ReferrerAccountOptions) => Promise<boolean>;
    getMyAffiliateDetails: () => Promise<MyAffiliateDetails | null>;
    isUserAnAffiliate: () => Promise<boolean>;
    signOutAffiliate: () => Promise<void>;
    getReferralProgramConfig: () => Promise<ReferralProgramConfig | null>;
    shareReferralLink: (message?: string) => Promise<boolean>;
};
export type InsertAffiliateLogger = {
    debug: (message: string, ...args: any[]) => void;
    info: (message: string, ...args: any[]) => void;
    warn: (message: string, ...args: any[]) => void;
    error: (message: string, ...args: any[]) => void;
};
export declare const DeepLinkIapContext: React.Context<T_DEEPLINK_IAP_CONTEXT>;
declare const DeepLinkIapProvider: React.FC<T_DEEPLINK_IAP_PROVIDER>;
export default DeepLinkIapProvider;
