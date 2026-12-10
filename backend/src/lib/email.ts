import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

// orders@mebfactory.com requires mebfactory.com to be a verified sending
// domain in Resend. Until that's set up, RESEND_FROM_EMAIL should point at
// Resend's built-in onboarding@resend.dev sender, which works with no
// domain verification.
const FROM_EMAIL = process.env.RESEND_FROM_EMAIL ?? "MebFactory <onboarding@resend.dev>";

interface OrderEmailItem {
  quantity: number;
  price: number;
  product: { name: string };
}

interface OrderEmailData {
  id: string;
  total: number;
  subtotal?: number | null;
  shippingCost?: number;
  shippingName?: string | null;
  shippingLine1?: string | null;
  shippingLine2?: string | null;
  shippingCity?: string | null;
  shippingState?: string | null;
  shippingPostalCode?: string | null;
  items: OrderEmailItem[];
}

const HTML_ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
}

function summaryRows(order: OrderEmailData): string {
  if (order.subtotal == null) return "";
  const shipping = order.shippingCost ? `$${order.shippingCost.toFixed(2)}` : "Free";
  return `<tr>
          <td style="padding:12px 0 0;border-top:1px solid #E0DED9;">Subtotal</td>
          <td style="padding:12px 0 0;text-align:right;border-top:1px solid #E0DED9;">$${order.subtotal.toFixed(2)}</td>
        </tr>
        <tr>
          <td style="padding:4px 0 8px;">Shipping</td>
          <td style="padding:4px 0 8px;text-align:right;">${shipping}</td>
        </tr>`;
}

function addressBlock(order: OrderEmailData): string {
  if (!order.shippingLine1) return "";
  const cityLine = `${order.shippingCity ?? ""}, ${order.shippingState ?? ""} ${order.shippingPostalCode ?? ""}`;
  const lines = [order.shippingName, order.shippingLine1, order.shippingLine2, cityLine]
    .filter((l): l is string => Boolean(l))
    .map(escapeHtml)
    .join("<br>");
  return `<p style="margin-top:24px;font-size:13px;color:#8A8A8A;line-height:1.6;">Shipping to<br><span style="color:#2C2825;">${lines}</span></p>`;
}

export async function sendOrderConfirmation(to: string, order: OrderEmailData) {
  const itemRows = order.items
    .map(
      (item) =>
        `<tr>
          <td style="padding:8px 0;">${item.product.name} × ${item.quantity}</td>
          <td style="padding:8px 0;text-align:right;">$${(item.price * item.quantity).toFixed(2)}</td>
        </tr>`,
    )
    .join("");

  const html = `
    <div style="font-family:sans-serif;color:#2C2825;max-width:480px;margin:0 auto;">
      <h1 style="font-size:20px;font-weight:500;">Thank you for your order</h1>
      <p style="color:#8A8A8A;font-size:14px;">Order #${order.id}</p>
      <table style="width:100%;border-collapse:collapse;margin-top:16px;font-size:14px;">
        ${itemRows}
        ${summaryRows(order)}
        <tr>
          <td style="padding:12px 0 0;font-weight:600;border-top:1px solid #E0DED9;">Total</td>
          <td style="padding:12px 0 0;font-weight:600;text-align:right;border-top:1px solid #E0DED9;">$${order.total.toFixed(2)}</td>
        </tr>
      </table>
      ${addressBlock(order)}
    </div>
  `;

  await resend.emails.send({
    from: FROM_EMAIL,
    to,
    subject: `Order Confirmation — #${order.id}`,
    html,
  });
}
