import { translateText } from "@lib/i18n/dictionaries"
import { TranslatedText, useTranslation } from "@lib/i18n/client"
import { HttpTypes } from "@medusajs/types"
import { Container } from "@modules/common/components/ui"
import Checkbox from "@modules/common/components/checkbox"
import Input from "@modules/common/components/input"
import { mapKeys } from "lodash"
import React, { useEffect, useMemo, useState } from "react"
import {
  isValidUsZipCode,
  US_STATES_AND_TERRITORIES,
  US_ZIP_PATTERN,
} from "@lib/util/us-address"
import AddressSelect from "../address-select"
import CountrySelect from "../country-select"

const ShippingAddress = ({
  customer,
  cart,
  checked,
  onChange,
}: {
  customer: HttpTypes.StoreCustomer | null
  cart: HttpTypes.StoreCart | null
  checked: boolean
  onChange: () => void
}) => {
  const { locale } = useTranslation()
  const labelFor = (text: string) => translateText(locale, text)
  const [formData, setFormData] = useState<Record<string, string>>({
    "shipping_address.first_name": cart?.shipping_address?.first_name || "",
    "shipping_address.last_name": cart?.shipping_address?.last_name || "",
    "shipping_address.address_1": cart?.shipping_address?.address_1 || "",
    "shipping_address.company": cart?.shipping_address?.company || "",
    "shipping_address.postal_code": cart?.shipping_address?.postal_code || "",
    "shipping_address.city": cart?.shipping_address?.city || "",
    "shipping_address.country_code": cart?.shipping_address?.country_code || "",
    "shipping_address.province": cart?.shipping_address?.province || "",
    "shipping_address.phone": cart?.shipping_address?.phone || "",
    email: cart?.email || "",
  })

  const countriesInRegion = useMemo(
    () => cart?.region?.countries?.map((c) => c.iso_2),
    [cart?.region]
  )

  // check if customer has saved addresses that are in the current region
  const addressesInRegion = useMemo(
    () =>
      customer?.addresses.filter(
        (a) => a.country_code && countriesInRegion?.includes(a.country_code)
      ),
    [customer?.addresses, countriesInRegion]
  )

  const setFormAddress = (
    address?: HttpTypes.StoreCartAddress,
    email?: string
  ) => {
    if (address) {
      setFormData((prevState: Record<string, string>) => ({
        ...prevState,
        "shipping_address.first_name": address?.first_name || "",
        "shipping_address.last_name": address?.last_name || "",
        "shipping_address.address_1": address?.address_1 || "",
        "shipping_address.company": address?.company || "",
        "shipping_address.postal_code": address?.postal_code || "",
        "shipping_address.city": address?.city || "",
        "shipping_address.country_code": address?.country_code || "",
        "shipping_address.province": address?.province || "",
        "shipping_address.phone": address?.phone || "",
      }))
    }

    if (email) {
      setFormData((prevState: Record<string, string>) => ({
        ...prevState,
        email: email,
      }))
    }
  }

  useEffect(() => {
    // Ensure cart is not null and has a shipping_address before setting form data
    if (cart && cart.shipping_address) {
      setFormAddress(cart?.shipping_address, cart?.email)
    }

    if (cart && !cart.email && customer?.email) {
      setFormAddress(undefined, customer.email)
    }
  }, [cart]) // Add cart as a dependency

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLInputElement | HTMLSelectElement
    >
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    })
  }

  return (
    <>
      {customer && (addressesInRegion?.length || 0) > 0 && (
        <Container className="mb-6 flex flex-col gap-y-4 p-5">
          <p className="text-small-regular">
            {locale === "tr"
              ? `Merhaba ${customer.first_name}, kayıtlı adreslerinizden birini kullanmak ister misiniz?`
              : `Hi ${customer.first_name}, do you want to use one of your saved addresses?`}
          </p>
          <AddressSelect
            addresses={customer.addresses}
            addressInput={
              mapKeys(formData, (_, key) =>
                key.replace("shipping_address.", "")
              ) as unknown as HttpTypes.StoreCartAddress
            }
            onSelect={setFormAddress}
          />
        </Container>
      )}
      <div className="grid grid-cols-2 gap-4">
        <Input
          label={labelFor("First name")}
          name="shipping_address.first_name"
          autoComplete="given-name"
          value={formData["shipping_address.first_name"]}
          onChange={handleChange}
          required
          data-testid="shipping-first-name-input"
        />
        <Input
          label={labelFor("Last name")}
          name="shipping_address.last_name"
          autoComplete="family-name"
          value={formData["shipping_address.last_name"]}
          onChange={handleChange}
          required
          data-testid="shipping-last-name-input"
        />
        <Input
          label={labelFor("Address")}
          name="shipping_address.address_1"
          autoComplete="address-line1"
          value={formData["shipping_address.address_1"]}
          onChange={handleChange}
          required
          data-testid="shipping-address-input"
        />
        <Input
          label={labelFor("Company")}
          name="shipping_address.company"
          value={formData["shipping_address.company"]}
          onChange={handleChange}
          autoComplete="organization"
          data-testid="shipping-company-input"
        />
        <Input
          label={
            formData["shipping_address.country_code"]?.toLowerCase() === "us"
              ? labelFor("ZIP code (5-digit or ZIP+4)")
              : labelFor("Postal code")
          }
          name="shipping_address.postal_code"
          autoComplete="postal-code"
          pattern={
            formData["shipping_address.country_code"]?.toLowerCase() === "us"
              ? US_ZIP_PATTERN
              : undefined
          }
          title={
            formData["shipping_address.country_code"]?.toLowerCase() === "us"
              ? labelFor("Enter a valid 5-digit US ZIP code (e.g. 75001 or 75001-1234)")
              : undefined
          }
          value={formData["shipping_address.postal_code"]}
          onChange={handleChange}
          required
          data-testid="shipping-postal-code-input"
        />
        <Input
          label={labelFor("City")}
          name="shipping_address.city"
          autoComplete="address-level2"
          value={formData["shipping_address.city"]}
          onChange={handleChange}
          required
          data-testid="shipping-city-input"
        />
        <CountrySelect
          name="shipping_address.country_code"
          autoComplete="country"
          region={cart?.region}
          value={formData["shipping_address.country_code"]}
          onChange={handleChange}
          required
          data-testid="shipping-country-select"
        />
        {formData["shipping_address.country_code"]?.toLowerCase() === "us" ? (
          <div className="flex flex-col">
            <select
              name="shipping_address.province"
              aria-label={labelFor("US State")}
              autoComplete="address-level1"
              required
              value={formData["shipping_address.province"]}
              onChange={handleChange}
              data-testid="shipping-province-input"
              className="h-11 w-full rounded-md border border-ui-border-base bg-ui-bg-field px-4 text-sm text-ui-fg-base"
            >
              <option value=""><TranslatedText text="Select US State..." /></option>
              {US_STATES_AND_TERRITORIES.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.name} ({st.code})
                </option>
              ))}
            </select>
          </div>
        ) : (
          <Input
            label={labelFor("State / Province")}
            name="shipping_address.province"
            autoComplete="address-level1"
            value={formData["shipping_address.province"]}
            onChange={handleChange}
            data-testid="shipping-province-input"
          />
        )}
      </div>
      {formData["shipping_address.country_code"]?.toLowerCase() === "us" && (
        <div
          data-testid="us-customs-shipping-notice"
          className="mt-4 rounded-lg border border-brand-gold/50 bg-brand-cream-light p-3 text-xs text-brand-anthracite"
        >
          <strong><TranslatedText text="US Air Express & Customs Notice:" /></strong><TranslatedText text="Orders manufacture in Türkiye and ship via tracked international air courier to all 50 US states. Any applicable US import duties, customs clearance fees, or state use taxes determined by US Customs (CBP) are disclosed at checkout / carrier import per shipment value." />{formData["shipping_address.postal_code"] &&
            !isValidUsZipCode(formData["shipping_address.postal_code"]) && (
              <span className="block mt-1 font-bold text-[#BE123C]"><TranslatedText text="Please enter a valid 5-digit US ZIP code (e.g. 90210 or 90210-1234)." /></span>
            )}
        </div>
      )}
      <div className="my-8">
        <Checkbox
          label={labelFor("Billing address same as shipping address")}
          name="same_as_billing"
          checked={checked}
          onChange={onChange}
          data-testid="billing-address-checkbox"
        />
      </div>
      <div className="grid grid-cols-2 gap-4 mb-4">
        <Input
          label={labelFor("Email")}
          name="email"
          type="email"
          title={labelFor("Enter a valid email address.")}
          autoComplete="email"
          value={formData.email}
          onChange={handleChange}
          required
          data-testid="shipping-email-input"
        />
        <Input
          label={labelFor("Phone")}
          name="shipping_address.phone"
          autoComplete="tel"
          value={formData["shipping_address.phone"]}
          onChange={handleChange}
          data-testid="shipping-phone-input"
        />
      </div>
    </>
  )
}

export default ShippingAddress
