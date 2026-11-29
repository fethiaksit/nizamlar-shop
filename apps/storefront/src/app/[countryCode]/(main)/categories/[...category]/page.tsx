import { Metadata } from "next"
import { notFound } from "next/navigation"

import { getCategoryByHandle } from "@lib/data/categories"
import { getTranslation } from "@lib/i18n/server"
import {
  localizeCategoryDescription,
  localizeCategoryName,
} from "@modules/dtf-first/managed-navigation"
import CategoryTemplate from "@modules/categories/templates"
import { SortOptions } from "@modules/store/components/refinement-list/sort-products"
import { parseOptionValueIds } from "@lib/util/product-option-filters"

type Props = {
  params: Promise<{ category: string[]; countryCode: string }>
  searchParams: Promise<
    Record<string, string | string[] | undefined> & {
      sortBy?: SortOptions
      page?: string
      optionValueIds?: string | string[]
    }
  >
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  try {
    const [{ locale }, productCategory] = await Promise.all([
      getTranslation(params.countryCode),
      getCategoryByHandle(params.category),
    ])

    if (!productCategory) {
      notFound()
    }

    const localizedName = localizeCategoryName(productCategory, locale)
    const localizedDesc = localizeCategoryDescription(productCategory, locale)

    return {
      title: `${localizedName} | Nizamlar Baskı`,
      description: localizedDesc || `${localizedName} — Nizamlar Baskı`,
      alternates: {
        canonical: `${params.category.join("/")}`,
      },
    }
  } catch {
    notFound()
  }
}

export default async function CategoryPage(props: Props) {
  const searchParams = await props.searchParams
  const params = await props.params
  const { sortBy, page } = searchParams
  const optionValueIds = parseOptionValueIds(searchParams)

  const [{ locale }, productCategory] = await Promise.all([
    getTranslation(params.countryCode),
    getCategoryByHandle(params.category),
  ])

  if (!productCategory) {
    notFound()
  }

  return (
    <CategoryTemplate
      category={productCategory}
      sortBy={sortBy}
      page={page}
      countryCode={params.countryCode}
      locale={locale}
      optionValueIds={optionValueIds}
    />
  )
}
