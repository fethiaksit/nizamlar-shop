import { dtfFirstEn, dtfFirstTr } from "./dtf-first"
import { accountEn, accountTr } from "./account"
import { contentEn, contentTr } from "./content"
import { phraseEn, phraseTr } from "./phrases"
import { checkoutEn, checkoutTr } from "./checkout"
export type Locale = "en" | "tr"

const en = {
  ...dtfFirstEn,
  ...phraseEn,
  ...contentEn,
  ...accountEn,
  ...checkoutEn,
  home: "Home",
  shopTransfers: "Shop Transfers",
  customTransfers: "Custom Transfers",
  gangSheetBuilder: "Gang Sheet Builder",
  howToApply: "How to Apply",
  trackOrder: "Track Order",
  corporateWebsite: "Corporate Website",
  search: "Search",
  searchProducts: "Search products",
  myAccount: "My Account",
  cart: "Cart",
  openMenu: "Open Menu",
  closeMenu: "Close Menu",
  addToCart: "Add to Cart",
  checkout: "Checkout",
  language: "Language",
  closeSearch: "Close search",
  searchPrompt: "Enter a product or design to search.",
  searching: "Searching…",
  searchFailed: "Search failed",
  noResults: "No products found",
  collections: "Collections",
  collectionsPlural: "Collections",
  tshirts: "T-Shirts",
  sweatshirts: "Sweatshirts",
  pants: "Pants",
  merch: "Merch & Accessories",
  support: "Support",
  applicationGuide: "Application Guide",
  shippingTo: "Shipping to",
  toggleSubmenu: "Toggle submenu",
  footerStudioSubtitle: "DTF Transfer Print Studio",
  footerDtfDescription: "Professional DTF transfer printing and textile solutions.",
  createDesign: "Create Design",
  shop: "Shop",
  copyright: "All rights reserved.",
  cartEmpty: "Your cart is currently empty.",
  exploreProducts: "Explore Products",
  subtotal: "Subtotal",
  excludingTax: "excluding tax",
  goToCart: "Go to Cart",
  quantity: "Quantity",
  remove: "Remove",
  transferOnly: "DTF transfer only. Garment not included.",
  faq: "DTF FAQ",
  languageError: "Could not change language. Please try again.",
  welcomeBack: "Welcome back",
  loginDescription:
    "Sign in to track your orders and access custom printing benefits.",
  email: "Email",
  password: "Password",
  signIn: "Sign In",
  validEmail: "Enter a valid email address.",
  noAccount: "Don't have an account?",
  joinUs: "Join Us",
  verificationSent:
    "A verification link has been sent to your email. Please check your inbox before signing in.",
  registerTitle: "Join Nizamlar Shop",
  registerDescription:
    "Create your account to manage orders and access your saved designs.",
  firstName: "First Name",
  lastName: "Last Name",
  phone: "Phone",
  register: "Register",
  alreadyMember: "Already a member?",
  registerConsent: "By creating an account, you agree to our",
  privacyPolicy: "Privacy Policy",
  termsOfUse: "Terms of Use",
  and: "and",
  customerCare: "Customer Care",
  legal: "Legal",
  termsOfSale: "Terms of Sale",
  shipping: "Shipping",
  returns: "Returns",
  contact: "Contact",
  readyTransfers: "Ready to Press Transfers",
  applyFilm: "How to Apply DTF Film",
  usShipping: "US Shipping & Customs",
  returnReprint: "Return & Reprint Policy",
  contactSupport: "Contact Support",
  usCustomerCare: "US Customer Care",
  footerDescription:
    "DTF transfer only. Garment not included. Crafted in Türkiye & express shipped across all 50 US states.",
  footerStudio: "DIRECT-TO-FILM TRANSFER STUDIO",
  footerTextile: "TEXTILE & PRINT STUDIO",
  footerTagline: "Good fabric. Thoughtful printing. Your own mark.",
  allProducts: "All Products",
  loading: "Loading…",
  continueShopping: "Continue Shopping",
  productDetails: "Product Details",
  description: "Description",
  homePopular: "Most Popular Products",
  homeCollection: "Discover the Collection",
  homeBulkTitle: "Professional Printing Solutions for Teams and Brands",
  homeBulkDescription:
    "From small teams to large production runs, find the right quantity and printing options for your project.",
}
const tr: Record<keyof typeof en, string> = {
  ...dtfFirstTr,
  ...phraseTr,
  ...contentTr,
  ...accountTr,
  ...checkoutTr,
  home: "Ana Sayfa",
  shopTransfers: "DTF Baskılar",
  customTransfers: "Özel Baskılar",
  gangSheetBuilder: "Gang Sheet Oluşturucu",
  howToApply: "Nasıl Uygulanır?",
  trackOrder: "Sipariş Takibi",
  corporateWebsite: "Kurumsal Web",
  search: "Ara",
  searchProducts: "Ürünlerde ara",
  myAccount: "Hesabım",
  cart: "Sepet",
  openMenu: "Menüyü Aç",
  closeMenu: "Menüyü Kapat",
  addToCart: "Sepete Ekle",
  checkout: "Ödemeye Geç",
  language: "Dil",
  closeSearch: "Aramayı kapat",
  searchPrompt: "Aramak istediğiniz ürünü veya modeli yazın.",
  searching: "Aranıyor…",
  searchFailed: "Arama yapılamadı",
  noResults: "Ürün bulunamadı",
  collections: "Koleksiyon",
  collectionsPlural: "Koleksiyonlar",
  tshirts: "Tişörtler",
  sweatshirts: "Sweatshirtler",
  pants: "Pantolonlar",
  merch: "Aksesuar & Tekstil",
  support: "Destek",
  applicationGuide: "Uygulama Rehberi",
  shippingTo: "Gönderim ülkesi",
  toggleSubmenu: "Alt menüyü aç veya kapat",
  footerStudioSubtitle: "DTF Transfer Baskı Stüdyosu",
  footerDtfDescription: "Profesyonel DTF transfer baskı ve tekstil çözümleri.",
  createDesign: "Tasarım Oluştur",
  shop: "Mağaza",
  copyright: "Tüm hakları saklıdır.",
  cartEmpty: "Sepetiniz şu anda boş.",
  exploreProducts: "Ürünleri Keşfet",
  subtotal: "Ara Toplam",
  excludingTax: "KDV hariç",
  goToCart: "Sepete Git",
  quantity: "Adet",
  remove: "Sil",
  transferOnly: "Bu ürün yalnızca DTF transfer baskı filmidir. Tişört veya diğer tekstil ürünleri dahil değildir.",
  faq: "DTF Sıkça Sorulan Sorular",
  languageError: "Dil değiştirilemedi. Lütfen tekrar deneyin.",
  welcomeBack: "Tekrar Hoş Geldiniz",
  loginDescription:
    "Siparişlerinizi takip etmek ve özel baskı avantajlarından yararlanmak için giriş yapın.",
  email: "E-Posta",
  password: "Şifre",
  signIn: "Giriş Yap",
  validEmail: "Geçerli bir e-posta adresi girin.",
  noAccount: "Hesabınız yok mu?",
  joinUs: "Aramıza Katılın",
  verificationSent:
    "E-posta adresinize bir doğrulama bağlantısı gönderdik. Giriş yapmadan önce gelen kutunuzu kontrol edin.",
  registerTitle: "Nizamlar Shop'a Kayıt Olun",
  registerDescription:
    "Hesabınızı oluşturarak siparişlerinizi yönetin ve kayıtlı tasarımlarınıza erişin.",
  firstName: "Ad",
  lastName: "Soyad",
  phone: "Telefon",
  register: "Kayıt Ol",
  alreadyMember: "Zaten üye misiniz?",
  registerConsent: "Hesap oluşturarak kabul ettiğiniz belgeler:",
  privacyPolicy: "Gizlilik Politikası",
  termsOfUse: "Kullanım Koşulları",
  and: "ve",
  customerCare: "Müşteri Hizmetleri",
  legal: "Yasal",
  termsOfSale: "Satış Koşulları",
  shipping: "Teslimat",
  returns: "İade Koşulları",
  contact: "İletişim",
  readyTransfers: "Baskıya Hazır Transferler",
  applyFilm: "DTF Film Nasıl Uygulanır?",
  usShipping: "ABD Kargo ve Gümrük",
  returnReprint: "İade ve Yeniden Baskı Koşulları",
  contactSupport: "Destek Ekibine Ulaşın",
  usCustomerCare: "ABD Müşteri Hizmetleri",
  footerDescription:
    "Yalnızca DTF transfer filmi satılır. Giysi dahil değildir. Türkiye'de üretilir, ABD'nin 50 eyaletine ekspres gönderilir.",
  footerStudio: "DTF TRANSFER BASKI STÜDYOSU",
  footerTextile: "TEKSTİL VE BASKI STÜDYOSU",
  footerTagline: "İyi kumaş. Özenli baskı. Size ait bir iz.",
  allProducts: "Tüm Ürünler",
  loading: "Yükleniyor…",
  continueShopping: "Alışverişe Devam Et",
  productDetails: "Ürün Detayları",
  description: "Açıklama",
  homePopular: "En Çok Tercih Edilen Ürünler",
  homeCollection: "Koleksiyonu Keşfet",
  homeBulkTitle: "Ekipler ve Markalar için Profesyonel Baskı Çözümleri",
  homeBulkDescription:
    "Küçük ekiplerden büyük üretimlere, projenize uygun adet ve baskı seçeneklerini keşfedin.",
}
export const dictionaries = { en, tr }
export type TranslationKey = keyof typeof en
export function normalizeLocale(value?: string | null): Locale | null {
  const language = value?.toLowerCase().split(/[-_]/)[0]
  return language === "en" || language === "tr" ? language : null
}
export const translate = (locale: Locale, key: TranslationKey): string =>
  dictionaries[locale][key]

/** Product metadata translations are optional; retain the merchant's original when absent. */
export function localizedContent(
  value: string | null | undefined,
  metadata: Record<string, unknown> | null | undefined,
  field: string,
  locale: Locale
): string {
  const translations = metadata?.translations as
    | Record<string, Record<string, unknown>>
    | undefined
  const translated = translations?.[locale]?.[field]
  return typeof translated === "string" && translated.trim()
    ? translated
    : value || ""
}

export function translateText(locale: Locale, text: string): string {
  return Object.prototype.hasOwnProperty.call(dictionaries[locale], text)
    ? dictionaries[locale][text as TranslationKey]
    : text
}
