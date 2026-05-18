declare module "promptpay-qr" {
  export default function generatePromptPayPayload(
    target: string,
    options?: { amount?: number }
  ): string;
}
