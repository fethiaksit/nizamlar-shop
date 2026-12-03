import { z } from "@medusajs/framework/zod"
import { validateDtfPaymentCart, validateDtfCompletionCart } from "./dtf-checkout-guard"
import {
  authenticate,
  configureStoreSearch,
  defineMiddlewares,
  validateAndTransformBody,
} from "@medusajs/framework/http"
import {
  DealerApplicationSchema,
  DealerReviewSchema,
  CreateDtfDesignAssetSchema,
  DtfAddToCartSchema,
  DtfQuoteRequestSchema,
  MintAssetDownloadTokenSchema,
  SaveDtfGangSheetSchema,
  ShopifyCartActionSchema,
  ShopifyVerifiedDtfCheckoutSchema,
  TransitionDtfProductionJobSchema,
  UpsertDtfPricingRuleSchema,
  UpsertDtfProductSpecSchema,
} from "./dtf-validators"
import { createGalleryDesignSchema, reorderGalleryDesignSchema, updateGalleryDesignSchema } from "./three-d-gallery-validators"

// The product index declares filterable `status` and `sales_channel_ids`, so
// the route narrows it to published products in the key's sales channels.
export default defineMiddlewares({
  routes: [
    { matcher: "/admin/3d-gallery", methods: ["GET", "POST"], bodyParser: { sizeLimit: "35mb" }, middlewares: [authenticate("user", ["session", "bearer", "api-key"])] },
    { matcher: "/admin/3d-gallery", methods: ["POST"], middlewares: [validateAndTransformBody(createGalleryDesignSchema)] },
    { matcher: "/admin/3d-gallery/reorder", methods: ["POST"], middlewares: [authenticate("user", ["session", "bearer", "api-key"]), validateAndTransformBody(reorderGalleryDesignSchema)] },
    { matcher: "/admin/3d-gallery/:id", methods: ["PATCH", "DELETE"], middlewares: [authenticate("user", ["session", "bearer", "api-key"])] },
    { matcher: "/admin/3d-gallery/:id", methods: ["PATCH"], middlewares: [validateAndTransformBody(updateGalleryDesignSchema)] },
    { matcher: "/store/dtf/reorder", methods: ["POST"], middlewares: [authenticate("customer", ["session", "bearer"]), validateAndTransformBody(z.object({ orderId: z.string().min(3).max(160), itemId: z.string().min(3).max(160), quantity: z.number().int().min(1).max(10000), countryCode: z.enum(["tr", "us"]) }))] },
    { matcher: "/store/dtf/catalog", methods: ["GET"], middlewares: [authenticate("customer", ["session", "bearer"], { allowUnauthenticated: true })] },
    { matcher: "/store/dtf/validate-cart", methods: ["POST"], middlewares: [validateAndTransformBody(z.object({ cartId: z.string().min(3).max(160) }))] },
    { matcher: "/store/payment-collections/:id/payment-sessions", methods: ["POST"], middlewares: [validateDtfPaymentCart] },
    { matcher: "/store/carts/:id/complete", methods: ["POST"], middlewares: [validateDtfCompletionCart] },
    { matcher: "/store/dtf/dealer-application", methods: ["GET", "POST"], middlewares: [authenticate("customer", ["session", "bearer"])] },
    { matcher: "/store/dtf/dealer-application", methods: ["POST"], middlewares: [validateAndTransformBody(DealerApplicationSchema)] },
    { matcher: "/admin/dtf/dealer-applications", methods: ["GET", "POST"], middlewares: [authenticate("user", ["session", "bearer", "api-key"])] },
    { matcher: "/admin/dtf/dealer-applications", methods: ["POST"], middlewares: [validateAndTransformBody(DealerReviewSchema)] },
    {
      methods: ["POST"],
      matcher: "/store/custom-designs",
      bodyParser: { sizeLimit: "40mb" },
    },
    {
      method: ["POST"],
      matcher: "/store/search",
      middlewares: [
        configureStoreSearch({
          allowed_indexes: {
            product: true,
          },
        }),
      ],
    },
    {
      methods: ["POST"],
      matcher: "/store/dtf/quote",
      middlewares: [authenticate("customer", ["session", "bearer"], { allowUnauthenticated: true }), validateAndTransformBody(DtfQuoteRequestSchema)],
    },
    {
      methods: ["POST"],
      matcher: "/store/dtf/cart",
      middlewares: [validateAndTransformBody(DtfAddToCartSchema)],
    },
    {
      methods: ["POST"],
      matcher: "/store/dtf/designs",
      bodyParser: { sizeLimit: "45mb" },
      middlewares: [authenticate("customer", ["session", "bearer"], { allowUnauthenticated: true }), validateAndTransformBody(CreateDtfDesignAssetSchema)],
    },
    {
      methods: ["POST"],
      matcher: "/store/dtf/gang-sheets",
      bodyParser: { sizeLimit: "45mb" },
      middlewares: [authenticate("customer", ["session", "bearer"], { allowUnauthenticated: true }), validateAndTransformBody(SaveDtfGangSheetSchema)],
    },
    {
      methods: ["POST"],
      matcher: "/store/dtf/shopify/cart",
      middlewares: [validateAndTransformBody(ShopifyCartActionSchema)],
    },
    {
      methods: ["POST"],
      matcher: "/store/dtf/shopify/checkout",
      middlewares: [validateAndTransformBody(ShopifyVerifiedDtfCheckoutSchema)],
    },
    {
      methods: ["POST"],
      matcher: "/webhooks/shopify",
      bodyParser: { preserveRawBody: true },
    },
    {
      methods: ["GET", "POST"],
      matcher: "/admin/dtf/pricing-rules",
      middlewares: [authenticate("user", ["session", "bearer", "api-key"])],
    },
    {
      methods: ["POST"],
      matcher: "/admin/dtf/pricing-rules",
      middlewares: [validateAndTransformBody(UpsertDtfPricingRuleSchema)],
    },
    {
      methods: ["GET", "POST"],
      matcher: "/admin/dtf/products",
      middlewares: [authenticate("user", ["session", "bearer", "api-key"])],
    },
    {
      methods: ["POST"],
      matcher: "/admin/dtf/products",
      middlewares: [validateAndTransformBody(UpsertDtfProductSpecSchema)],
    },
    {
      methods: ["GET", "POST"],
      matcher: "/admin/dtf/production-jobs*",
      middlewares: [authenticate("user", ["session", "bearer", "api-key"])],
    },
    {
      methods: ["POST"],
      matcher: "/admin/dtf/production-jobs/:id/transition",
      middlewares: [validateAndTransformBody(TransitionDtfProductionJobSchema)],
    },
    {
      methods: ["POST"],
      matcher: "/admin/dtf/production-jobs/:id/download-token",
      middlewares: [validateAndTransformBody(MintAssetDownloadTokenSchema)],
    },
  ],
})
