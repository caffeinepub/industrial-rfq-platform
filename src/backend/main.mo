import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Time "mo:core/Time";
import Iter "mo:core/Iter";
import Array "mo:core/Array";
import Order "mo:core/Order";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";

actor {
  type RfqId = Nat;
  type QuoteId = Nat;
  type VendorId = Principal;

  type RfqStatus = {
    #draft;
    #published;
    #closed;
  };

  type DeliveryTimeline = {
    days : Nat;
    description : Text;
  };

  public type Rfq = {
    id : RfqId;
    title : Text;
    description : Text;
    category : Text;
    specifications : Text;
    quantity : Nat;
    preferredDeliveryDate : Time.Time;
    quoteDeadline : Time.Time;
    status : RfqStatus;
    createdAt : Time.Time;
    createdBy : Principal;
  };

  public type Quote = {
    quoteId : QuoteId;
    associatedRfqId : RfqId;
    vendorId : VendorId;
    unitPrice : Nat;
    totalPrice : Nat;
    deliveryTimeline : DeliveryTimeline;
    termsAndConditions : Text;
    validityPeriod : Time.Time;
    submissionTimestamp : Time.Time;
  };

  public type UserProfile = {
    name : Text;
  };

  module Quote {
    public func compare(quote1 : Quote, quote2 : Quote) : Order.Order {
      Nat.compare(quote1.quoteId, quote2.quoteId);
    };
  };

  // State
  var nextRfqId = 1;
  var nextQuoteId = 1;

  let rfqs = Map.empty<RfqId, Rfq>();
  let quotations = Map.empty<QuoteId, Quote>();
  let userProfiles = Map.empty<Principal, UserProfile>();

  // Authorization system initialization
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // User profile management
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // RFQ Management
  public shared ({ caller }) func createRfq(title : Text, description : Text, category : Text, specifications : Text, quantity : Nat, preferredDeliveryDate : Time.Time, quoteDeadline : Time.Time) : async RfqId {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create RFQs");
    };

    let rfq : Rfq = {
      id = nextRfqId;
      title;
      description;
      category;
      specifications;
      quantity;
      preferredDeliveryDate;
      quoteDeadline;
      status = #draft;
      createdAt = Time.now();
      createdBy = caller;
    };

    rfqs.add(nextRfqId, rfq);
    let currentId = nextRfqId;
    nextRfqId += 1;
    currentId;
  };

  public query ({ caller }) func getRfq(id : RfqId) : async Rfq {
    switch (rfqs.get(id)) {
      case (null) { Runtime.trap("RFQ not found") };
      case (?rfq) {
        // Draft RFQs can only be viewed by creator or admins
        if (rfq.status == #draft) {
          if (caller != rfq.createdBy and not AccessControl.isAdmin(accessControlState, caller)) {
            Runtime.trap("Unauthorized: Draft RFQs can only be viewed by creator or admins");
          };
        };
        // Published and closed RFQs are visible to everyone
        rfq;
      };
    };
  };

  public query ({ caller }) func listRfqsByStatus(status : RfqStatus) : async [Rfq] {
    let filteredRfqIter = rfqs.values().filter(func(rfq) {
      if (rfq.status != status) {
        return false;
      };
      // If filtering for draft RFQs, only show caller's own drafts (unless admin)
      if (status == #draft) {
        rfq.createdBy == caller or AccessControl.isAdmin(accessControlState, caller);
      } else {
        // Published and closed RFQs are visible to everyone
        true;
      };
    });
    filteredRfqIter.toArray();
  };

  public shared ({ caller }) func updateRfqStatus(rfqId : RfqId, newStatus : RfqStatus) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update RFQ status");
    };

    switch (rfqs.get(rfqId)) {
      case (null) { Runtime.trap("RFQ not found") };
      case (?rfq) {
        // Only creator or admin can update RFQ status
        if (caller != rfq.createdBy and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Only RFQ creator or admins can update status");
        };

        let updatedRfq = {
          rfq with
          status = newStatus;
        };
        rfqs.add(rfqId, updatedRfq);
      };
    };
  };

  // Quotation Management
  public shared ({ caller }) func submitQuotation(associatedRfqId : RfqId, unitPrice : Nat, totalPrice : Nat, deliveryTimeline : DeliveryTimeline, termsAndConditions : Text, validityPeriod : Time.Time) : async QuoteId {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can submit quotations");
    };

    // Verify RFQ exists and is published
    switch (rfqs.get(associatedRfqId)) {
      case (null) { Runtime.trap("RFQ not found") };
      case (?rfq) {
        if (rfq.status != #published) {
          Runtime.trap("Cannot submit quotation: RFQ is not published");
        };
      };
    };

    let quote : Quote = {
      quoteId = nextQuoteId;
      associatedRfqId;
      vendorId = caller; // Use caller as vendorId to prevent impersonation
      unitPrice;
      totalPrice;
      deliveryTimeline;
      termsAndConditions;
      validityPeriod;
      submissionTimestamp = Time.now();
    };

    quotations.add(nextQuoteId, quote);
    let currentId = nextQuoteId;
    nextQuoteId += 1;
    currentId;
  };

  public query ({ caller }) func getQuotationsForRfq(rfqId : RfqId) : async [Quote] {
    // Only RFQ creator or admins can view all quotations for an RFQ
    switch (rfqs.get(rfqId)) {
      case (null) { Runtime.trap("RFQ not found") };
      case (?rfq) {
        if (caller != rfq.createdBy and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("Unauthorized: Only RFQ creator or admins can view quotations");
        };
      };
    };

    let filteredQuotes = quotations.values().filter(func(quote) { quote.associatedRfqId == rfqId });
    filteredQuotes.toArray().sort();
  };

  public query ({ caller }) func getQuotationsByVendor(vendorId : VendorId) : async [Quote] {
    // Only the vendor themselves or admins can view vendor's quotations
    if (caller != vendorId and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own quotations");
    };

    let filteredQuotes = quotations.values().filter(func(quote) { quote.vendorId == vendorId });
    filteredQuotes.toArray().sort();
  };
};
