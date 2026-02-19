import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface DeliveryTimeline {
    days: bigint;
    description: string;
}
export type QuoteId = bigint;
export type Time = bigint;
export interface Rfq {
    id: RfqId;
    status: RfqStatus;
    specifications: string;
    title: string;
    createdAt: Time;
    createdBy: Principal;
    quoteDeadline: Time;
    description: string;
    preferredDeliveryDate: Time;
    quantity: bigint;
    category: string;
}
export type RfqId = bigint;
export interface Quote {
    associatedRfqId: RfqId;
    submissionTimestamp: Time;
    quoteId: QuoteId;
    validityPeriod: Time;
    termsAndConditions: string;
    vendorId: VendorId;
    deliveryTimeline: DeliveryTimeline;
    unitPrice: bigint;
    totalPrice: bigint;
}
export type VendorId = Principal;
export interface UserProfile {
    name: string;
}
export enum RfqStatus {
    closed = "closed",
    published = "published",
    draft = "draft"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    createRfq(title: string, description: string, category: string, specifications: string, quantity: bigint, preferredDeliveryDate: Time, quoteDeadline: Time): Promise<RfqId>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getQuotationsByVendor(vendorId: VendorId): Promise<Array<Quote>>;
    getQuotationsForRfq(rfqId: RfqId): Promise<Array<Quote>>;
    getRfq(id: RfqId): Promise<Rfq>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    isCallerAdmin(): Promise<boolean>;
    listRfqsByStatus(status: RfqStatus): Promise<Array<Rfq>>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    submitQuotation(associatedRfqId: RfqId, unitPrice: bigint, totalPrice: bigint, deliveryTimeline: DeliveryTimeline, termsAndConditions: string, validityPeriod: Time): Promise<QuoteId>;
    updateRfqStatus(rfqId: RfqId, newStatus: RfqStatus): Promise<void>;
}
