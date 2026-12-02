import type {
  WmClientMode,
  WmOrgCompanyCategory,
  WmOrgDocumentType,
  WmOrgIdType,
} from "../api/types/wm";

/**
 * Form data shared by INDIVIDUAL and ORGANIZATION modes. The structure is
 * flat so the field arrays/scalar pickers can target nested values via a
 * single setter, but most fields are mode-specific in practice. The `mode`
 * field is the discriminator the orchestrator reads; the steps render
 * based on it.
 */
export interface ClientRegistrationFormData {
  /** Discriminator. Defaults to "INDIVIDUAL" when unset. */
  mode?: WmClientMode;

  // Step 1: Personal Information
  /** @deprecated File handle from the legacy pre-upload dropzone — unused
   *  once profilePhotoUrl is set. Kept on the type for tolerance with any
   *  in-flight form state. */
  profilePicture?: File;
  /** Real `/files/<key>` URL returned by POST /storage/upload. This is what
   *  the BE persists as `profilePhotoUrl` on the client row. */
  profilePhotoUrl?: string;
  firstName?: string;
  lastName?: string;
  gender?: string;
  /** ISO 3166-1 alpha-2 country code. */
  nationality?: string;
  dateOfBirth?: string;
  /** UUIDs of the commodities the client primarily handles (multi-select). */
  focusCommodityIds?: string[];
  /** @deprecated Pre-upload File handle. Use idDocumentUrl. */
  idDocument?: File;
  /** Real `/files/<key>` URL for the optional ID document. */
  idDocumentUrl?: string;

  // Step 2: Contact Information
  phoneNumber?: string;
  email?: string;
  contactNationality?: string;
  stateOfOrigin?: string;
  state?: string;
  lga?: string;
  address?: string;
  residentialAddress?: string;
  contactDateOfBirth?: string;
  nationalIdNumber?: string;
  nationalId?: string;
  /**
   * Nigerian financial-tier identifiers. Both are exactly 11 digits — the
   * BE regex `/^\d{11}$/` rejects anything else with a 400. The form
   * enforces the same format client-side so the user gets an immediate
   * hint. Uniqueness is checked server-side and surfaces as a structured
   * 409 that the form maps back to a field-level error.
   */
  nin?: string;
  bvn?: string;

  // Step 3: Bank Details
  accountName?: string;
  accountNumber?: string;
  bankName?: string;

  // Next of Kin
  nextOfKinFullName?: string;
  nextOfKinAddress?: string;
  nextOfKinPhoneNumber?: string;
  nextOfKinEmail?: string;
  nextOfKinRelationship?: string;
  nokFullName?: string;
  nokAddress?: string;
  nokPhone?: string;
  nokEmail?: string;
  nokRelationship?: string;

  // Step 4: Account Linking
  warehouseId?: string;
  occupation?: string;
  occupationDescription?: string;
  description?: string;
  /** Client classification: FARMER | TRADER | COMPANY | OTHER. */
  type?: string;

  /* ── ORGANIZATION mode — Step 1: Company + Bank ─────────────────────── */
  rcNumber?: string;
  companyName?: string;
  companyCategory?: WmOrgCompanyCategory;
  companyCategoryOther?: string;
  dateOfIncorporation?: string;
  natureOfBusiness?: string;
  sectorIndustry?: string;
  businessAddress?: string;
  tin?: string;

  /* ── ORGANIZATION mode — Step 2: Authorised Representative KYC ──────── */
  representativeDesignation?: string;
  otherNames?: string;
  mothersMaidenName?: string;
  maritalStatus?: string;
  idType?: WmOrgIdType;
  idNumber?: string;
  idIssueDate?: string;
  idExpiryDate?: string;

  /* ── ORGANIZATION mode — Step 3: Directors ──────────────────────────── */
  directors?: OrgDirectorFormData[];

  /* ── ORGANIZATION mode — Step 4: Documents (URLs after upload) ──────── */
  documents?: OrgDocumentFormData[];
}

/**
 * Director sub-form. `ref` is FE-assigned so DIRECTOR-scoped documents
 * can link to the director before the row gets a DB id.
 */
export interface OrgDirectorFormData {
  ref: string;
  firstName?: string;
  lastName?: string;
  otherNames?: string;
  designation?: string;
  residentialAddress?: string;
  phoneNumber?: string;
  email?: string;
  mothersMaidenName?: string;
  gender?: string;
  dateOfBirth?: string;
  nationality?: string;
  stateOfOrigin?: string;
  maritalStatus?: string;
  bvn?: string;
  nin?: string;
  idType?: WmOrgIdType;
  idNumber?: string;
  idIssueDate?: string;
  idExpiryDate?: string;
}

export interface OrgDocumentFormData {
  type: WmOrgDocumentType;
  scope: "COMPANY" | "REPRESENTATIVE" | "DIRECTOR";
  /** Required when scope === DIRECTOR — points to a director's `ref`. */
  directorRef?: string;
  /** Resolved URL after upload. Empty until the user picks/uploads a file. */
  url?: string;
  /**
   * Original File handle (kept transiently in form state so the user can
   * see what they picked). Not sent to the backend — only `url` is.
   */
  file?: File;
}
