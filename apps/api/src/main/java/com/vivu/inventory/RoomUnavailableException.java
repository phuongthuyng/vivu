package com.vivu.inventory;

import com.vivu.shared.error.ApiException;
import org.springframework.http.HttpStatus;

public class RoomUnavailableException extends ApiException {

    public RoomUnavailableException() {
        super(HttpStatus.CONFLICT, "ROOM_UNAVAILABLE", "Loại phòng này vừa hết chỗ cho ngày bạn chọn");
    }
}
