<?php

namespace App\Data\Inspection;

use App\Enums\InspectionItemResultValue;
use App\Enums\InspectionItemType;
use CalebDW\Laraflake\Rules\Snowflake;
use Illuminate\Http\UploadedFile;
use Spatie\LaravelData\Attributes\Validation\BooleanType;
use Spatie\LaravelData\Attributes\Validation\Exists;
use Spatie\LaravelData\Attributes\Validation\Image;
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
        public string $result_type,
        public ?string $result_value,
        public ?UploadedFile $result_picture,
        public ?string $remark,
        public bool $remove_picture,
    ) {}

    public static function rules(): array
    {
        return [
            "vehicle_inspection" => [new Required, new Snowflake, new Exists("vehicle_inspections", "id")],
            "inspection_vehicle_form_item" => [new Required, new Snowflake, new Exists("inspection_vehicle_form_items", "id")],
            "result_type" => [new Required, new In(collect(InspectionItemType::cases())->pluck('value')->toArray())],
            "result_value" => [new RequiredIf("result_type", [InspectionItemType::SELECT, InspectionItemType::SELECT_PHOTO]), new In(collect(InspectionItemResultValue::cases())->pluck('value')->toArray())],
            "result_picture" => [new Nullable, new RequiredIf("result_type", [InspectionItemType::PHOTO, InspectionItemType::SELECT_PHOTO]), new Image, new Mimes('webp', 'png'), new Max(config('setting.other.max_file_size'))],
            "remark" => [new Nullable, new StringType, new Max(100)],
            "remove_picture" => [new Required, new BooleanType],
        ];
    }

    public static function prepareForPipeline(array $properties): array
    {
        // get input and assign it before validation
        $request = request()->post();
        $properties['result_type'] = $request['result']['type'];
        $properties['result_value'] = $request['result']['value'];
        $properties['result_picture'] = request()->file('result')['picture'] ?? null;

        return $properties;
    }
}
