<?php

namespace App\Data\Inspection;

use CalebDW\Laraflake\Rules\Snowflake;
use Spatie\LaravelData\Attributes\Validation\Exists;
use Spatie\LaravelData\Attributes\Validation\Required;
use Spatie\LaravelData\Data;

class VehicleInspectionSelectFormData extends Data
{
    public function __construct(
        public string $inspection_form,
    ) {}

    public static function rules(): array
    {
        return [
            "inspection_form" => [new Required, new Snowflake, new Exists("inspection_forms", "id", where: fn($query) => $query->where('is_publish', true))],
        ];
    }

    public static function prepareForPipeline(array $properties): array
    {
        return $properties;
    }
}
