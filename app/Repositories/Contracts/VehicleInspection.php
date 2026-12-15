<?php

namespace App\Repositories\Contracts;

use App\Enums\InspectionItemResultValue;
use App\Enums\InspectionItemType;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

interface VehicleInspection
{
    public function createInspectionDocument(
        string $siteId,
        Carbon $inspectionDate,
        string $inspectionFormId,
        string $inspectedByUserId,
        string $gateId,
        ?string $containerNo,
        ?string $sealNo,
        string $registeredVehicleId,
        ?string $driverIdNo,
        string $driverName,
        ?string $driverPhoneNo,
        Carbon $arrivalTime,
        ?string $remark,
        ?Carbon $inspectionStartedAt,
        ?array $coordinateStart,
    ): Collection;
    public function getVehicleInspection(string $id): ?Collection;
    public function getInspectionVehicleFormByInspectionId(string $vehicleInspectionId): Collection;
    public function getInspectionCheckAnswer(string $vehicleInspectionId, string $inspectionVehicleFormItemId): ?Collection;
    public function getInspectionAdditionalFlagAnswer(string $vehicleInspectionId): ?Collection;
    public function saveInspectionItemCheck(
        string $vehicleInspectionId,
        string $inspectionVehicleFormItemId,
        InspectionItemType $inspectionItemType,
        InspectionItemResultValue $inspectionItemResultValue,
        string $userId,
        bool $removePicture,
        ?string $inspectionItemResultPicturePath,
        ?string $remark
    ): Collection;
    public function saveInspectionAdditionalFlagCheck(string $vehicleInspectionId, ?Carbon $ETAToDestination, ?Carbon $ATAToDestination, ?Carbon $durationStart, ?Carbon $durationEnd, string $userId): Collection;
    public function viewInspection(string $vehicleInspectionId): ?Collection;
}
