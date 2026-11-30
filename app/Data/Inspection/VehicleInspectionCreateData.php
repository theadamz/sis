<?php

namespace App\Data\Inspection;

use CalebDW\Laraflake\Rules\Snowflake;
use Illuminate\Support\Carbon;
use Spatie\LaravelData\Attributes\Validation\Date;
use Spatie\LaravelData\Attributes\Validation\Exists;
use Spatie\LaravelData\Attributes\Validation\Max;
use Spatie\LaravelData\Attributes\Validation\Nullable;
use Spatie\LaravelData\Attributes\Validation\Required;
use Spatie\LaravelData\Attributes\Validation\StringType;
use Spatie\LaravelData\Attributes\WithCast;
use Spatie\LaravelData\Casts\DateTimeInterfaceCast;
use Spatie\LaravelData\Data;

class VehicleInspectionCreateData extends Data
{
    public function __construct(
        public string $inspection_form,
        public string $gate,
        public string $registered_vehicle,
        #[WithCast(DateTimeInterfaceCast::class)]
        public Carbon $arrival_time,
        public ?string $container_no,
        public ?string $seal_no,
        public string $driver_name,
        public ?string $driver_id_no,
        public ?string $driver_phone_no,
        public ?string $remark,
    ) {}

    public static function rules(): array
    {
        return [
            "inspection_form" => [new Required, new Snowflake, new Exists("inspection_forms", "id", where: fn($query) => $query->where('is_publish', true))],
            "gate" => [new Required, new Snowflake, new Exists("gates", "id", where: fn($query) => $query->where('is_active', true))],
            "registered_vehicle" => [new Required, new Snowflake, new Exists("registered_vehicles", "id")],
            "arrival_time" => [new Required, new Date],
            "container_no" => [new Nullable, new StringType, new Max(100)],
            "seal_no" => [new Nullable, new StringType, new Max(100)],
            "driver_name" => [new Required, new StringType, new Max(100)],
            "driver_id_no" => [new Nullable, new StringType, new Max(50)],
            "driver_phone_no" => [new Nullable, new StringType, new Max(20)],
            "remark" => [new Nullable, new StringType, new Max(255)],
        ];
    }

    public static function prepareForPipeline(array $properties): array
    {
        return $properties;
    }
}
