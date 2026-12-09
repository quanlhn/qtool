package com.personaltoolbox.daily;

import java.util.Map;
import java.util.Optional;

/** Weather port (research R6/R7). Empty = could not fetch. */
public interface WeatherSource {
    Optional<Forecast> today(City city);

    record Forecast(int code, double min, double max, Integer rainChance) {}

    Map<Integer, String> WMO = Map.ofEntries(
            Map.entry(0, "Trời quang"),
            Map.entry(1, "Ít mây"),
            Map.entry(2, "Có mây"),
            Map.entry(3, "Nhiều mây"),
            Map.entry(45, "Sương mù"),
            Map.entry(48, "Sương mù"),
            Map.entry(51, "Mưa phùn nhẹ"),
            Map.entry(53, "Mưa phùn"),
            Map.entry(55, "Mưa phùn dày"),
            Map.entry(56, "Mưa phùn lạnh"),
            Map.entry(57, "Mưa phùn lạnh"),
            Map.entry(61, "Mưa nhẹ"),
            Map.entry(63, "Mưa vừa"),
            Map.entry(65, "Mưa to"),
            Map.entry(66, "Mưa lạnh"),
            Map.entry(67, "Mưa lạnh to"),
            Map.entry(71, "Tuyết nhẹ"),
            Map.entry(73, "Tuyết"),
            Map.entry(75, "Tuyết dày"),
            Map.entry(77, "Hạt tuyết"),
            Map.entry(80, "Mưa rào nhẹ"),
            Map.entry(81, "Mưa rào"),
            Map.entry(82, "Mưa rào rất to"),
            Map.entry(85, "Mưa tuyết"),
            Map.entry(86, "Mưa tuyết to"),
            Map.entry(95, "Dông"),
            Map.entry(96, "Dông kèm mưa đá"),
            Map.entry(99, "Dông kèm mưa đá"));

    static String describe(int code) {
        return WMO.getOrDefault(code, "Không rõ");
    }
}
