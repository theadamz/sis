<?php

namespace App\Enums;

enum VehicleInspectionStatus: string
{
    case DRAFT = "DRAFT";
    case POSTED = "POSTED";
    case DISCARDED = "DISCARDED";
    case REVIEWED = "REVIEWED";

    public function getName(): string
    {
        return match ($this) {
            self::DRAFT => "Draft",
            self::POSTED => "Posted",
            self::DISCARDED => "Discarded",
            self::REVIEWED => "Reviewed",
        };
    }
}
