import { Injectable, computed, signal } from "@angular/core";
import { VIETNAM_BANKS } from "./data/vietnam-banks";
import {
  QrKind,
  QrValues,
  bytes,
  plainAscii,
  qrContent,
  vndAmount,
} from "./services/qr-content";
import { qrImage } from "./services/qr-image";

export interface QrField {
  readonly id: string;
  readonly label: string;
  readonly type?: "textarea" | "select" | "checkbox";
  readonly example?: string;
  readonly hint?: string;
  readonly inputMode?: "numeric" | "tel" | "email" | "url";
  readonly options?: readonly {
    readonly value: string;
    readonly label: string;
  }[];
}
export const QR_KINDS: readonly {
  readonly id: QrKind;
  readonly label: string;
  readonly fields: readonly QrField[];
}[] = [
  {
    id: "text",
    label: "Văn bản",
    fields: [{ id: "text", label: "Nội dung", type: "textarea" }],
  },
  {
    id: "link",
    label: "Liên kết",
    fields: [
      {
        id: "link",
        label: "Địa chỉ web",
        example: "https://example.vn",
        inputMode: "url",
      },
    ],
  },
  {
    id: "wifi",
    label: "Wi-Fi",
    fields: [
      { id: "ssid", label: "Tên mạng" },
      {
        id: "security",
        label: "Bảo mật",
        type: "select",
        options: [
          { value: "WPA", label: "WPA, WPA2, WPA3 (thường gặp)" },
          { value: "WEP", label: "WEP (thiết bị cũ)" },
          { value: "nopass", label: "Không có mật khẩu" },
        ],
      },
      {
        id: "password",
        label: "Mật khẩu",
        hint: "Ai quét mã cũng xem được mật khẩu này.",
      },
      { id: "hidden", label: "Mạng ẩn", type: "checkbox" },
    ],
  },
  {
    id: "contact",
    label: "Danh thiếp",
    fields: [
      { id: "name", label: "Họ tên" },
      { id: "phone", label: "Điện thoại", inputMode: "tel" },
      { id: "email", label: "Email", inputMode: "email" },
      { id: "company", label: "Nơi làm việc" },
      { id: "job", label: "Chức danh" },
      { id: "website", label: "Trang web", inputMode: "url" },
    ],
  },
  {
    id: "transfer",
    label: "Chuyển khoản (VietQR)",
    fields: [
      {
        id: "bank",
        label: "Ngân hàng nhận",
        type: "select",
        options: [
          { value: "", label: "Chọn ngân hàng" },
          ...VIETNAM_BANKS.map((b) => ({ value: b.bin, label: b.name })),
        ],
      },
      { id: "account", label: "Số tài khoản" },
      {
        id: "amount",
        label: "Số tiền (không bắt buộc)",
        example: "1.500.000",
        inputMode: "numeric",
        hint: "Để trống thì người chuyển tự nhập.",
      },
      {
        id: "message",
        label: "Nội dung chuyển khoản (không bắt buộc)",
        hint: "Tối đa 25 ký tự. Dấu tiếng Việt được bỏ để mọi app ngân hàng đọc được.",
      },
    ],
  },
];

/** FR-30: what is typed stays in this object; nothing is stored, sent, or put in the address. */
@Injectable()
export class QrCodeManagement {
  readonly kind = signal<QrKind>("text");
  readonly values = signal<QrValues>(
    Object.fromEntries(
      QR_KINDS.flatMap((k) => k.fields).map((f) => [
        f.id,
        f.id === "security" ? "WPA" : "",
      ]),
    ),
  );
  readonly fields = computed(() =>
    QR_KINDS.find((k) => k.id === this.kind())!.fields.filter(
      (f) => f.id !== "password" || this.values()["security"] !== "nopass",
    ),
  );
  private readonly result = computed(() =>
    qrContent(this.kind(), this.values()),
  );
  readonly errors = computed(() => this.result().errors);
  readonly content = computed(() => this.result().content);
  readonly image = computed(() =>
    this.content() ? qrImage(this.content()) : null,
  );
  readonly dense = computed(() => bytes(this.content()) > 300);
  readonly transfer = computed(() => {
    const v = this.values(),
      bank = VIETNAM_BANKS.find((b) => b.bin === v["bank"]),
      amount = vndAmount(v["amount"]),
      message = plainAscii(v["message"]);
    return this.kind() === "transfer" && this.content() && bank
      ? [
          bank.name,
          v["account"].trim(),
          amount && `${Number(amount).toLocaleString("vi-VN")} đ`,
          message && `"${message}"`,
        ]
          .filter(Boolean)
          .join(" · ")
      : "";
  });
  set(id: string, value: string): void {
    this.values.update((v) => ({ ...v, [id]: value }));
  }
}
