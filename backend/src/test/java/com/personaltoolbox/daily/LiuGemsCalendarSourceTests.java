package com.personaltoolbox.daily;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

class LiuGemsCalendarSourceTests {
    private static final String SAMPLE =
            """
            {"ngay_duong":"2026-08-26","thu":"Thứ Tư","ngay_am":"14/7","am_lich":{"ngay":14,"thang":7,"nam":2026},
             "can_chi":{"ngay":"Nhâm Thân","thang":"Bính Thân","nam":"Bính Ngọ"},"nap_am":"Kiếm Phong Kim",
             "truc":"Kiến","sao_28":"Cơ thủy Báo","hoang_dao":null,"hac_dao":"Thiên Lao","muc":"VERYGOOD",
             "danh_gia":"Rất tốt","gio_hoang_dao":[{"chi":"Tý","khung":"23h–1h","ten":"Canh Tý"},
             {"chi":"Sửu","khung":"1h–3h","ten":"Tân Sửu"}],"viec_nen_lam":["Kết hôn","Du Lịch"],
             "viec_nen_tranh":["Động Thổ"],"huong":{"hy":"Tây","xung":"Nam"},"tuoi_hop":["Tý","Thìn","Tỵ"],
             "tuoi_ky":["Dần","Ngọ","Tuất"],"ngay_le":null,"ban_quyen":"LIUGEMS · liu.com.vn"}
            """;

    @Test
    void parsesLiuGemsDay() throws Exception {
        var day =
                LiuGemsCalendarSource.parse(new ObjectMapper().readTree(SAMPLE)).orElseThrow();
        assertThat(day.lunarDay()).isEqualTo(14);
        assertThat(day.lunarMonth()).isEqualTo(7);
        assertThat(day.dayCanChi()).isEqualTo("Nhâm Thân");
        assertThat(day.yearCanChi()).isEqualTo("Bính Ngọ");
        assertThat(day.hoangDao()).isNull();
        assertThat(day.hacDao()).isEqualTo("Thiên Lao");
        assertThat(day.goodHours()).containsExactly("Tý (23h–1h)", "Sửu (1h–3h)");
        assertThat(day.avoid()).containsExactly("Động Thổ");
        assertThat(day.joyDirection()).isEqualTo("Tây");
        assertThat(day.clashDirection()).isEqualTo("Nam");
        assertThat(day.holiday()).isNull();
    }

    @Test
    void rejectsUnexpectedBody() throws Exception {
        assertThat(LiuGemsCalendarSource.parse(new ObjectMapper().readTree("{\"error\":\"x\"}")))
                .isEmpty();
        assertThat(LiuGemsCalendarSource.parse(null)).isEmpty();
    }
}
