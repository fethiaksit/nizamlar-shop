import { listProducts } from "@lib/data/products"
import ReadyFileOrder from "@modules/dtf-first/ready-file-order"
export default async function UploadPage({ params, searchParams }: { params: Promise<{ countryCode: string }>; searchParams: Promise<{ mode?: string }> }) {
  const { countryCode } = await params
  const customSize = (await searchParams).mode === "custom"
  const { response } = await listProducts({ countryCode, queryParams: { limit: 100 } }).catch(() => ({ response: { products: [] } }))
  const product = response.products.find((p) => p.metadata?.dtf_product_type === (customSize ? "custom_dtf" : "gang_sheet") || p.handle === (customSize ? "custom-dtf-transfers" : "dtf-gang-sheets"))
  return <ReadyFileOrder customSize={customSize} countryCode={countryCode} carrierVariantId={product?.variants?.[0]?.id} />
}
