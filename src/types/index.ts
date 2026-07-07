export interface ApiResponse<T> {
  success: boolean;
  data: T;
  error: { code: string; message: string } | null;
}

export interface Banner {
  bannerId: number;
  title: string;
  imageUrl: string;
  linkUrl: string | null;
  bannerStatus: 'INACTIVE' | 'ACTIVE';
  sortOrder: number;
  startAt: string | null;
  endAt: string | null;
  createdAt: string;
  modifiedAt: string;
}

export interface BannerRequest {
  title: string;
  imageUrl: string;
  linkUrl: string;
  bannerStatus: 'INACTIVE' | 'ACTIVE';
  sortOrder: number;
  startAt: string | null;
  endAt: string | null;
}

export interface Popup {
  popupId: number;
  title: string;
  imageUrl: string;
  linkUrl: string | null;
  popupStatus: 'INACTIVE' | 'ACTIVE';
  width: number;
  height: number;
  closeType: 'SIMPLE' | 'HIDE_TODAY';
  sortOrder: number;
  startAt: string | null;
  endAt: string | null;
  createdAt: string;
  modifiedAt: string;
}

export interface PopupRequest {
  title: string;
  imageUrl: string;
  linkUrl: string;
  popupStatus: 'INACTIVE' | 'ACTIVE';
  width: number;
  height: number;
  closeType: 'SIMPLE' | 'HIDE_TODAY';
  sortOrder: number;
  startAt: string | null;
  endAt: string | null;
}

export interface Inventory {
  inventoryId: number;
  productId: number;
  productName: string;
  productOptionId: number | null;
  optionName: string | null;
  stockQuantity: number;
  safetyQuantity: number;
  expirationDate: string | null;
  lowStock: boolean;
  batchNo: number | null;
  promotion: boolean;
}

export interface InventoryCreateRequest {
  productOptionId: number;
  stockQuantity: number;
  safetyQuantity: number;
  expirationDate: string | null;
}

export interface InventoryUpdateRequest {
  stockQuantity: number;
  safetyQuantity: number;
  expirationDate: string | null;
  changeType: 'IN' | 'OUT' | 'DIS' | 'ADJ';
  note: string;
}

export interface InventoryHistory {
  historyId: number;
  inventoryId: number;
  productId: number;
  productName: string;
  productOptionId: number | null;
  optionName: string | null;
  changeType: 'IN' | 'OUT' | 'DIS' | 'ADJ';
  changeQuantity: number;
  beforeQuantity: number;
  afterQuantity: number;
  note: string | null;
  createdAt: string;
}

export interface InventoryPage {
  content: Inventory[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}


// --- Product ---
export interface Product {
  productId: number;
  productName: string;
  productPrice: number;
  productType: number;
  productThumbnail: string | null;
  productContent: string | null;
  categoryName: string | null;
  vendorName: string | null;
  tags: string[];
  status: 'SALE' | 'HOLD' | 'DELETED';
  type: 'REFRIGERATED' | 'FROZEN' | 'ROOM_TEMP';
  totalStock: number;
}

export interface ProductRequest {
  productName: string;
  productPrice: number;
  productType: number;
  productThumbnail: string;
  productContent: string;
  categoryCode: number | null;
  vendorId: number | null;
  tagNames: string[];
}

export interface ProductPage {
  content: Product[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

// --- Category ---
export interface Category {
  categoryCode: number;
  categoryName: string;
  parentCode: number | null;
  sortOrder?: number;
  status: string | null;
  subCategory?: Category[];
  children?: Category[];
}

export interface CategoryCreateRequest {
  categoryName: string;
  parentCode: number | null;
}

export interface CategoryUpdateRequest {
  categoryName: string;
  parentCode: number | null;
  sortOrder?: number;
}

// --- Vendor ---
export interface Vendor {
  vendorId: number;
  vendorName: string;
  vendorCode: string;
  vendorTel: string | null;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface VendorRequest {
  vendorName: string;
  vendorCode?: string;
  vendorTel: string;
}

// --- Tag ---
export interface Tag {
  tagId: number;
  tagName: string;
}

export interface TagRequest {
  tagName: string;
}

// --- Cart ---
export interface CartItem {
  productId: number;
  productOptionId: number | null;
  productName: string;
  optionName: string | null;
  price: number;
  quantity: number;
}

export interface ProductOption {
  productOptionId: number;
  optionName: string;
  additionalPrice: number;
  skuCode: string;
  isPromotion: boolean;
  optionStock: number;
  safetyQuantity: number;
}

export interface AddCartItemRequest {
  productId: number;
  productOptionId: number | null;
  productName: string;
  optionName: string | null;
  price: number;
  quantity: number;
}

// --- Order ---
export interface OrderListDto {
  orderNo: string;
  memberName: string;
  totalAmount: number;
  quantity: number;
  productName: string;
  deliveryStatus: string | null;
  createdAt: string;
  orderStatus: string;
  trackingNo?: string | null;
  paymentGroupNo?: string;
}

export interface OrderReceiptDto {
  paymentGroupNo: string;
  orderNo: string;
  receiverName: string;
  receiverPhone: string;
  deliveryAddress: string;
  productName: string;
  optionName: string | null;
  price: number;
  quantity: number;
  subtotal: number;
  paymentAmount: number;
  payMethod: string;
  paidAt: string;
  note1: string | null;
}

// --- User Order ---
export interface OrderHistoryDto {
  orderNo: string;
  paymentGroupNo: string;
  productName: string;
  price: number;
  quantity: number;
  orderAmount: number;
  orderStatus: string;
  deliveryStatus: string | null;
  trackingNo: string | null;
  createdAt: string;
}

export interface OrderDetailDto {
  orderSeq: number;
  productId: number;
  productName: string;
  optionName: string | null;
  price: number;
  quantity: number;
  subtotal: number;
  hasReview: boolean;
}

// --- Delivery ---
export interface DeliveryInfo {
  orderNo: string;
  deliveryStatus: string;
  trackingNo: string | null;
}

// --- Refund ---
export interface RefundListDto {
  orderNo: string;
  productName: string;
  memberName: string;
  refundType: string | null;
  refundStatus: string | null;
  refundStatusLabel: string | null;
  refundAmount: number | null;
  reason: string | null;
  createdAt: string | null;
  refundId: number | null;
}

export interface RefundRequestDto {
  orderNo: string;
  paymentId: number;
  refundType: 'CANCEL' | 'REFUND' | 'SHIPPING_REFUND';
  refundAmount: number;
  reason: string;
}

// --- Payment ---
export interface KakaoPayReadyRequest {
  userId: number;
  loginId?: string;
  items: Array<{
    productId: number;
    productOptionId: number | null;
    productName: string;
    price: number;
    quantity: number;
  }>;
  totalAmount: number;
  receiverName: string;
  receiverPhone: string;
  deliveryAddress: string;
}

export interface KakaoPayReadyResponse {
  tid: string;
  next_redirect_pc_url: string;
  next_redirect_mobile_url: string;
  created_at: string;
}

// --- Review ---
export interface ReviewCreateRequest {
  productId: number;
  orderSeq: number;
  rating: number;
  content: string;
}

export interface ReviewResponse {
  reviewId: number;
  content: string;
  writer: string;
  writerLoginId: string | null;
  rating: number;
  createdAt: string;
  optionName?: string;
}

export interface ReviewPage {
  content: ReviewResponse[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

