<?php

namespace App\Data\Inspection;

use CalebDW\Laraflake\Rules\Snowflake;
use Illuminate\Support\Carbon;
use Spatie\LaravelData\Attributes\Validation\Date;
use Spatie\LaravelData\Attributes\Validation\Exists;
use Spatie\LaravelData\Attributes\Validation\Nullable;
use Spatie\LaravelData\Attributes\Validation\Required;
use Spatie\LaravelData\Attributes\WithCast;
use Spatie\LaravelData\Casts\DateTimeInterfaceCast;
use Spatie\LaravelData\Data;

class VehicleInspectionAdditionalFlagCheckStoreData extends Data
{
    public function __construct(
        public string $vehicle_inspection,
        #[WithCast(DateTimeInterfaceCast::class)]
        public ?Carbon $eta_to_dest,
        #[WithCast(DateTimeInterfaceCast::class)]
        public ?Carbon $ata_to_dest,
        #[WithCast(DateTimeInterfaceCast::class)]
        public ?Carbon $duration_start,
        #[WithCast(DateTimeInterfaceCast::class)]
        public ?Carbon $duration_end,
    ) {}

    public static function rules(): array
    {
        return [
            "vehicle_inspection" => [new Required, new Snowflake, new Exists("vehicle_inspections", "id")],
            "eta_to_dest" => [new Nullable, new Date],
            "ata_to_dest" => [new Nullable, new Date],
            "duration_start" => [new Nullable, new Date],
            "duration_end" => [new Nullable, new Date],
        ];
    }

    public static function prepareForPipeline(array $properties): array
    {
        $properties['vehicle_inspection'] = request()->route('vehicleInspectionId');

        return $properties;
    }
}
