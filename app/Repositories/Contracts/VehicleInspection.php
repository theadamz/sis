<?php

namespace App\Repositories\Contracts;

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
    public function getInspectionCheckAnswer(string $vehicleInspectionId, string $inspectionVehicleFormItemId): Collection;
}
