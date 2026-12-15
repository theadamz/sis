<?php

namespace App\Enums;

enum InspectionItemResultValue: string
{
    case PASS = "PASS";
    case FAIL = "FAIL";
    case NA = "NA";

    public function getName(): string
    {
        return match ($this) {
            self::PASS => "Pass",
            self::FAIL => "FAIL",
            self::NA => "Not Available",
        };
    }
}
