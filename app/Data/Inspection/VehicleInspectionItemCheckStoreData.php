<?php

namespace App\Data\Inspection;

use App\Enums\InspectionItemType;
use CalebDW\Laraflake\Rules\Snowflake;
use Illuminate\Http\UploadedFile;
use Spatie\LaravelData\Attributes\Validation\ArrayType;
use Spatie\LaravelData\Attributes\Validation\BooleanType;
use Spatie\LaravelData\Attributes\Validation\Exists;
use Spatie\LaravelData\Attributes\Validation\File;
use Spatie\LaravelData\Attributes\Validation\Max;
use Spatie\LaravelData\Attributes\Validation\Nullable;
use Spatie\LaravelData\Attributes\Validation\Required;
use Spatie\LaravelData\Attributes\Validation\StringType;
use Spatie\LaravelData\Attributes\Validation\In;
use Spatie\LaravelData\Attributes\Validation\Mimes;
use Spatie\LaravelData\Attributes\Validation\RequiredIf;
use Spatie\LaravelData\Data;

class VehicleInspectionItemCheckStoreData extends Data
{
    public function __construct(
        public string $vehicle_inspection,
        public string $inspection_vehicle_form_item,
        // public array $result,
        public string $result_type,
        public ?bool $result_value,
        public ?UploadedFile $result_photo_file,
        public ?string $remark,
    ) {}

    public static function rules(): array
    {
        return [
            "vehicle_inspection" => [new Required, new Snowflake, new Exists("vehicle_inspections", "id")],
            "inspection_vehicle_form_item" => [new Required, new Snowflake, new Exists("inspection_vehicle_form_items", "id")],
            // "result" => [new Required, new ArrayType],
            // "result.type" => [new Required, new In(collect(InspectionItemType::cases())->pluck('value')->toArray())],
            // "result.value" => [new RequiredIf("result.type", [InspectionItemType::SELECT, InspectionItemType::SELECT_PHOTO]), new BooleanType],
            // "result.photo_file" => [new RequiredIf("result.type", [InspectionItemType::SELECT, InspectionItemType::SELECT_PHOTO]), new File, new Mimes(['webp']), new Max(config('setting.other.max_file_size'))],

            "result_type" => [new Required, new In(collect(InspectionItemType::cases())->pluck('value')->toArray())],
            "result_value" => [new RequiredIf("result_type", [InspectionItemType::SELECT, InspectionItemType::SELECT_PHOTO]), new BooleanType],
            "result_photo_file" => [new RequiredIf("result_type", [InspectionItemType::SELECT, InspectionItemType::SELECT_PHOTO]), new File, new Mimes(['webp']), new Max(config('setting.other.max_file_size'))],

            "remark" => [new Nullable, new StringType, new Max(100)],
        ];
    }

    public static function prepareForPipeline(array $properties): array
    {
        $properties['result_type'] = $properties['result']['type'];
        $properties['result_value'] = $properties['result']['value'];
        $properties['result_photo_file'] = $properties['result']['photo_file'] ?? null;

        return $properties;
    }
}
