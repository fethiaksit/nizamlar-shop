import { TranslatedText } from "@lib/i18n/client"
import { Badge } from "@modules/common/components/ui"

const PaymentTest = ({ className }: { className?: string }) => {
  return (
    <Badge color="orange" className={className}>
      <span className="font-semibold"><TranslatedText text="Attention:" /></span><TranslatedText text="For testing purposes only." /></Badge>
  )
}

export default PaymentTest
