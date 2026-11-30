<?php

namespace App\Enums;

enum TransactionType: string
{
    case INSVCH = "INSVCH";
    case INSRM = "INSRM";

    public function getName(): string
    {
        return match ($this) {
            self::INSVCH => "Vehicle Inspection",
            self::INSRM => "Room Inspection",
        };
    }

    public function getTransNumberLength(): int
    {
        return match ($this) {
            self::INSVCH => 6,
            self::INSRM => 6,
        };
    }
}
