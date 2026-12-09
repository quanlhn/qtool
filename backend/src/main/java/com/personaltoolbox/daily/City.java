package com.personaltoolbox.daily;

/** Fixed city list for the weather section (FR-17-W01). */
public enum City {
    HA_NOI("Hà Nội", 21.0285, 105.8542),
    HO_CHI_MINH("TP. Hồ Chí Minh", 10.8231, 106.6297),
    DA_NANG("Đà Nẵng", 16.0544, 108.2022),
    HAI_PHONG("Hải Phòng", 20.8449, 106.6881),
    CAN_THO("Cần Thơ", 10.0452, 105.7469),
    HUE("Huế", 16.4637, 107.5909),
    NHA_TRANG("Nha Trang", 12.2388, 109.1967),
    DA_LAT("Đà Lạt", 11.9404, 108.4583),
    VINH("Vinh", 18.6796, 105.6813),
    QUY_NHON("Quy Nhơn", 13.7830, 109.2197);

    final String label;
    final double latitude;
    final double longitude;

    City(String label, double latitude, double longitude) {
        this.label = label;
        this.latitude = latitude;
        this.longitude = longitude;
    }
}
