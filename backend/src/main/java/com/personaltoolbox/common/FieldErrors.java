package com.personaltoolbox.common;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;

/** Collects field errors for one request and throws a 400 VALIDATION_FAILED when any exist. */
public final class FieldErrors {
    private final List<ApiException.FieldMessage> errors = new ArrayList<>();

    public FieldErrors add(String field, String message) {
        errors.add(new ApiException.FieldMessage(field, message));
        return this;
    }

    public boolean has(String field) {
        return errors.stream().anyMatch(e -> e.field().equals(field));
    }

    public void throwIfAny() {
        if (!errors.isEmpty()) {
            throw new ApiException(
                    HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Dữ liệu chưa hợp lệ.", List.copyOf(errors), Map.of());
        }
    }

    /** Trimmed title of 1..max characters, or records an error. */
    public String title(String field, String value, int max) {
        String trimmed = value == null ? "" : value.strip();
        if (trimmed.isEmpty()) add(field, "Nhập tiêu đề.");
        else if (trimmed.length() > max) add(field, "Tiêu đề tối đa " + max + " ký tự.");
        return trimmed;
    }
}
