import { Injectable, inject } from "@angular/core";
import { ApiClient } from "../../core/api/api-client.service";
import { ChannelResult } from "../notification-settings/notification-settings.service";

export type NewsTopic =
  | "LATEST"
  | "WORLD"
  | "BUSINESS"
  | "TECHNOLOGY"
  | "SCIENCE"
  | "HEALTH"
  | "SPORTS"
  | "ENTERTAINMENT";
export type City =
  | "HA_NOI"
  | "HO_CHI_MINH"
  | "DA_NANG"
  | "HAI_PHONG"
  | "CAN_THO"
  | "HUE"
  | "NHA_TRANG"
  | "DA_LAT"
  | "VINH"
  | "QUY_NHON";
export interface DailyInfoInput {
  readonly enabled: boolean;
  readonly includeNews: boolean;
  readonly includeWeather: boolean;
  readonly includeCalendar: boolean;
  readonly includeToday: boolean;
  readonly newsLanguage: "vi" | "en";
  readonly newsTopics: readonly NewsTopic[];
  readonly city: City;
  readonly daysOfWeek: readonly number[];
  readonly sendTime: string;
  readonly timeZone: string;
  readonly viaPush: boolean;
  readonly viaTelegram: boolean;
}
export interface DailyInfoSettings extends DailyInfoInput {
  readonly nextRunAt: string | null;
  readonly lastSentAt: string | null;
}

/** Same enum values as backend/OpenAPI (FR-17-N01/W01). */
export const TOPIC_LABEL: Readonly<Record<NewsTopic, string>> = {
  LATEST: "Mới nhất",
  WORLD: "Thế giới",
  BUSINESS: "Kinh doanh",
  TECHNOLOGY: "Công nghệ",
  SCIENCE: "Khoa học",
  HEALTH: "Sức khỏe",
  SPORTS: "Thể thao",
  ENTERTAINMENT: "Giải trí",
};
export const CITY_LABEL: Readonly<Record<City, string>> = {
  HA_NOI: "Hà Nội",
  HO_CHI_MINH: "TP. Hồ Chí Minh",
  DA_NANG: "Đà Nẵng",
  HAI_PHONG: "Hải Phòng",
  CAN_THO: "Cần Thơ",
  HUE: "Huế",
  NHA_TRANG: "Nha Trang",
  DA_LAT: "Đà Lạt",
  VINH: "Vinh",
  QUY_NHON: "Quy Nhơn",
};
export const WEEKDAY_LABEL: readonly string[] = [
  "Thứ Hai",
  "Thứ Ba",
  "Thứ Tư",
  "Thứ Năm",
  "Thứ Sáu",
  "Thứ Bảy",
  "Chủ nhật",
];

/** FR-17 API calls (docs/openapi.yaml tag daily-info). */
@Injectable({ providedIn: "root" })
export class DailyInfoService {
  private readonly api = inject(ApiClient);
  get(timeZone: string): Promise<DailyInfoSettings> {
    return this.api.get("/api/daily-info", { timeZone });
  }
  update(input: DailyInfoInput): Promise<DailyInfoSettings> {
    return this.api.put("/api/daily-info", input);
  }
  sendNow(): Promise<{ text: string; results: ChannelResult[] }> {
    return this.api.post("/api/daily-info/send-now");
  }
}
