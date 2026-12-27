import { TranslatedText } from "@lib/i18n/client"
import { Button, Heading, Text } from "@modules/common/components/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

const SignInPrompt = () => {
  return (
    <div className="bg-white flex items-center justify-between">
      <div>
        <Heading level="h2" className="txt-xlarge">
          <TranslatedText text="Already have an account?" />
        </Heading>
        <Text className="txt-medium text-ui-fg-subtle mt-2">
          <TranslatedText text="Sign in for a better experience." />
        </Text>
      </div>
      <div>
        <LocalizedClientLink href="/account">
          <Button
            variant="secondary"
            className="h-10"
            data-testid="sign-in-button"
          >
            <TranslatedText text="Sign in" />
          </Button>
        </LocalizedClientLink>
      </div>
    </div>
  )
}

export default SignInPrompt
